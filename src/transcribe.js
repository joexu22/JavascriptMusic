import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import {
  copyFileSync,
  constants,
  existsSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import { join, extname, relative, resolve } from "node:path";
import { dettato, source, workspace } from "./music.js";

// Use the same protocol as a stand-alone Dettato agent. Long jobs survive disconnects.
async function call(name, args) {
  const command = join(dettato, "MCP/.venv/bin/python");
  if (!existsSync(command))
    throw Error("Run adapters/dettato/install.sh or set DETTATO_HOME");
  const client = new Client({ name: "javascriptmusic", version: "1.0.0" });
  try {
    await client.connect(
      new StdioClientTransport({
        command,
        args: [join(dettato, "MCP/dettato_mcp.py")],
      }),
    );
    const r = await client.callTool({
      name: "dettato_" + name,
      arguments: args,
    });
    if (r.isError || !r.structuredContent)
      throw Error(r.content[0]?.text || "Dettato failed");
    return r.structuredContent;
  } finally {
    await client.close();
  }
}
export async function transcribe({ file, wait_seconds }) {
  const path = source(file, [
    ".wav",
    ".mp3",
    ".flac",
    ".ogg",
    ".opus",
    ".aif",
    ".aiff",
    ".m4a",
    ".mov",
    ".mp4",
    ".mkv",
    ".webm",
  ]);
  if (!existsSync(join(dettato, "MCP/.venv/bin/python")))
    throw Error("Set DETTATO_HOME or install the local adapter");
  const input = join(dettato, "Input");
  mkdirSync(input, { recursive: true });
  let filename = relative(input, path);
  if (filename.startsWith("..")) {
    const dest = join(
      mkdtempSync(join(input, "jsm-")),
      "source" + extname(path),
    );
    copyFileSync(path, dest, constants.COPYFILE_EXCL);
    filename = relative(input, dest);
  }
  const record = await call("transcribe", { filename, wait_seconds });
  return localize(record);
}
export async function status({ job_id, wait_seconds }) {
  if (!/^[a-f0-9]{32}$/.test(job_id)) throw Error("Invalid Dettato job_id");
  return localize(await call("status", { job_id, wait_seconds }));
}
function localize(record) {
  if (record.state !== "complete") return record;
  const path = resolve(record.midi_path);
  if (!relative(workspace, path).startsWith(".."))
    return { ...record, file: source(path) };
  mkdirSync(workspace, { recursive: true });
  const dir = mkdtempSync(join(workspace, "transcription-"));
  const file = join(dir, "source.mid");
  copyFileSync(path, file, constants.COPYFILE_EXCL);
  writeFileSync(join(dir, "summary.json"), readFileSync(record.summary_path), {
    flag: "wx",
  });
  return { ...record, file };
}
