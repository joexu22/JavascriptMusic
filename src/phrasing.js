// Source-only piano edits. Each event refers to exactly one original pitched note.
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function attacks(notes, window = 0.055) {
  const groups = [];
  for (const n of notes) {
    if (!groups.length || n.at - groups.at(-1)[0].at > window) groups.push([]);
    groups.at(-1).push(n);
  }
  return groups;
}

// Track a melody through simultaneous lead/harmony pitches. A phrase break
// resets the jump penalty so a new register is not penalized indefinitely.
function trace(groups) {
  const path = [];
  let row = [];
  for (const g of groups) {
    const high = Math.max(...g.map((n) => n.pitch));
    row = g.map((n) => {
      const salience =
        0.65 * n.velocity +
        0.3 * Math.min(1, n.duration / 0.22) -
        0.12 * (high - n.pitch);
      let best = 0,
        parent;
      for (const prev of row) {
        const gap = n.at - prev.note.at - prev.note.duration;
        const motion = Math.max(0, Math.abs(prev.note.pitch - n.pitch) - 2);
        const score = prev.score - (gap > 0.65 ? 0 : 0.085 * motion);
        if (!parent || score > best) {
          parent = prev;
          best = score;
        }
      }
      return { note: n, parent, score: salience + best };
    });
  }
  let cursor = row.sort((a, b) => b.score - a.score)[0];
  while (cursor) {
    path.push(cursor.note);
    cursor = cursor.parent;
  }
  return path.reverse();
}

export function phrase(notes, { voice, low, simple, before = Infinity }) {
  const kept = [[], []],
    held = new Map();
  function add(n, hand, strength) {
    const prior = held.get(n.pitch);
    if (prior && n.at - prior.at < 0.065) return false;
    if (prior)
      prior.length = Math.min(
        prior.length,
        Math.max(1, n.ticks - prior.ticks - 1),
      );
    const event = { ...n, strength: clamp(strength, 0.15, 0.93) };
    kept[hand].push(event);
    held.set(n.pitch, event);
    return true;
  }
  const groups = attacks(notes.filter((n) => n.id === voice));
  const line = trace(groups);
  const accompaniment = attacks(notes.filter((n) => n.id !== voice));
  const candidates = [];
  let previousBass = -Infinity;
  for (const g of accompaniment) {
    const bass = g
      .filter((n) => n.id === low || n.pitch < 51)
      .sort(
        (a, b) =>
          Number(b.id === low) - Number(a.id === low) || a.pitch - b.pitch,
      )[0];
    if (bass && bass.at - previousBass >= (simple ? 0.3 : 0.155)) {
      candidates.push({ at: bass.at, bass });
      previousBass = bass.at;
    }
  }
  // Reserve lead attacks before considering fills. Keep accompaniment out
  // of the lead register while the singer sustains, including across groups.
  let previous = -Infinity,
    previousPitch,
    previousInner,
    index = 0;
  for (const g of accompaniment) candidates.push({ at: g[0].at, group: g });
  for (const n of line) candidates.push({ at: n.at, lead: n });
  candidates.sort((a, b) => a.at - b.at);
  let active;
  const retained = [];
  for (const e of candidates) {
    if (e.bass) {
      const n = e.bass;
      const next = line[index];
      if (!next || n.pitch !== next.pitch || next.at - n.at > 0.065)
        add(n, 0, 0.248 + 0.464 * n.velocity);
      continue;
    }
    if (e.lead) {
      const n = e.lead,
        next = line[++index];
      const start = !active || n.at - active.at - active.duration > 0.4;
      const end = !next || next.at - n.at - n.duration > 0.4;
      if (
        add(
          n,
          1,
          0.49 + 0.38 * n.velocity + (start ? 0.035 : 0) - (end ? 0.05 : 0),
        )
      ) {
        active = n;
        previous = n.at;
        previousPitch = n.pitch;
        retained.push(n.at);
      }
      continue;
    }
    const t = e.at,
      next = line[index];
    const inPhrase =
      active && t < active.at + Math.max(0.38, active.duration + 0.14);
    if (t - previous < 0.105 || (next && next.at - t < 0.105)) continue;
    const pool = e.group.filter(
      (n) =>
        n.id !== low &&
        n.pitch >= 51 &&
        n.at - previous >= 0.105 &&
        (!next || next.at - n.at >= 0.105) &&
        (!inPhrase ||
          (active.pitch - n.pitch >= 3 && active.pitch - n.pitch <= 10)),
    );
    if (!pool.length) continue;
    // Prefer a nearby sustained strand to a new high outlier in every chord.
    const high = Math.max(...pool.map((n) => n.pitch));
    const affinity = (n) =>
      0.55 * n.velocity +
      0.3 * Math.min(1, n.duration / 0.32) -
      0.062 * (high - n.pitch) -
      0.052 * Math.max(0, Math.abs(n.pitch - (previousPitch ?? n.pitch)) - 4);
    const anchor = pool.sort((a, b) => affinity(b) - affinity(a))[0];
    if (inPhrase && (simple || t - previous < 0.205)) continue;
    if (
      !add(
        anchor,
        1,
        (inPhrase ? 0.48 : 0.93) * (0.35 + 0.51 * anchor.velocity),
      )
    )
      continue;
    previous = anchor.at;
    if (inPhrase) continue;
    previousPitch = anchor.pitch;
    if (simple) continue;
    // Short hand spans, consonant support and minimum movement of the inner part.
    const innerScore = (n) =>
      n.velocity - 0.07 * Math.abs(n.pitch - (previousInner ?? n.pitch));
    const inner = pool
      .filter((n) => [3, 4, 5, 7, 8, 9].includes(anchor.pitch - n.pitch))
      .sort((a, b) => innerScore(b) - innerScore(a))[0];
    if (inner && add(inner, 1, 0.17 + 0.31 * inner.velocity))
      previousInner = inner.pitch;
  }
  return {
    kept,
    report: {
      leadAttacks: line.filter((n) => n.at < before).length,
      leadPlayed: retained.filter((t) => t < before).length,
    },
  };
}

function voicing(group, low) {
  const asc = [...group].sort((a, b) => a.pitch - b.pitch);
  const base = asc.find((n) => n.id === low) ?? asc[0];
  const chord = asc.filter(
    (n, i) =>
      n.pitch >= base.pitch &&
      (i === 0 || n.pitch !== asc[i - 1].pitch) &&
      [0, 3, 4, 7].includes((n.pitch - base.pitch) % 12),
  );
  if (
    chord.length < 3 ||
    chord.at(-1).pitch - base.pitch < 12 ||
    !chord.some((n) => (n.pitch - base.pitch) % 12 === 7)
  )
    return null;
  return chord;
}

// A short, inspectable menu of alternatives, never an automatic cut.
export function endings(notes, low) {
  if (!notes.length) return [];
  const last = notes.at(-1).at;
  const options = [];
  for (const group of attacks(notes)) {
    const at = group[0].at;
    if (at < last - 30) continue;
    const chord = voicing(group, low);
    if (chord)
      options.push({
        endAt: at,
        keys: chord.length,
        spanSemitones: chord.at(-1).pitch - chord[0].pitch,
        secondsOmitted: last - at,
      });
  }
  return options
    .sort(
      (a, b) =>
        b.keys - a.keys ||
        b.spanSemitones - a.spanSemitones ||
        b.endAt - a.endAt,
    )
    .slice(0, 8);
}

// Retiming is opt-in. Select just one existing attack near the requested
// cut, exclude competing bass tones, and roll its unique pitches once.
export function pickChord(notes, marker, low) {
  const group = attacks(notes)
    .filter((g) => Math.abs(g[0].at - marker) <= 0.1)
    .sort((a, b) => Math.abs(a[0].at - marker) - Math.abs(b[0].at - marker))[0];
  if (!group)
    throw Error(
      "No chord near endAt. Use source seconds at an existing attack.",
    );
  const chord = voicing(group, low);
  if (!chord)
    throw Error(
      "Choose an existing wider chord with a bass, fifth and at least three keys.",
    );
  return { chord, start: group[0].at };
}
export function rollEnding(song, events, { chord, start }) {
  const base = chord[0];
  const ticks = (t) => song.header.secondsToTicks(t);
  // Ease into the downbeat over the existing phrase, without changing the
  // underlying tempo map. Damp the previous harmony before the pedal catches.
  const ease = (t) => t + 0.42 * clamp((t - start + 2.6) / 2.6, 0, 1) ** 3;
  const down = ease(start);
  const span = clamp((chord.at(-1).pitch - base.pitch) * 0.018, 0.36, 1.04);
  const release = down + span + 3.1;
  const kept = events.map((part) =>
    part
      .filter((n) => n.at < start - 0.003)
      .map((n) => {
        if (n.at + n.duration < start - 2.6) return n;
        const end = song.header.ticksToSeconds(n.ticks + n.length);
        const from = ticks(ease(n.at));
        const ramp = clamp((n.at - start + 4) / 4, 0, 1);
        return {
          ...n,
          ticks: from,
          length: Math.max(1, ticks(Math.min(down - 0.08, ease(end))) - from),
          strength: n.strength * (1 - 0.19 * Math.sin(ramp * Math.PI)),
        };
      }),
  );
  chord.forEach((n, i) => {
    const fraction = i / (chord.length - 1);
    const idx = n.pitch - base.pitch <= 12 ? 0 : 1;
    const at = down + span * (0.72 * fraction + 0.28 * fraction ** 2);
    const end = i === chord.length - 1 ? release - 0.1 : at + 0.24;
    kept[idx].push({
      ...n,
      ticks: ticks(at),
      length: Math.max(1, ticks(end) - ticks(at)),
      strength: i === 0 ? 0.76 : 0.49 + 0.41 * fraction,
    });
  });
  return {
    kept,
    pedal: [ticks(down), ticks(release)],
    report: {
      sourceAttack: start,
      rollStart: down,
      rollSeconds: span,
      keys: chord.length,
      release,
    },
  };
}
