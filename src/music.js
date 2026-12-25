import { unlinkSync } from "node:fs";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  existsSync,
  realpathSync,
  statSync,
} from "node:fs";
import { join, resolve, sep, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import midi from "@tonejs/midi";
import { z } from "zod";
import { arrangePiano } from "./piano.js";
const { Midi } = midi;
export const workspace = resolve(
  process.env.MUSIC_WORKSPACE ||
    fileURLToPath(new URL("../workspace/", import.meta.url)),
);
export const dettato = resolve(
  process.env.DETTATO_HOME ||
    fileURLToPath(new URL("../adapters/dettato/", import.meta.url)),
);
const names = "C C# D D# E F F# G G# A A# B".split(" ");
export function source(file, exts = [".mid", ".midi"]) {
  const path = realpathSync(resolve(workspace, file));
  if (
    !path.startsWith(realpathSync(workspace) + sep) ||
    !exts.includes(extname(path).toLowerCase()) ||
    !statSync(path).isFile()
  )
    throw Error("Use a supported file inside MUSIC_WORKSPACE");
  return path;
}
function destination(file) {
  mkdirSync(workspace, { recursive: true });
  const prefix = basename(file, extname(file))
    .replace(/[^\p{L}\p{N} _-]/gu, "_")
    .slice(0, 60);
  return mkdtempSync(join(workspace, (prefix || "take") + "-"));
}
export function analyze(song) {
  const pitchClasses = Object.fromEntries(names.map((name) => [name, 0]));
  const attacks = [],
    ends = [];
  const tracks = song.tracks.map((t, index) => {
    let max = -1,
      min = 128,
      velocity = 0;
    for (const note of t.notes) {
      attacks.push(note.time);
      ends.push(note.time + note.duration);
      max = Math.max(max, note.midi);
      min = Math.min(min, note.midi);
      velocity += note.velocity;
      if (!t.instrument.percussion) pitchClasses[names[note.midi % 12]]++;
    }
    return {
      index,
      name: t.name,
      channel: t.channel,
      program: t.instrument.number,
      percussion: t.instrument.percussion,
      noteCount: t.notes.length,
      range: t.notes.length ? [min, max] : null,
      meanVelocity: t.notes.length
        ? Math.round((127 * velocity) / t.notes.length)
        : null,
    };
  });
  attacks.sort((a, b) => a - b);
  ends.sort((a, b) => a - b);
  let peakPolyphony = 0,
    released = 0;
  for (const [i, t] of attacks.entries()) {
    while (released < ends.length && ends[released] <= t) released++;
    peakPolyphony = Math.max(peakPolyphony, i + 1 - released);
  }
  return {
    peakPolyphony,
    firstAttack: attacks[0] ?? null,
    seconds: song.duration,
    ppq: song.header.ppq,
    tempoMap: song.header.tempos.map((t) => ({ ticks: t.ticks, bpm: t.bpm })),
    meters: song.header.timeSignatures.map((t) => ({
      ticks: t.ticks,
      meter: t.timeSignature,
    })),
    tracks,
    pitchClasses,
    noteCount: tracks.reduce((sum, t) => sum + t.noteCount, 0),
  };
}
export function load(file) {
  const path = source(file);
  if (statSync(path).size > 32 * 1024 * 1024)
    throw Error("MIDI exceeds 32 MiB");
  const bytes = readFileSync(path);
  if (
    bytes.toString("ascii", 0, 4) !== "MThd" ||
    bytes.readUInt16BE(8) > 1 ||
    bytes[12] & 128
  )
    throw Error("Expected format 0 or 1 MIDI with musical ticks");
  return new Midi(bytes);
}
export function save(song, title, arrangement) {
  const data = song.toArray(),
    summary = analyze(new Midi(data));
  if (arrangement) summary.arrangement = arrangement;
  if (!summary.noteCount) throw Error("No notes to export");
  const folder = destination(title),
    path = join(folder, "score.mid");
  writeFileSync(path, data, { flag: "wx" });
  writeFileSync(
    join(folder, "analysis.json"),
    JSON.stringify(summary, null, 2) + "\n",
  );
  return { file: path, ...summary };
}
export function piano({ file, ...opts }) {
  const { song, report } = arrangePiano(load(file), opts);
  return save(song, "piano.mid", report);
}
export function stems({ file, tracks }) {
  const song = load(file);
  if (!tracks.length || tracks.some((i) => !song.tracks[i]))
    throw Error("Choose valid track indexes from analyze");
  song.tracks = song.tracks.filter((_, i) => tracks.includes(i));
  return save(song, "selection.mid");
}
export const scoreSchema = z.object({
  name: z.string().max(100),
  bpm: z.number().min(10).max(500),
  tracks: z
    .array(
      z.object({
        name: z.string().max(80),
        program: z.int().min(0).max(127),
        drums: z.boolean().default(false),
        notes: z
          .array(
            z.object({
              pitch: z.int().min(0).max(127),
              beat: z.number().min(0).max(50000),
              beats: z.number().positive().max(5000),
              velocity: z.int().min(1).max(127),
            }),
          )
          .min(1)
          .max(50000),
      }),
    )
    .min(1)
    .max(16),
});
// Import explicit user-supplied note data. No automatic accompaniment or invented notes.
export function importScore(input) {
  const data = scoreSchema.parse(input),
    song = new Midi();
  song.header.name = data.name;
  song.header.setTempo(data.bpm);
  let channel = 0,
    drums = false;
  for (const part of data.tracks) {
    if (part.drums && drums) throw Error("Use a single drum part");
    if (channel === 9) channel++;
    if (channel > 15 && !part.drums) throw Error("Maximum 15 pitched parts");
    const t = song.addTrack();
    t.name = part.name;
    t.channel = part.drums ? 9 : channel++;
    drums ||= part.drums;
    t.instrument.number = part.program;
    for (const n of part.notes)
      t.addNote({
        ticks: Math.round(song.header.ppq * n.beat),
        durationTicks: Math.max(1, Math.round(song.header.ppq * n.beats)),
        midi: n.pitch,
        velocity: n.velocity / 127,
      });
  }
  return song;
}
export async function render({ file }) {
  const { inspectAudio } = await import("./audio.js");
  const path = source(file);
  const bin = process.env.FLUIDSYNTH || "fluidsynth";
  const bank =
    process.env.SOUNDFONT ||
    join(
      dettato,
      "Launcher/app/env/lib/python3.12/site-packages/pretty_midi/TimGM6mb.sf2",
    );
  if (!existsSync(bank))
    throw Error("Set SOUNDFONT to an installed General MIDI .sf2 file");
  const song = load(file);
  if (!(song.duration > 0 && song.duration <= 1800))
    throw Error("Choose a non-empty file up to 30 minutes");
  const folder = destination(file),
    wav = join(folder, "float.wav"),
    target = join(folder, "mix.wav");
  try {
    execFileSync(
      bin,
      [
        "-ni",
        "-g",
        "0.15",
        "-O",
        "float",
        "-r",
        "48000",
        "-T",
        "wav",
        "-F",
        wav,
        resolve(bank),
        path,
      ],
      { timeout: 120000, stdio: ["ignore", "pipe", "pipe"] },
    );
    const metrics = inspectAudio({ file: wav });
    if (metrics.peakDBTP === null || metrics.loudnessLUFS === null)
      throw Error("Rendered file has no measurable signal");
    // Static gain retains the relative dynamics. Leave room for true peaks.
    const gainDb = Math.min(-2 - metrics.peakDBTP, -16 - metrics.loudnessLUFS);
    execFileSync(
      "ffmpeg",
      [
        "-nostdin",
        "-n",
        "-v",
        "error",
        "-i",
        wav,
        "-af",
        "volume=" + gainDb + "dB",
        "-c:a",
        "pcm_s24le",
        target,
      ],
      { timeout: 120000 },
    );
    return {
      gainDb,
      file: target,
      sampleRate: 48000,
      format: "Stereo PCM 24-bit WAV",
      bank: basename(bank),
    };
  } finally {
    if (existsSync(wav)) unlinkSync(wav);
  }
}
