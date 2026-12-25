import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const files = new Map([
  ["/", "lab/index.html"],
  ...["index.html", "map.css", "map.js", "theory.js"].map((file) => [
    "/harmony/" + file,
    "lab/harmony/" + file,
  ]),
  ["/lab.css", "lab/lab.css"],
  ["/lab.js", "lab/lab.js"],
  ["/midi.js", "node_modules/@tonejs/midi/build/Midi.js"],
  ["/experiments.json", "music-toolkit/chrome-music-lab/experiments.json"],
  ...["index.html", "app.js", "styles.css"].map((f) => [
    "/hub/" + f,
    "music-toolkit/chrome-music-lab/clone/" + f,
  ]),
]);
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
};
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  const f = files.get(req.url);
  if (!f || req.method !== "GET") {
    res.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(new URL("../" + f, import.meta.url));
    res
      .writeHead(200, {
        "content-type": types[f.split(".").pop()] + "; charset=utf-8",
        "cache-control": "no-store",
        "X-Content-Type-Options": "nosniff",
      })
      .end(bytes);
  } catch {
    res.writeHead(500).end("Missing asset. Run npm ci.");
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Music lab at http://127.0.0.1:" + port),
);
