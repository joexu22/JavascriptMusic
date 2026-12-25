import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  lessons,
  chords,
  passages,
  progressionAt,
  versions,
  bar,
  beat,
  downbeat,
  beatAt,
  windowFor,
  switchTime,
  slowdown,
} from "../lab/study/days.js";
import { inspectHarmony } from "../lab/harmony/theory.js";

test("each study has a unique route, an answer and a playable passage", () => {
  assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length);
  for (const lesson of lessons) {
    assert.ok(lesson.choices[lesson.answer] && lesson.hint && lesson.reason);
    for (const [i, v] of versions.entries()) {
      const { start, end } = windowFor(lesson, v, [256.09, 250.09, 240.161][i]);
      assert.ok(start >= 0 && end > start);
    }
  }
});
test("chorus links match the silent map with F held at the top", () => {
  assert.deepEqual(
    chords.map((c) => c.label),
    ["G♭maj7", "Fm7", "E♭m", "A♭", "D♭"],
  );
  for (const c of chords) {
    const [key, mode, slot, color, note] = c.link
      .split("#")[1]
      .split("-")
      .map(Number);
    const map = inspectHarmony(key, mode, slot, false);
    assert.equal(map.chord(slot, color).tones, c.tones);
    assert.equal(map.pitch(map.notes[note].number), "F5");
    assert.ok(c.at >= lessons[0].start && c.at < lessons[0].end);
    assert.equal(beatAt(c.at), 0);
  }
  for (let i = -4; i < 8; i++)
    assert.equal(beatAt(downbeat + i * bar + 2 * beat), 2);
});
test("the progression moves from two-bar holds to a one-bar cadence", () => {
  const [full, cadence] = passages;
  assert.deepEqual(
    Array.from(
      { length: 7 },
      (_, i) => progressionAt(full, full.start + i * bar).index,
    ),
    [0, 0, 1, 1, 2, 3, 4],
  );
  assert.equal(progressionAt(full, full.end).measure, 7);
  assert.equal(cadence.start, chords[2].at);
  assert.equal(cadence.end, full.end);
  assert.equal(progressionAt(cadence, cadence.pauseAt).index, 1);
  assert.ok(cadence.pauseAt < chords[4].at);
  for (const p of passages) {
    for (const v of versions) {
      const range = windowFor(p, v);
      assert.equal(range.start + v.offset, p.start);
      assert.equal(range.end + v.offset, p.end);
    }
  }
});
test("both approaches land on ii, with a local dominant on the second pass", () => {
  const [, , a, b] = passages;
  for (const p of [a, b]) {
    assert.ok(Math.abs(p.end - p.start - 3 * bar) < 1e-6);
    assert.equal(p.chords.at(-1).label, "E♭m");
    assert.equal(progressionAt(p, p.chords.at(-1).at).measure, 3);
  }
  assert.equal(progressionAt(a, a.start + bar).index, 0);
  const dominant = b.chords[progressionAt(b, b.start + bar).index];
  assert.equal(dominant.role, "V/ii");
  const [key, mode, slot, color, note] = dominant.link
    .split("#")[1]
    .split("-")
    .map(Number);
  const map = inspectHarmony(key, mode, slot, false);
  assert.equal(map.chord(slot, color).label, "B♭7");
  assert.equal(map.pitch(map.notes[note].number), "D5");
});
test("edits track a common clock until the lyrical slowdown", () => {
  const [band, first, lyrical] = versions,
    ending = lessons.at(-1);
  assert.equal(switchTime(lessons[4], band, first, 77), 72);
  assert.equal(switchTime(lessons[4], lyrical, band, 72), 77);
  assert.equal(switchTime(ending, first, lyrical, 230), 230);
  assert.equal(switchTime(ending, band, lyrical, slowdown), ending.start - 5);
  assert.equal(switchTime(ending, lyrical, first, 233), ending.start - 5);
  assert.equal(switchTime(ending, band, first, 240), 235);
  assert.equal(windowFor(ending, lyrical, 240.161).end, 240.161);
});
test("lab exposes only opted-in recordings via exact local requests", async (t) => {
  const server = spawn(process.execPath, ["src/lab.js"], {
    env: {
      ...process.env,
      PORT: "0",
      DAYS_BAND: "package.json",
      DAYS_FIRST: "",
      DAYS_LYRICAL: "",
    },
  });
  t.after(() => server.kill());
  const [line] = await once(server.stdout, "data", {
    signal: AbortSignal.timeout(5000),
  });
  const url = String(line).match(/http:\/\/127.0.0.1:\d+/)[0];
  const get = (path, headers = { "X-Study": "local" }) =>
    fetch(url + path, { headers });
  for (const name of [
    "index.html",
    "study.css",
    "study.js",
    "player.js",
    "days.js",
  ])
    assert.equal((await get("/study/" + name)).status, 200);
  const path = "/study/audio/band";
  assert.equal((await get(path, {})).status, 403);
  assert.equal((await get(path + "?file=package.json")).status, 404);
  assert.equal((await get("/study/audio/package.json")).status, 404);
  assert.equal((await get("/study/audio/first")).status, 204);
  const response = await get(path);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).name, "javascriptmusic");
});
