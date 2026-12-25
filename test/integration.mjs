/** Optional acceptance test on an authorized local multitrack file. */
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import { load } from "../src/music.js";
const file = process.argv[2];
assert(file, "Supply an existing multitrack MIDI path in MUSIC_WORKSPACE");
const client = new Client({ name: "music-integration", version: "1.0.0" });
async function call(name, args) {
  const r = await client.callTool({ name: "music_" + name, arguments: args });
  assert(!r.isError, r.content[0]?.text);
  return r.structuredContent;
}
try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL("../src/mcp.js", import.meta.url))],
      env: Object.fromEntries(
        [
          "MUSIC_WORKSPACE",
          "DETTATO_HOME",
          "OPENPIANO_HOME",
          "SOUNDFONT",
          "FLUIDSYNTH",
        ]
          .filter((k) => process.env[k])
          .map((k) => [k, process.env[k]]),
      ),
    }),
  );
  const a = await call("analyze", { file });
  const keys = new Set(
    load(file)
      .tracks.filter((t) => !t.instrument.percussion)
      .flatMap((t) => t.notes.map((n) => n.ticks + ":" + n.midi)),
  );
  const p = await call("piano", { file });
  for (const track of load(p.file).tracks) {
    assert.equal(track.instrument.number, 0);
    for (const n of track.notes) assert(keys.has(n.ticks + ":" + n.midi));
  }
  const h = await call("hands", { file: p.file });
  const r = await call("render", { file: p.file });
  const audio = await call("audio", { file: r.file });
  assert(audio.seconds >= p.seconds && audio.loudnessLUFS != null);
  console.log({
    original: a.noteCount,
    reduced: p.noteCount,
    polyphony: p.peakPolyphony,
    handPlan: h,
    render: r,
    audio,
  });
} finally {
  await client.close();
}
