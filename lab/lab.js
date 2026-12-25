const $ = (id) => document.getElementById(id);
const canvas = $("roll"),
  ctx = canvas.getContext("2d");
const colors = [
  "#bdf58a",
  "#ffad76",
  "#91d4fc",
  "#e4a7ff",
  "#ffe575",
  "#ff8a90",
  "#4ce5ca",
];
const W = canvas.width,
  px = 14,
  label = 60,
  length = 16,
  beat = (W - label) / length;
let song, selected, offset, history, title, topPitch, href;
const active = () => Number($("part").value);
function setScore(next, name) {
  $("player").pause();
  $("player").removeAttribute("src");
  $("audio").value = "";
  song = next;
  if (!song.tracks.length) song.addTrack().name = "Piano";
  selected = song.tracks.map(() => true);
  offset = 0;
  history = [];
  title = name;
  $("title").textContent = name;
  refresh(0);
  const first = song.tracks
    .flatMap((t) => t.notes.slice(0, 100))
    .find((n) => n.midi > 48);
  if (first)
    offset = Math.max(0, Math.floor(first.ticks / song.header.ppq) - 4);
  draw();
  canvas.parentElement.scrollTop =
    ((topPitch - (first?.midi ?? 64) - 10) * px * canvas.clientWidth) / W;
}
function refresh(id) {
  $("tracks").replaceChildren();
  $("part").replaceChildren();
  song.tracks.forEach((t, i) => {
    const name = t.name || t.instrument.name || "Track " + (i + 1);
    $("part").add(new Option(name, i));
    const l = document.createElement("label"),
      box = document.createElement("input");
    l.style.color = box.style.accentColor = colors[i % colors.length];
    box.type = "checkbox";
    box.checked = selected[i];
    box.onchange = () => {
      selected[i] = box.checked;
      draw();
    };
    l.append(box, name + " · " + t.notes.length);
    $("tracks").append(l);
  });
  $("part").value = id;
  draw();
}
function draw() {
  const step = Number($("step").value);
  topPitch = 127;
  if (canvas.height !== 128 * px + 28) canvas.height = 128 * px + 28;
  ctx.font = "12px monospace";
  for (let i = 0; i < 128; i++) {
    const pitch = topPitch - i,
      y = 28 + i * px;
    ctx.fillStyle = [1, 3, 6, 8, 10].includes(pitch % 12)
      ? "#181c1d"
      : "#272d2b";
    ctx.fillRect(0, y, W, px - 1);
    if (pitch % 12 === 0) {
      ctx.fillStyle = "#a6b3a9";
      ctx.fillText("C" + (pitch / 12 - 1), 12, y + 11);
    }
  }
  for (let b = 0; b < length; b += step) {
    ctx.fillStyle =
      b % 4 === 0 ? "#555e58" : b % 1 === 0 ? "#3f4944" : "#303733";
    ctx.fillRect(label + b * beat, 28, 1, canvas.height);
    if (b % 1 === 0) {
      ctx.fillStyle = "#acb4af";
      ctx.fillText(offset + b + 1, label + b * beat + 6, 18);
    }
  }
  const ppq = song.header.ppq;
  let count = 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(label, 28, W - label, canvas.height - 28);
  ctx.clip();
  song.tracks.forEach((t, i) => {
    if (!selected[i]) return;
    count += t.notes.length;
    ctx.fillStyle = colors[i % colors.length];
    for (const n of t.notes) {
      const x = label + (n.ticks / ppq - offset) * beat,
        w = (n.durationTicks / ppq) * beat;
      if (x + w < label || x >= W) continue;
      ctx.globalAlpha = 0.5 + 0.5 * n.velocity;
      ctx.fillRect(
        x,
        29 + (topPitch - n.midi) * px,
        Math.max(2, w - 1),
        px - 3,
      );
    }
  });
  ctx.restore();
  $("page").textContent = "Beats " + (offset + 1) + "–" + (offset + length);
  $("back").disabled = offset === 0;
  $("undo").disabled = !history.length;
  $("save").disabled = !count;
  $("stats").textContent =
    count.toLocaleString() +
    " notes · " +
    (song.duration || 0).toFixed(1) +
    " s";
}
canvas.onclick = (e) => {
  const r = canvas.getBoundingClientRect(),
    x = ((e.clientX - r.left) * W) / r.width - label,
    y = ((e.clientY - r.top) * canvas.height) / r.height - 28;
  if (x < 0 || y < 0) return;
  const id = active(),
    track = song.tracks[id],
    pitch = topPitch - Math.floor(y / px),
    at = offset + x / beat,
    step = Number($("step").value),
    ppq = song.header.ppq;
  if (
    !selected[id] ||
    pitch < 0 ||
    !$("velocity").reportValidity() ||
    !$("velocity").value
  )
    return;
  const old = track.notes.find(
    (n) =>
      n.midi === pitch &&
      n.ticks <= at * ppq &&
      n.ticks + n.durationTicks > at * ppq,
  );
  history.push({ id, notes: track.notes.slice() });
  if (history.length > 60) history.shift();
  if (old) track.notes.splice(track.notes.indexOf(old), 1);
  else
    track.addNote({
      midi: pitch,
      ticks: Math.round(Math.floor(at / step) * step * ppq),
      durationTicks: Math.round(step * ppq),
      velocity: Number($("velocity").value) / 127,
    });
  refresh(id);
};
$("undo").onclick = () => {
  const item = history.pop();
  if (item) {
    song.tracks[item.id].notes = item.notes;
    refresh(item.id);
  }
};
$("back").onclick = () => {
  offset = Math.max(0, offset - length);
  draw();
};
$("next").onclick = () => {
  offset += length;
  draw();
};
$("step").onchange = draw;
$("add").onclick = () => {
  const used = new Set(song.tracks.map((t) => t.channel));
  const channel = Array.from({ length: 16 }, (_, i) => i).find(
    (i) => i !== 9 && !used.has(i),
  );
  if (channel === undefined) return alert("All melodic channels are in use.");
  const t = song.addTrack();
  t.channel = channel;
  t.name = "Piano " + song.tracks.length;
  selected.push(true);
  refresh(song.tracks.length - 1);
};
$("save").onclick = () => {
  const copy = new Midi();
  copy.fromJSON(song.toJSON());
  copy.tracks = copy.tracks.filter((_, i) => selected[i]);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([copy.toArray()], { type: "audio/midi" }),
  );
  link.download = title.replace(/\.midi?$/i, "") + " - selection.mid";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
};
$("new").onclick = () => {
  if (
    !song.tracks.some((t) => t.notes.length) ||
    confirm("Start over? Export any edits you want to keep first.")
  )
    setScore(new Midi(), "Untitled");
};
$("open").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 32 * 1024 * 1024) throw Error();
    const data = await file.arrayBuffer();
    if (new DataView(data).getUint32(0) !== 0x4d546864) throw Error();
    setScore(new Midi(data), file.name);
  } catch {
    alert("Choose a readable MIDI file under 32 MB.");
  }
  e.target.value = "";
};
$("audio").onchange = (e) => {
  const file = e.target.files[0];
  if (file) {
    if (href) URL.revokeObjectURL(href);
    href = URL.createObjectURL(file);
    $("player").src = href;
  }
};
$("player").ontimeupdate = () => {
  const at =
    song.header.secondsToTicks($("player").currentTime) / song.header.ppq;
  offset = Math.floor(at / length) * length;
  draw();
  ctx.fillStyle = "white";
  ctx.fillRect(label + (at - offset) * beat, 28, 2, canvas.height);
};
setScore(new Midi(), "Untitled");
for (const item of await (await fetch("/experiments.json")).json()) {
  const a = document.createElement("a"),
    article = document.createElement("article"),
    text = document.createElement("p");
  a.textContent = item.title + " ↗";
  a.href = item.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  text.textContent = item.exercise;
  article.append(a, text);
  $("cards").append(article);
}
