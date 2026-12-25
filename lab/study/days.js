import { inspectHarmony } from "../harmony/theory.js";

// Reference clock for the local recording. These cues are listening estimates.
export const beat = 60 / 126.115,
  bar = 4 * beat,
  downbeat = 7.665;
const chorus = downbeat + 34 * bar;
export const slowdown = 236.768;
export const versions = [
  { id: "band", name: "Band", offset: 0 },
  { id: "first", name: "Piano I", offset: 5 },
  { id: "lyrical", name: "Piano II", offset: 5 },
];

export const lessons = [
  {
    id: "harmony",
    title: "Chord progression",
    passage: "First chorus",
    start: chorus,
    end: chorus + 7 * bar,
    question: "How does the chorus find its way home?",
    prompt:
      "Follow the bass down two steps. Then listen for the moment the chords start changing twice as fast. Choose a passage to loop or a chord to inspect.",
    insight:
      "Try holding F over the first two chords. Above G♭ it adds the tension of a major seventh. When the bass drops to F, your note becomes the root. This is a common tone. One voice can stay still while the harmony moves underneath it.",
    quiz: "In Approach B, which chord briefly sounds like a destination before the music heads home to D♭?",
    choices: ["Fm7", "E♭m", "G♭maj7"],
    answer: 1,
    hint: "Listen to the chord just after B♭7. What happens to its D natural?",
    reason:
      "E♭ minor plays two roles. It resolves the pull of B♭7, then prepares A♭ in the longer ii–V–I cadence. A chord can finish one motion and begin the next.",
  },
  {
    id: "key",
    title: "Key & scale",
    passage: "Chorus return",
    start: downbeat + 94 * bar,
    end: downbeat + 101 * bar,
    question: "Which note feels like home?",
    prompt:
      "Listen for a landing near the end of this passage. Pause there and hum the bass note. Switch the starting note of the scale below. What changes?",
    insight:
      "D♭ major and B♭ natural minor share seven notes. In the chorus, E♭m prepares A♭, which draws us toward D♭. Musicians call that arrival a ii–V–I cadence. The C in A♭ sits just a half step below D♭, making the destination easier to anticipate.",
    quiz: "Why hear D♭ major here when B♭ minor uses the same notes?",
    choices: [
      "The tempo is fast",
      "The scale has five flats",
      "The chords resolve to D♭",
    ],
    answer: 2,
    hint: "Both scales have five flats. Listen to the last change.",
    reason:
      "The way the chords approach a resting point gives stronger evidence than a count of the pitches.",
  },
  {
    id: "pulse",
    title: "Tempo & meter",
    passage: "Verse",
    start: downbeat + 8 * bar,
    end: downbeat + 16 * bar,
    question: "What keeps the song moving?",
    prompt:
      "Tap with the kick drum. Count four taps to a bar, then clap on two and four. Slow the clip to 80% and listen for the percussion between those beats.",
    insight:
      "A quarter note lasts about 0.476 seconds here. Four of those beats form one bar in 4/4. The snare emphasizes beats two and four, the backbeat. Faster notes between the beats add motion without changing the tempo.",
    quiz: "The transcription says 120 BPM. What should guide your count?",
    choices: [
      "The repeated pulse in the recording",
      "The MIDI header",
      "Every percussion hit",
    ],
    answer: 0,
    hint: "Some percussion divides a beat into smaller pieces. Tap the longer, steady pulse.",
    reason:
      "The recording measures about 126.1 BPM. This MIDI uses a 120 BPM grid to store event times. Its tempo field alone can be misleading.",
  },
  {
    id: "layers",
    title: "Instrument roles",
    passage: "Intro into verse",
    start: 5,
    end: downbeat + 12 * bar,
    question: "Who carries the tune?",
    prompt:
      "Start with the band. Follow the high line into the first vocal phrase. On the second pass, ignore that line and follow the lowest pitched sound.",
    insight:
      "The strings introduce a high, sustained hook. The singers take the foreground, leaving room for the strings to answer. A piano arrangement has to decide which of those lines gets heard above the others.",
    quiz: "Which part can jump an octave while keeping the same chord root?",
    choices: ["A snare hit", "The electric bass", "A hand clap"],
    answer: 1,
    hint: "Look for a pitched instrument that supports the harmony.",
    reason:
      "An octave changes the register while keeping the note name. Those leaps give the low end motion.",
  },
  {
    id: "melody",
    title: "Piano comparison",
    passage: "Vocal phrase",
    start: 76,
    end: 84,
    question: "Which voice does the piano follow?",
    prompt:
      "Hum the vocal line with the band. Switch to Piano I and keep humming. Repeat with Piano II. Where does the highest piano note stop matching your voice?",
    insight:
      "Two singers can move together at different pitches. On piano, the highest note tends to stand out. In this sample the first reduction lands below the upper vocal pitch nine times. That can make the tune sound unfamiliar even when the bass feels right.",
    quiz: "If the upper vocal line carries the tune, which detail should the piano preserve?",
    choices: [
      "The number of guitar notes",
      "Every drum hit",
      "The rise and fall of that voice",
    ],
    answer: 2,
    hint: "Try singing the phrase alone. What makes it recognizable?",
    reason:
      "That shape is the melodic contour. Following the same voice through a phrase can preserve its contour even when another voice crosses above it. Your ear is the final test.",
  },
  {
    id: "ending",
    title: "The ending",
    passage: "Outro",
    start: 228.4,
    end: 256.09,
    question: "What makes an ending feel earned?",
    prompt:
      "Compare the band’s fade with the last phrase of Piano I. Then hear Piano II. Listen for when the keys strike, how wide the sound gets and how long it rings.",
    insight:
      "Piano II slows into a chord already in the transcription. Six keys sound from low to high across 43 semitones, then ring for about three seconds. That sweep gives the phrase a clear last gesture even though the harmony stays open.",
    quiz: "Why can the last B♭–F sound feel complete yet leave major or minor open?",
    choices: [
      "The third is absent",
      "Six keys guarantee a major chord",
      "The tempo slows",
    ],
    answer: 0,
    hint: "Count different note names, ignoring octave doublings.",
    reason:
      "B♭ and F form a perfect fifth. A D or D♭ would distinguish major from minor. Here timing, register and sustain tell you the performance is over.",
  },
];

// A simplified harmonic reading. The details describe possible voice leading,
// not a transcription of any one instrumental line.
function harmonyAt(measure, slot, color, detail, key = 1, mode = 0, note = 9) {
  const { roles, chord } = inspectHarmony(key, mode, slot, false);
  return {
    ...chord(slot, color),
    role: roles[slot],
    detail,
    at: chorus + measure * bar,
    link: `/harmony/index.html#${key}-${mode}-${slot}-${color}-${note}`,
  };
}

export const chords = [
  harmonyAt(
    0,
    3,
    3,
    "Start on IV, away from home. Hold F and listen for the bass moving down a half step.",
  ),
  harmonyAt(
    2,
    2,
    3,
    "IV → iii. The bass drops from G♭ to F. F changes from the seventh of the old chord to the root of the new one.",
  ),
  harmonyAt(
    4,
    1,
    1,
    "iii → ii. The bass steps down a whole tone to E♭. Now the chords start to change once per bar.",
  ),
  harmonyAt(
    5,
    4,
    1,
    "ii → V. E♭ can stay in place while B♭ rises to C. Listen for the pull of that C toward D♭.",
  ),
  harmonyAt(
    6,
    0,
    1,
    "V → I. A♭ can stay in place while C rises a half step to D♭. That small move helps the arrival feel settled.",
  ),
];

// The second approach treats E♭ minor briefly as a local destination.
// View its dominant in the map with D, the local leading tone, on top.
const applied = harmonyAt(
  11,
  4,
  3,
  "V of ii. The D natural in B♭7 sits just below E♭. Imagine singing that half step into the next chord.",
  3,
  1,
  6,
);
export const passages = [
  {
    name: "Full phrase",
    chords,
    end: lessons[0].end,
    focus: "Two long chords, then three short ones",
    guide:
      "The numerals show which step of D♭ major each chord starts on. Read IV, iii, ii, V, I as 4, 3, 2, 5, 1. The roots walk down from G♭ to F to E♭. Then two moves by fourths bring us through A♭ to D♭. The beat stays steady while the chords change faster. That pace is called harmonic rhythm.",
  },
  {
    name: "ii–V–I",
    pauseAt: chords[4].at - beat / 2,
    chords: chords.slice(2),
    end: lessons[0].end,
    focus: "Preparation → tension → release",
    guide:
      "E♭ minor prepares the dominant, A♭. Try the pause exercise and hum where you think the bass will land. Press Play again to hear D♭ answer. These three chords form a cadence, a musical punctuation mark.",
  },
  {
    name: "Approach A",
    chords: [
      {
        ...chords[1],
        detail:
          "Listen to F minor hold for two bars before the root steps down to E♭.",
      },
      {
        ...chords[2],
        detail:
          "F → E♭. This arrival continues the descending line. Compare it with Approach B.",
      },
    ],
    end: chords[3].at,
    focus: "First pass · a step down",
    guide:
      "Count two bars over F minor. The next root, E♭, is one whole step lower. Loop this passage, then select Approach B. Listen especially to the middle bar.",
  },
  {
    name: "Approach B",
    chords: [
      {
        ...chords[1],
        at: chorus + 10 * bar,
        detail:
          "Listen for the bass to turn toward B♭ this time. The chord diagram simplifies the passing notes.",
      },
      { ...applied, role: "V/ii" },
      {
        ...chords[2],
        at: chorus + 12 * bar,
        detail:
          "V/ii → ii. E♭ minor gets a moment of arrival of its own. It still leads toward A♭ and D♭.",
      },
    ],
    end: chorus + 13 * bar,
    focus: "Second pass · a temporary destination",
    guide:
      "The B♭ bass changes what you expect next. One reading is B♭7, the dominant of E♭ minor. Its D natural lies outside D♭ major and pulls up to E♭. This is a secondary dominant, written V/ii. The map shows it in E♭ minor.",
  },
].map((p) => ({ ...p, start: p.chords[0].at }));

export function progressionAt(passage, time) {
  const index = Math.max(
    0,
    passage.chords.findLastIndex((c) => time + 0.001 >= c.at),
  );
  const measure = Math.min(
    Math.round((passage.end - passage.start) / bar),
    Math.max(1, 1 + Math.floor((time - passage.start + 0.001) / bar)),
  );
  return { index, measure };
}

export function windowFor(lesson, version, duration = Infinity) {
  return {
    start: lesson.start - version.offset,
    end: Math.min(lesson.end - version.offset, duration),
  };
}
export function switchTime(lesson, from, to, time) {
  const reference = time + from.offset;
  // The rubato ending no longer shares a clock with the other two takes.
  if (
    lesson.id === "ending" &&
    reference >= slowdown &&
    [from, to].some((v) => v.id === "lyrical")
  )
    return lesson.start - to.offset;
  return reference - to.offset;
}
export function beatAt(reference) {
  return ((Math.floor((reference - downbeat) / beat + 1e-6) % 4) + 4) % 4;
}
