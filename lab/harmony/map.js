import { tonics, inspectHarmony, compareVoicings } from "./theory.js";

const el = (id) => document.getElementById(id),
  choices = (id, list) => list.forEach((x) => el(id).add(new Option(x))),
  index = (id) => el(id).selectedIndex,
  set = (id, x) => (el(id).textContent = x);
const colorNames = ["Open", "Plain", "Added ninth", "Seventh", "Lush"],
  handNames = ["Single notes", "Sweet", "Octaves", "Full chords"];
choices("key", tonics);
choices("color", colorNames);
choices("hand", handNames);
const feels = [
  ["Held", "Sustained harmony", 4, 1],
  ["Broken", "Broad arpeggios", 4, 1],
  ["Flowing", "Denser arpeggios", 4, 1],
  ["Rocking", "Alternating voices", 4, 1.25],
  ["Waltz", "Triple meter with bass and chords", 3, 1.75],
  ["Rolling", "Two beats with ternary subdivisions", 2, 0.75],
  ["Pulse", "Repeated chord accents", 4, 1.15],
  ["Lilt", "Syncopated chord accents", 4, 1.4],
  ["Stride", "Alternating bass and chord registers", 4, 1.6],
  ["Walking", "Moving bass line", 4, 1.6],
];
choices(
  "style",
  feels.map((f) => f[0]),
);
choices(
  "speed",
  Array.from({ length: 26 }, (_, i) => 44 + i * 4),
);
for (const [id, i] of Object.entries({ hand: 1, color: 1, style: 1, speed: 7 }))
  el(id).selectedIndex = i;
const reasons = [
  [
    "The tonic is home.",
    "The minor supertonic often prepares the dominant.",
    "The mediant shares two notes with the tonic triad.",
    "The subdominant moves away from home.",
    "The dominant gives a strong pull toward home.",
    "The relative minor shares two notes with the tonic triad.",
    "Borrowed from the parallel minor or Mixolydian.",
    "The minor subdominant borrows the lowered sixth degree.",
    "A major mediant can act as the dominant of vi.",
    "A major supertonic can act as the dominant of V.",
  ],
  [
    "The minor tonic is home.",
    "A diminished supertonic often prepares the dominant. The app labels it half-diminished.",
    "The relative major shares two notes with the minor tonic.",
    "The minor subdominant is native to natural minor.",
    "Raising the seventh degree creates a leading tone and a major dominant.",
    "The major chord on the lowered sixth is native to natural minor.",
    "The major subtonic uses the natural minor seventh degree.",
    "Raising the sixth degree gives a major IV and a Dorian color.",
    "The lowered supertonic creates a Neapolitan color.",
    "A major tonic borrows the raised third. At a minor-key ending this is a Picardy third.",
  ],
];
const letters = "ZXCVBNM,./";
let slot = 0,
  note = 7;
// Optional study link with key, mode, role, color and melody indices.
const preset = /^#(1[01]|[0-9])-([01])-([0-9])-([0-4])-([0-9])$/.exec(
  location.hash,
);
if (preset) {
  const [key, mode, role, color, melody] = preset.slice(1).map(Number);
  el("key").selectedIndex = key;
  el("mood").selectedIndex = mode;
  el("color").selectedIndex = color;
  slot = role;
  note = melody;
}
function button(box, html, active, fn, dot = false) {
  const b = document.createElement("button");
  b.innerHTML = html;
  b.setAttribute("aria-pressed", active);
  if (dot) b.className = "next";
  b.onclick = () => {
    const i = [...el(box).children].indexOf(b);
    fn();
    draw();
    el(box).children[i].focus({ preventScroll: true });
  };
  el(box).append(b);
}
function draw() {
  const m = index("mood"),
    t = index("key"),
    c = index("color"),
    h = index("hand"),
    fit = index("scale");
  const { roles, suggested, notes, adaptation, pitch, chord } = inspectHarmony(
    t,
    m,
    slot,
    fit,
  );
  const role = roles[slot];
  for (const id of ["palette", "notes", "colors", "hands"])
    el(id).replaceChildren();

  roles.forEach((sym, i) =>
    button(
      "palette",
      "<small>" +
        letters[i] +
        "</small>" +
        chord(i, c).label +
        "<span>" +
        sym +
        "</span>",
      i === slot,
      () => (slot = i),
      suggested.includes(i),
    ),
  );
  set("path", role + "  ·  " + reasons[m][slot]);
  set(
    "suggest",
    "Orange dots show suggested destinations — " +
      suggested
        .map((i) => roles[i] + " (" + chord(i, c).label + ")")
        .join(", ") +
      ".",
  );
  const melody = notes.map(({ number, changed }, i) => {
    const letter = (fit ? "ASDFGHJKL;" : "QWERTYUIOP")[i];
    button(
      "notes",
      "<small>" + letter + "</small>" + pitch(number),
      i === note,
      () => (note = i),
      changed,
    );
    return number;
  });
  set("adapt", adaptation);
  const selected = chord(slot, c),
    top = melody[note];
  set("chord", selected.label);
  set("tones", selected.tones);
  colorNames.forEach((label, i) =>
    button(
      "colors",
      label + "<strong>" + chord(slot, i).label + "</strong>",
      c === i,
      () => (el("color").selectedIndex = i),
    ),
  );
  set(
    "colorDetail",
    selected.label +
      "  ·  " +
      selected.tones +
      "  —  " +
      (role === "ii°"
        ? "The app keeps its half-diminished label across all five colors."
        : [
            "The fifth leaves major versus minor ambiguous.",
            "The third tells you whether the triad is major or minor.",
            selected.label.includes("add9")
              ? "The ninth adds color without a seventh."
              : "This button has no ninth option. Its displayed label falls back to a seventh even when the accompaniment omits that note.",
            selected.label.endsWith("6")
              ? "This minor subdominant uses a sixth here."
              : "The seventh depends on the harmonic role.",
            "The richest available label can be a ninth, a sixth with a ninth, or a seventh.",
          ][c]),
  );
  const readings = compareVoicings(top, selected.pool).map((shape) =>
    shape.map(pitch).join("  "),
  );
  handNames.forEach((label, i) =>
    button(
      "hands",
      label + "<strong>" + readings[i] + "</strong>",
      i === h,
      () => (el("hand").selectedIndex = i),
    ),
  );
  set("voicing", readings[h]);
  set("lead", "Melody on " + pitch(top) + " · " + handNames[h]);
  set(
    "handDetail",
    [
      "Only the selected melody note.",
      "One available chord tone, chosen as close as possible from three to nine semitones below the melody.",
      "Double the melody an octave below if there is room.",
      "Add up to two inner chord tones plus a lower octave where space permits.",
    ][h] + " The lower limit is A3.",
  );
  const [style, desc, beats, rate] = feels[index("style")];
  set(
    "feel",
    desc +
      " · " +
      beats +
      " beats per group · " +
      Number(el("speed").value) +
      " × " +
      rate +
      " = " +
      Number((Number(el("speed").value) * rate).toFixed(2)) +
      " effective beats per minute.",
  );
}
document.querySelectorAll("select").forEach((s) => (s.onchange = draw));
draw();
