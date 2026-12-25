import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const files = new Map([
  ["/", "lab/index.html"],
  ...["index.html", "study.css", "study.js", "days.js", "player.js"].map(
    (file) => ["/study/" + file, "lab/study/" + file],
  ),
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
// Only a local launcher can opt in to these three files. No request supplies a path.
const recordings = new Map([
  ["/study/audio/band", process.env.DAYS_BAND],
  ["/study/audio/first", process.env.DAYS_FIRST],
  ["/study/audio/lyrical", process.env.DAYS_LYRICAL],
]);
const server = createServer(async (req, res) => {
  if (req.method === "GET" && recordings.has(req.url)) {
    if (
      req.headers.host !== "127.0.0.1:" + req.socket.localPort ||
      req.headers["x-study"] !== "local" ||
      (req.headers["sec-fetch-site"] &&
        req.headers["sec-fetch-site"] !== "same-origin")
    ) {
      res.writeHead(403).end();
      return;
    }
    const path = recordings.get(req.url);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (!path) {
      res.writeHead(204).end();
      return;
    }
    try {
      const bytes = await readFile(path);
      res
        .writeHead(200, {
          "Content-Type": path.toLowerCase().endsWith(".mp3")
            ? "audio/mpeg"
            : "audio/mp4",
        })
        .end(bytes);
    } catch {
      res.writeHead(204).end();
    }
    return;
  }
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
});
server.listen(port, "127.0.0.1", () =>
  console.log("Music lab at http://127.0.0.1:" + server.address().port),
);
