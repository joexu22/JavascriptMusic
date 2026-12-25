import test from "node:test";
import assert from "node:assert/strict";
import { inspectHarmony, compareVoicings } from "../lab/harmony/theory.js";

test("chord color and melodic density are separate decisions", () => {
  const { chord, pitch } = inspectHarmony(0, 0, 0, false);
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((i) => chord(0, i).label),
    ["C5", "C", "Cadd9", "Cmaj7", "Cmaj9"],
  );
  assert.deepEqual(
    compareVoicings(72, chord(0, 1).pool).map((shape) => shape.map(pitch)),
    [["C5"], ["G4", "C5"], ["C4", "C5"], ["C4", "E4", "G4", "C5"]],
  );
  assert.equal(chord(4, 3).label, "G7");
  assert.equal(chord(7, 3).label, "Fm6");
  assert.equal(chord(7, 4).label, "Fm6/9");
  assert.equal(chord(2, 2).label, "Em7");
});

test("a borrowed minor subdominant lowers the sixth in both D major rows", () => {
  for (const [fit, position] of [
    [false, 5],
    [true, 4],
  ]) {
    const before = inspectHarmony(2, 0, 0, fit),
      after = inspectHarmony(2, 0, 7, fit);
    assert.equal(before.pitch(before.notes[position].number), "B4");
    assert.equal(after.pitch(after.notes[position].number), "B♭4");
    assert.equal(after.chord(7, 2).label, "Gmadd9");
  }
});

test("minor distinguishes a major dominant from a borrowed major tonic", () => {
  const dominant = inspectHarmony(0, 1, 4, false);
  assert.equal(dominant.pitch(dominant.notes[6].number), "B4");
  assert.equal(dominant.chord(1, 0).label, "Dø");
  assert.equal(dominant.chord(8, 1).label, "D♭");
  const tonic = inspectHarmony(0, 1, 9, false);
  assert.equal(tonic.chord(9, 3).tones, "C · E · G · B");
  assert.equal(tonic.pitch(71), "B4");
});

test("every selection keeps the melody on top and suggestions in bounds", () => {
  for (let tonic = 0; tonic < 12; tonic++)
    for (const mode of [0, 1])
      for (let slot = 0; slot < 10; slot++)
        for (const fit of [true, false]) {
          const map = inspectHarmony(tonic, mode, slot, fit);
          assert.ok(map.suggested.every((i) => i >= 0 && i < 10));
          assert.equal(map.notes.length, 10);
          for (let color = 0; color < 5; color++) {
            const { label, tones, pool } = map.chord(slot, color);
            assert.doesNotMatch(label + tones, /undefined|NaN/);
            for (const { number } of map.notes) {
              for (const shape of compareVoicings(number, pool)) {
                assert.equal(shape.at(-1), number);
                assert.ok(
                  shape.every((n, i) => n >= 57 && (!i || n > shape[i - 1])),
                );
                assert.ok(
                  shape.every((n) => /^[A-G][♭♯𝄫𝄪]*\d$/u.test(map.pitch(n))),
                );
              }
            }
          }
        }
});
