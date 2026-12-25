# JavascriptMusic

Explore a recording, work with its MIDI, and prepare a piano performance. The same tools run from the terminal or through a local Model Context Protocol server. The [browser lab](lab/) combines a piano roll, a harmony map and guided song studies.

## Start locally

Use Node.js 22.12 or newer. No API key is needed.

```sh
npm ci
npm test
mkdir -p workspace
npm run lab
```

Open [the local lab](http://127.0.0.1:4173). Import a MIDI file or start a blank score. Choose a track and a grid size, then click to add or remove notes. Select the tracks to keep and export a new MIDI. Attach a matching audio render to follow playback. Files selected in the browser stay in that tab.

Open **[Study · DAYS](http://127.0.0.1:4173/study/index.html)** for six listening exercises on FLOW’s song. In **Chord progression**, the width of each chord shows how long it lasts. Loop **ii–V–I** with the optional pause to sing the resolution. Compare **Approach A** and **Approach B** to hear how the next pass points to E♭ minor. In the other topics, compare two possible keys, tap the pulse, trace the instruments and compare two piano reductions. Answers unlock feedback. The browser saves progress and notes separately for each topic on this device and port. The lesson works silently without audio.

For listening, expand **Local recordings** and choose your own files. Cues assume a 4:16 band recording and two matching piano edits with five seconds trimmed from the start. Piano I is the first reduction. Piano II is the lyrical edit with a rolled ending. The clock shows the selected file’s time. The lesson restarts the ending when switching to or from Piano II during its slowdown.

For automatic loading, set any of `DAYS_BAND`, `DAYS_FIRST` and `DAYS_LYRICAL` to the full paths of the corresponding MP3 or M4A files before starting the lab. This opts those files into local HTTP access by programs on your computer while the server runs. Use the 127.0.0.1 URL. The lab provides no directory listing or arbitrary file endpoint. No recordings are included in Git.

Open the **[Harmony map](http://127.0.0.1:4173/harmony/index.html)** from the lab to compare chord color and right-hand voicing over a fixed melody note. This silent experiment runs in a separate tab. The [research notes](docs/harmony-map.md) explain the controls and propose a few ways to test them.

The [recovered experiment hub](music-toolkit/chrome-music-lab/clone/) contains the original CSS illustrations and links to 14 Chrome Music Lab experiments. The [exercise catalog](music-toolkit/chrome-music-lab/experiments.json) connects each topic to local tools. External experiments require internet access. This project is independent of Google.

## Use from any agent

Run `node src/cli.js help` to get JSON schemas for every command. Commands take one JSON object or `-` for standard input. Output is JSON. New exports have unique folders and leave the source in place.

```sh
# Put a recording or MIDI file you can use in workspace first.
node src/cli.js list
node src/cli.js analyze '{"file":"take.mid"}'
node src/cli.js piano '{"file":"take.mid","simple":true}'
node src/cli.js lessons '{"topic":"rhythm"}'
```

For MCP, launch `node /absolute/path/to/JavascriptMusic/src/mcp.js` over stdio. Use [the configuration example](docs/mcp.example.json), replacing all paths. For Codex:

```sh
codex mcp add javascriptmusic -- "$(command -v node)" "$PWD/src/mcp.js"
```

The default media folder is `workspace/` beside this README. Set `MUSIC_WORKSPACE` to a dedicated directory to change it. Both absolute and relative file arguments must resolve inside this folder. Keep private media out of Git. The server returns paths, measurements and track summaries. It has no publishing tool.

| MCP tool | Purpose |
| --- | --- |
| `music_list` | Find recordings and scores in the workspace, 100 at a time |
| `music_audio` | Inspect format, duration, loudness, dynamic range and true peak with FFmpeg |
| `music_transcribe` | Start a local Dettato job on audio or video |
| `music_status` | Resume a job by ID, even after disconnecting |
| `music_analyze` | Inspect MIDI tracks, pitch classes, ranges, velocity, simultaneous notes and tempo events |
| `music_select` | Export chosen MIDI tracks by zero-based index |
| `music_import_score` | Encode explicit score data supplied by the musician as multitrack MIDI |
| `music_piano` | Reduce pitched parts to bass and melody with optional close chord tones |
| `music_render` | Render an existing MIDI to 48 kHz stereo, 24-bit WAV with static gain |
| `music_hands` | Check how OpenPiano assigns notes and flag skipped or stretched notes |
| `music_lessons` | Search practical exercises by topic or tool |

The CLI uses the same names without the `music_` prefix. [AGENTS.md](AGENTS.md) describes a complete session and how to work with composition assets.

## Shape a piano performance

The default `classic` style keeps the original attack times. For a layered vocal track, try `lyrical`. It follows a single contour across overlapping pitches, gives that line priority over fills, and softens supporting notes. Use `lead` and `bass` to override the detected roles with track indexes from `music_analyze`.

```sh
node src/cli.js piano '{"file":"take.mid","style":"lyrical"}'
```

Review `arrangement.leadPlayed` against `leadAttacks`. These count groups of eligible notes within 55 ms on the lead track. A high count does not establish pitch accuracy. A file with no identified lead has zero tracked lead attacks.

For a recording that fades out, check `arrangement.endingCandidates` in the first result. Each entry describes an existing chord near the end of the **source** MIDI. The choices are ranked by available keys and span, not by how well the song resolves. Audition the phrase first. To finish on one of these chords, pass its numeric `endAt` in seconds and the **original** MIDI to the same tool. This deliberately drops the remaining material in the new export. Omitting `endAt` keeps the full performance.

The ending eases back over the approach, rolls the selected chord from low to high and adds a pedal release. The roll takes only pitches present in that attack. No pitch is duplicated or transposed. A narrow or unsupported chord produces an error instead of a guessed ending. The reduction report includes the source attack, roll start, length and release. Check the resulting file with `music_hands` and listen to the last phrase before sharing.

## Optional engines

**Transcription.** On macOS or Linux, install Git, curl, uv and FFmpeg. Run `./adapters/dettato/install.sh` once, or point `DETTATO_HOME` to your existing Dettato project containing `MCP/`, `Launcher/` and `Input/`. The installer checks out a specific [launcher](https://github.com/cocktailpeanut/dettato.pinokio) revision, pins [Dettato](https://github.com/kobimusic/dettato) and checks the four model downloads against a [manifest](adapters/dettato/Setup/models.json). The models run offline. Installation needs network access. Some Python dependencies are resolved at install time. The worker uses local FFmpeg and POSIX file locks. Test it with `adapters/dettato/MCP/.venv/bin/python adapters/dettato/MCP/test_mcp.py`.

**Rendering.** Install FluidSynth and FFmpeg with ffprobe. On macOS, run `brew install fluid-synth ffmpeg`. Set `SOUNDFONT` to the absolute path of your General MIDI .sf2 file, or use TimGM6mb supplied by pretty_midi in the installed adapter. The renderer aims for −16 LUFS and reserves 2 dB of true peak headroom. It uses a constant gain to retain dynamics. Check the resulting file with `music_audio`. The sound bank changes the timbre. A MIDI voice part has no lyrics.

**Virtual hands.** Use a trusted [OpenPiano](https://github.com/qiao/openpiano) checkout. The adapter was tested with revision `fd63b7a01c65d2092565641944ad454b2d78f7a4`. To install separately:

```sh
git clone https://github.com/qiao/openpiano.git adapters/openpiano
git -C adapters/openpiano checkout --detach fd63b7a01c65d2092565641944ad454b2d78f7a4
pnpm --dir adapters/openpiano install --frozen-lockfile
export OPENPIANO_HOME="$PWD/adapters/openpiano"
pnpm --dir "$OPENPIANO_HOME" dev
```

Load the reduced MIDI in OpenPiano, review its fingering, then use **Export video**. Include the project's sample and model credits when sharing. Check the separate licenses of every recording, score, SoundFont and sample set you use. This repository distributes code and setup instructions only.

## Verification and scope

`npm test` covers MIDI transformations, validation, workspace boundaries, lessons and MCP discovery. With the optional engines installed, run `npm run integration -- take.mid` to check a full local MIDI through the MCP client. This creates a reduction and WAV and verifies the retained notes against their original attacks.

MIDI processing is designed for format 0 and 1 with musical ticks. The editor and reductions are for notes and instruments. Keep your original if it contains detailed controller automation, tempo nuances or custom metadata. Dettato transcriptions can mislabel instruments or miss notes. Their tempo grid may be an export convention. The piano reducer is a heuristic, and the hand count is a simulation.

The [2020 Tone.js experiment](legacy/), [radio player](radio-player/), [taste engine](taste-engine/) and [original project plan](docs/original-vision.md) remain available. The older generator and publishing prototypes are separate from the local tools.
