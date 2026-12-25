import { versions, windowFor, switchTime, slowdown, beatAt } from "./days.js";
const el = (id) => document.getElementById(id);
const clock = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");

export function createPlayer(onPosition) {
  let lesson,
    current = versions[0],
    position = 0,
    frame,
    loop = false,
    predict = false,
    predicted = false;
  const audios = new Map(),
    controls = new Map();
  const bounds = (v = current) => {
    const range = windowFor(lesson, v, audios.get(v)?.duration);
    return range.end > range.start ? range : windowFor(lesson, v);
  };
  const available = (v) =>
    audios.has(v) && audios.get(v).duration > bounds(v).start;
  const track = () => (available(current) ? audios.get(current) : null);

  function paint() {
    el("seek").value = position;
    el("clock").textContent = clock(position) + " / " + clock(bounds().end);
    el("play").textContent = track()?.paused === false ? "Ⅱ Pause" : "▶ Play";
    const time = position + current.offset;
    const count =
      current.id === "lyrical" && time >= slowdown ? -1 : beatAt(time);
    [...el("beats").children].forEach((s, i) =>
      s.classList.toggle("on", i === count),
    );
    onPosition(time);
  }

  function sync() {
    const { start, end } = bounds();
    for (const [v, b] of controls) {
      b.disabled = !available(v);
      b.setAttribute("aria-pressed", v === current);
    }
    el("seek").min = start;
    el("seek").max = end;
    el("play").disabled = !track();
    el("message").textContent = track()
      ? ""
      : "Silent study · Scrub the passage or choose a local recording below.";
    seek(position);
  }

  function seek(at) {
    const { start, end } = bounds();
    position = Math.min(end, Math.max(start, at));
    predicted = position + current.offset >= lesson.pauseAt;
    const audio = track();
    if (audio) {
      audio.currentTime = position;
      el("message").textContent = "";
    }
    paint();
  }

  function tick() {
    cancelAnimationFrame(frame);
    const audio = track();
    if (!audio) return;
    const { start, end } = bounds();
    position = audio.currentTime;
    if (
      predict &&
      !predicted &&
      position + current.offset >= lesson.pauseAt &&
      position < end
    ) {
      predicted = true;
      audio.pause();
      el("message").textContent = "Hum the landing, then press Play to check.";
      paint();
      return;
    }
    if (position >= end || audio.ended) {
      audio.pause();
      seek(start);
      if (loop) play();
      return;
    }
    paint();
    if (!audio.paused) frame = requestAnimationFrame(tick);
  }
  function play() {
    const audio = track();
    if (!audio) return;
    if (position >= bounds().end) seek(bounds().start);
    el("message").textContent = "";
    audio.playbackRate = Number(el("rate").value);
    audio
      .play()
      .then(tick)
      .catch((error) => {
        if (error.name !== "AbortError")
          el("message").textContent =
            "Unable to play. Try another local audio file.";
        paint();
      });
  }

  function select(v) {
    if (current === v) return;
    const playing = track()?.paused === false;
    if (playing) position = track().currentTime;
    track()?.pause();
    position = switchTime(lesson, current, v, position);
    current = v;
    sync();
    if (playing) play();
  }

  function open(next, continuePlayback = false) {
    const resume = continuePlayback && track()?.paused === false;
    if (lesson) track()?.pause();
    cancelAnimationFrame(frame);
    if (!continuePlayback) predict = false;
    lesson = next;
    if (!available(current)) current = versions.find(available) ?? versions[0];
    position = bounds().start;
    sync();
    if (resume) play();
  }

  const pending = new Map();
  function load(v, blob) {
    const audio = document.createElement("audio");
    pending.set(v, audio);
    audio.preload = "metadata";
    // Browsers suspend animation frames when the user opens the Harmony Map.
    audio.ontimeupdate = () => {
      if (document.hidden && !audio.paused && audio === track()) tick();
    };
    audio.onended = () => {
      if (audio === track() && audio.ended) tick();
    };
    audio.onloadedmetadata = () => {
      audio.onloadedmetadata = null;
      if (pending.get(v) !== audio || !Number.isFinite(audio.duration)) {
        URL.revokeObjectURL(audio.src);
        return;
      }
      const old = audios.get(v);
      if (old) {
        old.pause();
        URL.revokeObjectURL(old.src);
        old.remove();
      }
      audios.set(v, audio);
      document.body.append(audio);
      if (!track() && (!pending.has(versions[0]) || audios.has(versions[0])))
        select(versions.find(available) ?? versions[0]);
      sync();
      if (!available(v))
        el("message").textContent = v.name + " ends before this passage.";
    };
    audio.onerror = () => {
      URL.revokeObjectURL(audio.src);
      if (pending.get(v) === audio) {
        pending.delete(v);
        if (!track()) select(versions.find(available) ?? versions[0]);
        el("message").textContent =
          "Cannot read " + v.name + ". Try a different audio file.";
      }
    };
    audio.src = URL.createObjectURL(blob);
  }
  async function preload(v) {
    try {
      const response = await fetch("/study/audio/" + v.id, {
        headers: { "X-Study": "local" },
      });
      if (response.status !== 200) return;
      const blob = await response.blob();
      if (!pending.has(v)) load(v, blob);
    } catch {
      /* Local recordings are optional. */
    }
  }
  for (const v of versions) {
    const button = document.createElement("button");
    button.textContent = v.name;
    button.onclick = () => select(v);
    controls.set(v, button);
    el("versions").append(button);
    const label = document.createElement("label"),
      input = document.createElement("input");
    input.type = "file";
    input.accept = "audio/*";
    input.onchange = () => {
      if (input.files.length) load(v, input.files[0]);
    };
    label.append(v.name, input);
    el("inputs").append(label);
  }
  // Prefer the band on first load regardless of audio file size.
  preload(versions[0]).then(() => versions.slice(1).forEach(preload));
  el("play").onclick = () => {
    if (track()?.paused) play();
    else {
      track()?.pause();
      paint();
    }
  };
  el("rewind").onclick = () => seek(bounds().start);
  el("seek").oninput = (e) => seek(Number(e.target.value));
  el("rate").onchange = (e) => {
    if (track()) track().playbackRate = Number(e.target.value);
  };
  el("loop").onclick = () =>
    el("loop").setAttribute("aria-pressed", (loop = !loop));
  return {
    open,
    jump: (time) => seek(time - current.offset),
    setPrediction: (enabled) => {
      predict = enabled;
    },
  };
}
