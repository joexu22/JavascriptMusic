import { hands } from "./hands.js";
import { inspectAudio } from "./audio.js";
import { z } from "zod";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  load,
  save,
  analyze,
  piano,
  stems,
  importScore,
  scoreSchema,
  render,
  workspace,
  dettato,
} from "./music.js";
import { transcribe, status } from "./transcribe.js";
const file = z
  .string()
  .min(1)
  .describe("A file under the configured music workspace");
const track = z.int().min(0);
const wait_seconds = z.int().min(0).max(30).default(10);
const lab = new URL(
  "../music-toolkit/chrome-music-lab/experiments.json",
  import.meta.url,
);
const experiments = JSON.parse(readFileSync(lab, "utf8"));
export const tools = {
  list: {
    read: true,
    description:
      "List local files and check whether the transcription adapter is installed.",
    input: { offset: z.int().nonnegative().default(0) },
    run: ({ offset }) => {
      const files = existsSync(workspace)
        ? readdirSync(workspace, { recursive: true, withFileTypes: true })
            .filter(
              (e) =>
                e.isFile() &&
                /\.(mid|midi|wav|mp3|mp4|ogg|opus|flac|m4a|mov|webm|mkv|aiff?)$/i.test(
                  e.name,
                ),
            )
            .map((e) => join(e.parentPath, e.name))
            .sort()
        : [];
      return {
        workspace,
        files: files.slice(offset, offset + 100),
        total: files.length,
        dettatoInstalled: existsSync(join(dettato, "MCP/.venv/bin/python")),
      };
    },
  },
  hands: {
    read: true,
    description:
      "Check the piano reduction with the installed OpenPiano virtual hand planner. Report skipped notes and reach warnings.",
    input: { file },
    run: hands,
  },
  audio: {
    read: true,
    description:
      "Measure the first audio stream with FFmpeg. Return duration, sample rate, channels, integrated loudness, range and true peak.",
    input: { file },
    run: inspectAudio,
  },
  analyze: {
    read: true,
    description:
      "Analyze MIDI timing metadata, track indexes, note counts, pitch classes, ranges and dynamics. A MIDI tempo is not necessarily measured BPM.",
    input: { file },
    run: ({ file }) => analyze(load(file)),
  },
  piano: {
    description:
      "Reduce an existing MIDI to piano. Use lyrical to prioritize a continuous lead. An explicit endAt cuts the fade and rolls an existing chord.",
    input: {
      file,
      style: z.enum(["classic", "lyrical"]).default("classic"),
      endAt: z
        .number()
        .nonnegative()
        .optional()
        .describe(
          "Optional source seconds. Stop at the chord nearest this point, slow the approach, roll and sustain it. Omits everything after this chord.",
        ),
      lead: track.optional(),
      bass: track.optional(),
      simple: z.boolean().default(false),
    },
    run: piano,
  },
  select: {
    description: "Isolate one or more zero-based MIDI tracks in a new file.",
    input: { file, tracks: z.array(track).min(1) },
    run: stems,
  },
  import_score: {
    description:
      "Encode a supplied score as MIDI. Use quarter-note beats starting at zero and General MIDI programs starting at zero.",
    input: scoreSchema.shape,
    run: (input) => save(importScore(input), "score.mid"),
  },
  render: {
    description:
      "Render an existing MIDI to stereo 24-bit WAV with a local SoundFont and FluidSynth.",
    input: { file },
    run: render,
  },
  transcribe: {
    description:
      "Transcribe authorized local audio or video via Dettato. Check a queued job with music_status. On completion use file with music_analyze.",
    input: { file, wait_seconds },
    run: transcribe,
  },
  status: {
    description:
      "Check a Dettato transcription by job ID. A completed external job may be copied to the workspace.",
    input: { job_id: z.string().regex(/^[a-f0-9]{32}$/), wait_seconds },
    run: status,
  },
  lessons: {
    read: true,
    description:
      "Look up a music concept in the recovered Music Lab hub and get a practical exercise and matching tools.",
    input: { topic: z.string().default("") },
    run: ({ topic }) => ({
      experiments: experiments.filter((x) =>
        JSON.stringify(x).toLowerCase().includes(topic.toLowerCase()),
      ),
    }),
  },
};
export async function run(name, input) {
  const tool = Object.hasOwn(tools, name) && tools[name];
  if (!tool) throw Error("Unknown tool");
  return await tool.run(z.strictObject(tool.input).parse(input));
}
