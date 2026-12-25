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
    title: "Chord movement",
    passage: "First chorus",
    start: chorus,
    end: chorus + 7 * bar,
    question: "How can one note change its meaning?",
    prompt:
      "Hum F through the first two chords. Keep your pitch steady as the bass steps down. Choose a chord below to see which keys belong to it.",
    insight:
      "F sits a half step below G♭. Over a G♭ major triad it adds the tension of a major seventh. As the bass falls to F, your held note becomes the root of F minor. A shared note like this is called a common tone.",
    quiz: "Which two chords share F in this example?",
    choices: ["E♭m and A♭", "G♭maj7 and Fm7", "A♭ and D♭"],
    answer: 1,
    hint: "Check the highlighted F key as you move between neighboring chords.",
    reason:
      "The bass moves while F stays in place. Try Plain and Seventh in the Harmony Map to see when the F appears in G♭maj7.",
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

// Use the same spelling and chord colors as the silent Harmony Map.
export const chords = [
  [0, 3, 3, "F adds a major seventh above G♭."],
  [2, 2, 3, "The bass moves down a half step. F is now the root."],
  [
    4,
    1,
    1,
    "The descent reaches the second scale degree. Listen for the start of the cadence.",
  ],
  [5, 4, 1, "C pulls up toward D♭. Try predicting the next bass note."],
  [
    6,
    0,
    1,
    "The tonic is home. Compare this resting point with the opening major chord.",
  ],
].map(([measure, slot, color, detail]) => {
  const { roles, chord } = inspectHarmony(1, 0, slot, false);
  return {
    ...chord(slot, color),
    role: roles[slot],
    detail,
    at: chorus + measure * bar,
    link: `/harmony/index.html#1-0-${slot}-${color}-9`,
  };
});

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
