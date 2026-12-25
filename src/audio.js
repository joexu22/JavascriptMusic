import { execFileSync, spawnSync } from "node:child_process";
import { extname } from "node:path";
import { source } from "./music.js";
const formats = {
  ".wav": "wav",
  ".mp3": "mp3",
  ".flac": "flac",
  ".ogg": "ogg",
  ".opus": "ogg",
  ".aif": "aiff",
  ".aiff": "aiff",
  ".mov": "mov",
  ".mp4": "mov",
  ".m4a": "mov",
  ".mkv": "matroska",
  ".webm": "matroska",
};
export function inspectAudio({ file }) {
  const path = source(file, Object.keys(formats));
  const input = [
    "-protocol_whitelist",
    "file",
    "-f",
    formats[extname(path).toLowerCase()],
    "-i",
    path,
  ];
  const opt = {
    encoding: "utf8",
    timeout: 90000,
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 4 * 1024 * 1024,
  };
  const metadata = JSON.parse(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        ...input,
        "-select_streams",
        "a:0",
        "-show_entries",
        "stream=codec_name,sample_rate,channels:format=duration",
        "-of",
        "json",
      ],
      opt,
    ),
  );
  if (!metadata.streams.length) throw Error("No audio stream found");
  const [audio] = metadata.streams;
  // Capture only the three EBU R128 summary metrics, never the recording.
  const report = spawnSync(
    "ffmpeg",
    [
      "-nostdin",
      "-hide_banner",
      "-nostats",
      ...input,
      "-map",
      "0:a:0",
      "-af",
      "ebur128=peak=true:framelog=verbose",
      "-f",
      "null",
      "-",
    ],
    { ...opt, stdio: ["ignore", "pipe", "pipe"], shell: false },
  );
  if (report.error || report.status !== 0)
    throw Error("Unable to inspect audio with FFmpeg");
  const read = (key) => {
    const value = Number(report.stderr.match(key)?.[1]);
    return Number.isFinite(value) ? value : null;
  };
  return {
    loudnessLUFS: read(/I:\s+(-?[\d.]+) LUFS/),
    rangeLU: read(/LRA:\s+([\d.]+) LU/),
    peakDBTP: read(/Peak:\s+(-?[\d.]+) dBFS/),
    codec: audio.codec_name,
    sampleRate: Number(audio.sample_rate),
    channels: audio.channels,
    seconds: Number(metadata.format.duration) || null,
  };
}
