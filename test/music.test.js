import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
const dir = mkdtempSync(join(tmpdir(), "jsmusic-test-"));
process.env.MUSIC_WORKSPACE = dir;
const { run } = await import("../src/tools.js");
const { load } = await import("../src/music.js");
test.after(() => rmSync(dir, { recursive: true, force: true }));
const note = { pitch: 60, beat: 0, beats: 1, velocity: 85 };
const event = {
  name: "isolated key",
  bpm: 90,
  tracks: [{ name: "Piano", program: 0, notes: [note] }],
};
test("import, select and reduce a single key without inventing notes", async () => {
  const first = await run("import_score", event);
  const other = await run("select", { file: first.file, tracks: [0] });
  assert.notEqual(first.file, other.file);
  const reduced = await run("piano", { file: first.file });
  assert.equal(reduced.noteCount, 1);
  assert.equal(reduced.tracks[0].program, 0);
  assert.deepEqual(reduced.tracks[0].range, [note.pitch, note.pitch]);
  assert.equal(load(reduced.file).tracks[0].notes[0].ticks, 0);
  assert.ok(Math.abs(reduced.seconds - 60 / event.bpm) < 0.001);
  assert.equal(reduced.pitchClasses.C, 1);
  await assert.rejects(run("select", { file: first.file, tracks: [7] }));
});
test("drum-only media, non-MIDI, invalid pitches, and escaped paths fail clearly", async () => {
  const drum = await run("import_score", {
    ...event,
    tracks: [{ ...event.tracks[0], drums: true }],
  });
  await assert.rejects(run("piano", { file: drum.file }), /pitched/);
  await assert.rejects(
    run("import_score", {
      ...event,
      tracks: [{ ...event.tracks[0], notes: [{ ...note, pitch: 128 }] }],
    }),
  );
  writeFileSync(join(dir, "invalid.mid"), "garbage");
  await assert.rejects(run("analyze", { file: "invalid.mid" }), /format/);
  symlinkSync(fileURLToPath(import.meta.url), join(dir, "external.mid"));
  await assert.rejects(run("analyze", { file: "external.mid" }), /inside/);
  await assert.rejects(run("status", { job_id: "../" }));
});
test("all fourteen listening lessons are available", async () => {
  const { experiments } = await run("lessons", {});
  assert.equal(experiments.length, 14);
  assert.ok(
    experiments.every((x) => x.url.startsWith("https://") && x.tools.length),
  );
});
test("stdio MCP client discovers tools, reports schema errors and returns structured data", async () => {
  const c = new Client({ name: "test", version: "1.0.0" });
  try {
    await c.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [fileURLToPath(new URL("../src/mcp.js", import.meta.url))],
        env: { MUSIC_WORKSPACE: dir },
      }),
    );
    const names = (await c.listTools()).tools.map((t) => t.name);
    assert.equal(names.length, 11);
    const r = await c.callTool({
      name: "music_import_score",
      arguments: event,
    });
    assert.equal(r.structuredContent.noteCount, 1);
    const a = await c.callTool({
      name: "music_analyze",
      arguments: { file: r.structuredContent.file },
    });
    assert.equal(a.structuredContent.noteCount, 1);
    assert.ok(
      (await c.callTool({ name: "music_status", arguments: { job_id: "bad" } }))
        .isError,
    );
  } finally {
    await c.close();
  }
});
