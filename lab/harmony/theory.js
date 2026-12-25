// Each row describes one role in the interface. The last column lists suggested
// destinations by Roman numeral. The underlying scale uses zero-based degrees.
const palettes = [
  [
    ["I", 0, "maj7", true, ["IV", "V", "vi"]],
    ["ii", 1, "7", true, ["V", "IV"]],
    ["iii", 2, "7", false, ["vi", "IV"]],
    ["IV", 3, "maj7", true, ["V", "I", "iv"]],
    ["V", 4, "7", true, ["I", "vi"]],
    ["vi", 5, "7", true, ["IV", "ii", "V"]],
    ["♭VII", 6, "maj7", true, ["IV", "I"]],
    ["iv", 3, "6", true, ["I"]],
    ["III", 2, "7", false, ["vi", "IV"]],
    ["II", 1, "7", true, ["V", "iv"]],
  ],
  [
    ["i", 0, "7", true, ["VI", "iv", "VII"]],
    ["ii°", 1, "7", false, ["V"]],
    ["III", 2, "maj7", true, ["VI", "VII"]],
    ["iv", 3, "7", true, ["V", "i", "VII"]],
    ["V", 4, "7", false, ["i", "VI"]],
    ["VI", 5, "maj7", true, ["III", "VII", "V"]],
    ["VII", 6, "7", true, ["III", "i"]],
    ["IV", 3, "7", true, ["i", "VII"]],
    ["♭II", 1, "maj7", true, ["V"]],
    ["I", 0, "maj7", true, ["iv", "V"]],
  ],
];
const alterations = [
  { "♭VII": [6, -1], iv: [5, -1], III: [4, 1], II: [3, 1] },
  { V: [6, 1], IV: [5, 1], "♭II": [1, -1], I: [2, 1] },
];
export const tonics = "C D♭ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
const natural = [0, 2, 4, 5, 7, 9, 11];
const pc = (n) => ((n % 12) + 12) % 12;

export function inspectHarmony(tonic, mode, slot, pentatonic) {
  const palette = palettes[mode];
  const roles = palette.map((row) => row[0]);
  const base = mode ? [0, 2, 3, 5, 7, 8, 10] : natural;
  const first = "CDEFGAB".indexOf(tonics[tonic][0]);
  function spell(value, degree, octave = false) {
    const letter = (first + degree) % 7;
    const shift = pc(value - natural[letter] + 6) - 6;
    const sign =
      ["𝄫", "♭", "", "♯", "𝄪"][shift + 2] ??
      (shift < 0 ? "♭" : "♯").repeat(Math.abs(shift));
    return (
      "CDEFGAB"[letter] +
      sign +
      (octave ? Math.floor((value - shift) / 12) - 1 : "")
    );
  }
  const scale = base.slice();
  const edit = alterations[mode][roles[slot]];
  if (edit) scale[edit[0]] += edit[1];
  const row = pentatonic
    ? mode
      ? [0, 2, 3, 4, 6]
      : [0, 1, 2, 4, 5]
    : [0, 1, 2, 3, 4, 5, 6];
  const notes = Array.from({ length: 10 }, (_, i) => {
    const degree = row[i % row.length];
    return {
      number: 60 + tonic + scale[degree] + 12 * Math.floor(i / row.length),
      changed: degree === edit?.[0],
    };
  });
  let adaptation = "The base scale stays intact for this chord.";
  if (edit) {
    const [degree] = edit;
    const before = spell(tonic + base[degree], degree),
      after = spell(tonic + scale[degree], degree);
    adaptation =
      "The chord changes " +
      before +
      " to " +
      after +
      ". " +
      (row.includes(degree)
        ? "Orange dots mark the affected positions."
        : "That degree is absent from this five-note row.");
  }
  function chord(index, color) {
    const [role, degree, extension, hasNinth] = palette[index];
    const root = tonic + base[degree] - (role.startsWith("♭") ? 1 : 0);
    const minor = role === role.toLowerCase(),
      diminished = role === "ii°";
    const triad = [0, minor ? 3 : 4, diminished ? 6 : 7];
    const extra = { 6: 9, 7: 10, maj7: 11 }[extension];
    let suffix = minor ? "m" : "",
      intervals = [...triad];
    if (diminished) {
      suffix = "ø";
      intervals.push(10);
    } else if (color === 0) {
      suffix = "5";
      intervals = [0, 7];
    } else if (color === 2 && hasNinth) {
      suffix += "add9";
      intervals.push(14);
    } else if (color >= 2) {
      intervals.push(extra);
      if (color === 4 && hasNinth) {
        intervals.push(14);
        suffix += extension === "6" ? "6/9" : extension.replace("7", "9");
      } else suffix += extension;
    }
    const steps = { 0: 0, 3: 2, 4: 2, 6: 4, 7: 4, 9: 5, 10: 6, 11: 6, 14: 8 };
    return {
      label: spell(root, degree) + suffix,
      tones: intervals
        .map((x) => spell(root + x, degree + steps[x]))
        .join(" · "),
      // Melody support can use the third even in Open, but never the ninth.
      pool: (color >= 3 ? [...triad, extra] : triad).map((x) => pc(root + x)),
    };
  }
  function pitch(number) {
    let degree = scale.indexOf(pc(number - tonic));
    // Some extensions fall outside the adjusted melody scale (e.g. B in Cmaj7 in C minor).
    if (degree < 0) {
      const [, rootDegree, extension] = palette[slot];
      degree = (rootDegree + (extension === "6" ? 5 : 6)) % 7;
    }
    return spell(number, degree, true);
  }
  const suggested = palette[slot][4].map((role) => roles.indexOf(role));
  return { notes, roles, suggested, adaptation, pitch, chord };
}

// Isolated right-hand readings. Preserve the selected melody as the highest note.
export function compareVoicings(top, pool) {
  const support = [];
  for (let below = top - 3; below >= Math.max(57, top - 9); below--) {
    if (pool.includes(pc(below))) support.push(below);
  }
  const octave = top - 12 >= 57 ? [top - 12] : [];
  return [
    [top],
    [...support.slice(0, 1), top],
    [...octave, top],
    [...octave, ...support.slice(0, 2).reverse(), top],
  ];
}
