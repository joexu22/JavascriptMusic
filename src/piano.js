import midi from "@tonejs/midi";
const { Midi } = midi;

// Thin a transcription into a bass part and a lead with close chord tones.
// Every attack and pitch must occur in the input. No chord generation or pitch shifting.
export function reducePiano(source, { lead, bass, simple = false } = {}) {
  const parts = source.tracks
    .map((track, id) => ({ track, id }))
    .filter(({ track }) => !track.instrument.percussion && track.notes.length);
  if (lead !== undefined && lead === bass)
    throw Error("Lead and bass must be different tracks");
  if (!parts.length) throw Error("No pitched notes found");
  for (const id of [lead, bass]) {
    if (id !== undefined && !parts.some((p) => p.id === id))
      throw Error("Select a pitched track index");
  }
  const voice =
    lead ??
    parts.find((p) => /voice|vocal|melody|lead/i.test(p.track.name))?.id;
  const low =
    bass ??
    (parts.length > 1
      ? parts.find((p) => p.id !== voice && /bass/i.test(p.track.name))?.id
      : undefined);
  const notes = parts
    .flatMap(({ track, id }) =>
      track.notes.map((n) => ({
        pitch: n.midi,
        at: n.time,
        duration: n.duration,
        velocity: n.velocity,
        ticks: n.ticks,
        length: n.durationTicks,
        id,
      })),
    )
    .filter(
      (n) =>
        n.pitch >= 21 &&
        n.pitch <= 108 &&
        n.duration >= 0.055 &&
        n.velocity >= 0.16,
    )
    .sort((a, b) => a.at - b.at || b.velocity - a.velocity);
  const kept = [[], []];
  const lastPitch = new Map();
  const lastAttack = [-1, -1];
  function take(n, hand, weight) {
    const prev = lastPitch.get(n.pitch);
    if (prev && n.at - prev.at < 0.105) return false;
    if (prev)
      prev.length = Math.min(
        prev.length,
        Math.max(1, n.ticks - prev.ticks - 1),
      );
    n.strength = Math.min(0.93, (0.31 + 0.58 * n.velocity) * weight);
    kept[hand].push(n);
    lastPitch.set(n.pitch, n);
    lastAttack[hand] = n.at;
    return true;
  }
  let leadUntil = -1;
  for (let i = 0; i < notes.length;) {
    const time = notes[i].at;
    const group = [];
    while (i < notes.length && notes[i].at - time < 0.055)
      group.push(notes[i++]);
    const leadNote = group.find((n) => n.id === voice);
    const bottom = group
      .filter((n) => n.id !== voice && (n.id === low || n.pitch < 51))
      .sort(
        (a, b) =>
          Number(b.id === low) - Number(a.id === low) || a.pitch - b.pitch,
      )[0];
    if (bottom && time - lastAttack[0] >= (simple ? 0.3 : 0.155))
      take(bottom, 0, 0.8);
    const upper = group.filter(
      (n) => n !== bottom && n.id !== low && (n.id === voice || n.pitch >= 50),
    );
    const anchor = leadNote ?? upper.sort((a, b) => b.pitch - a.pitch)[0];
    if (!anchor || time - lastAttack[1] < (leadNote ? 0.075 : 0.125)) continue;
    if (!leadNote && time < leadUntil && anchor.pitch >= 70) continue;
    const isLead = !!leadNote || time > leadUntil;
    if (!take(anchor, 1, isLead ? 1.1 : 0.65)) continue;
    if (leadNote) leadUntil = time + Math.max(0.26, leadNote.duration);
    if (!simple && isLead) {
      const inner = upper
        .filter(
          (n) => anchor.pitch - n.pitch >= 3 && anchor.pitch - n.pitch <= 10,
        )
        .sort((a, b) => b.velocity - a.velocity)[0];
      if (inner) take(inner, 1, 0.61);
    }
  }
  if (!kept.flat().length) throw Error("No playable notes after filtering");
  const out = new Midi();
  out.header.fromJSON(source.header.toJSON());
  out.header.name = "Piano reduction";
  out.header.meta = [];
  for (const [hand, events] of kept.entries()) {
    if (!events.length) continue;
    const track = out.addTrack();
    track.channel = hand;
    track.name = hand ? "Melody and harmony" : "Bass";
    track.instrument.number = 0;
    for (const n of events)
      track.addNote({
        midi: n.pitch,
        ticks: n.ticks,
        durationTicks: n.length,
        velocity: n.strength,
      });
  }
  return out;
}
