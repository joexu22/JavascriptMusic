import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { source } from "./music.js";

// Load the same fingering engine as the video renderer from a trusted local checkout.
// Pass only the validated path, never score text, to the separate TypeScript runtime.
const check = `
import fs from 'node:fs'
import {parseMidi} from './packages/score/src/index.ts'
import {planPerformance} from './packages/fingering/src/index.ts'
const bytes=fs.readFileSync(process.argv[1])
const score=parseMidi(Uint8Array.from(bytes).buffer,'score.mid')
const {notes,unplayed}=planPerformance(score.notes,score.pedals)
console.log(JSON.stringify({seconds:score.duration,notes:score.notes.length,unplayed:unplayed.length,
left:notes.filter(n=>n.hand==='left').length,right:notes.filter(n=>n.hand==='right').length,
forced:notes.filter(n=>n.forced).length,warnings:score.warnings}))
`;
export function hands({ file }) {
  const cwd = resolve(process.env.OPENPIANO_HOME || "adapters/openpiano");
  if (!existsSync(join(cwd, "packages/fingering/src/index.ts")))
    throw Error("Set OPENPIANO_HOME to your installed OpenPiano project");
  return JSON.parse(
    execFileSync(
      process.execPath,
      ["--import", "tsx", "--input-type=module", "-e", check, source(file)],
      { cwd, timeout: 50000, encoding: "utf8" },
    ),
  );
}
