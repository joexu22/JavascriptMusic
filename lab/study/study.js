import { lessons, passages, progressionAt, bar } from "./days.js";
import { createPlayer } from "./player.js";

const el = (id) => document.getElementById(id);
const set = (id, text) => (el(id).textContent = text);
const number = (i) => String(i + 1).padStart(2, "0");
const topics = lessons.map(({ id, title }) => {
  const a = document.createElement("a");
  a.href = "#" + id;
  a.append(document.createElement("span"), title);
  el("topics").append(a);
  return a;
});
let lesson, selected, passage, measure;
const player = createPlayer((time) => {
  if (lesson.id !== "harmony") return;
  const state = progressionAt(passage, time);
  if (measure !== state.measure) {
    measure = state.measure;
    set(
      "measure",
      "Bar " + measure + " of " + el("measures").childElementCount,
    );
    [...el("measures").children].forEach((cell, i) =>
      cell.classList.toggle("current", i === measure - 1),
    );
  }
  const { index } = state;
  if (index === selected) return;
  selected = index;
  const chord = passage.chords[index];
  [...el("chords").children].forEach((b, i) =>
    b.setAttribute("aria-pressed", i === index),
  );
  [...el("keys").children].forEach((key) =>
    key.classList.toggle(
      "lit",
      chord.tones.split(" · ").includes(key.textContent),
    ),
  );
  set("tones", chord.tones);
  set("detail", chord.detail);
  el("map").href = chord.link;
});
function displayPassage(next) {
  passage = next;
  selected = measure = -1;
  [...el("passages").children].forEach((button, i) =>
    button.setAttribute("aria-pressed", passages[i] === passage),
  );
  el("prediction").hidden = passage.pauseAt === undefined;
  el("predict").onchange = () => player.setPrediction(el("predict").checked);
  set("focus", passage.focus);
  set("guide", passage.guide);
  el("chords").replaceChildren();
  el("measures").replaceChildren();
  const count = Math.round((passage.end - passage.start) / bar);
  el("activity").style.setProperty("--bars", count);
  for (let i = 0; i < count; i++) {
    const cell = document.createElement("span");
    cell.textContent = i + 1;
    el("measures").append(cell);
  }
  passage.chords.forEach((c, i) => {
    const bars = Math.round(
      ((passage.chords[i + 1]?.at ?? passage.end) - c.at) / bar,
    );
    const button = document.createElement("button");
    const name = document.createElement("strong");
    name.textContent = c.label;
    button.style.gridColumn = "span " + bars;
    button.title = bars === 1 ? "1 bar" : bars + " bars";
    button.append(name, c.role);
    button.onclick = () => player.jump(c.at);
    el("chords").append(button);
  });
}
function harmony() {
  passages.forEach((p) => {
    const button = document.createElement("button");
    button.textContent = p.name;
    button.onclick = () => {
      displayPassage(p);
      player.open(p, true);
    };
    el("passages").append(button);
  });
  displayPassage(passages[0]);
  let whites = 0;
  for (const note of "C D♭ D E♭ E F G♭ G A♭ A B♭ B".split(" ")) {
    const key = document.createElement("span");
    key.textContent = note;
    key.style.left = (whites * 100) / 7 + "%";
    if (note.includes("♭")) key.className = "black";
    else whites++;
    el("keys").append(key);
  }
}
function key() {
  function scale(minor) {
    el("scale").replaceChildren();
    el("major").setAttribute("aria-pressed", !minor);
    el("minor").setAttribute("aria-pressed", minor);
    const notes = "D♭ E♭ F G♭ A♭ B♭ C".split(" ");
    if (minor) notes.unshift(...notes.splice(5));
    for (const note of notes) {
      const degree = document.createElement("strong");
      degree.textContent = note;
      el("scale").append(degree);
    }
  }
  el("major").onclick = () => scale(false);
  el("minor").onclick = () => scale(true);
  scale(false);
}
function pulse() {
  const taps = [];
  el("tap").onclick = () => {
    const time = performance.now();
    if (time - taps.at(-1) > 2000) taps.length = 0;
    taps.push(time);
    if (taps.length > 9) taps.shift();
    set(
      "tempo",
      taps.length < 4
        ? 4 - taps.length + " more"
        : Math.round(((taps.length - 1) * 60000) / (time - taps[0])) + " BPM",
    );
  };
}

// Keep each answer and note independent across lessons and tabs.
const memory = new Map();
function value(item, field, data) {
  const key = "study.days.1." + item.id + "." + field;
  try {
    if (data === undefined) return memory.get(key) ?? localStorage.getItem(key);
    memory.set(key, data);
    localStorage.setItem(key, data);
    set("save", "Saved in this browser");
  } catch {
    set("save", "Session only");
    return memory.get(key);
  }
}
function progress() {
  let count = 0;
  lessons.forEach((l, i) => {
    const passed = value(l, "passed") === "yes";
    if (passed) count++;
    topics[i].firstChild.textContent = passed ? "✓" : number(i);
    if (l === lesson) topics[i].setAttribute("aria-current", "step");
    else topics[i].removeAttribute("aria-current");
  });
  el("progress").max = lessons.length;
  el("progress").value = count;
  set("count", count + " / " + lessons.length);
  set("done", count === lessons.length ? "All six questions complete." : "");
}
function check(choice) {
  const correct = choice === lesson.answer;
  [...el("choices").children].forEach((b, i) => {
    b.setAttribute("aria-pressed", choice === i);
    b.classList.toggle("wrong", choice === i && !correct);
  });
  set(
    "feedback",
    correct ? "Yes. " + lesson.reason : "Try again. " + lesson.hint,
  );
  if (correct) {
    value(lesson, "passed", "yes");
    progress();
  }
}
function show(focus = false) {
  lesson = lessons.find((l) => l.id === location.hash.slice(1)) ?? lessons[0];
  const index = lessons.indexOf(lesson);
  set("passage", number(index) + "  /  " + lesson.passage);
  for (const id of ["question", "prompt", "insight", "quiz"])
    set(id, lesson[id]);
  selected = -1;
  el("activity").replaceChildren(el(lesson.id).content.cloneNode(true));
  ({ harmony, key, pulse })[lesson.id]?.();
  player.open(lesson.id === "harmony" ? passage : lesson);
  set("feedback", "");
  el("choices").replaceChildren();
  lesson.choices.forEach((text, i) => {
    const button = document.createElement("button");
    button.textContent = text;
    button.onclick = () => check(i);
    el("choices").append(button);
  });
  set("save", "Private to this browser");
  el("notes").value = value(lesson, "notes") ?? "";
  el("notes").oninput = (e) => value(lesson, "notes", e.target.value);
  const next = lessons[(index + 1) % lessons.length];
  set(
    "next",
    (index === lessons.length - 1 ? "Review " : "Next · ") + next.title + " →",
  );
  el("next").onclick = () => (location.hash = next.id);
  progress();
  if (focus) {
    el("question").focus({ preventScroll: true });
    el("passage").scrollIntoView({ block: "start" });
  }
}
window.addEventListener("hashchange", () => show(true));
show();
