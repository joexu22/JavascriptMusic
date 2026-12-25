"""Single offline GPU worker. Runs in the existing Dettato environment."""
import fcntl
import json
import os
import subprocess
import sys
import tempfile
import traceback
from pathlib import Path

from local_files import APP, FFMPEG, FORMATS, OUTPUT, input_path, write_record


def run(folder, job):
    def stage(label, completed=None, total=None):
        data = dict(job, state="running", stage=label)
        if total:
            data.update(completed=completed, total=total)
        write_record(folder, data)

    stage("Decoding audio")
    src = input_path(job["filename"])
    os.environ.update(DETTATO_WEIGHTS=str(APP / "models"), HF_HUB_OFFLINE="1",
                      PYTORCH_ENABLE_MPS_FALLBACK="1")
    with tempfile.TemporaryDirectory(prefix="dettato-mcp-") as temp:
        wav = Path(temp) / "mono.wav"
        # Keep the original sample rate for the drum detector. Only local file input.
        decoded = subprocess.run(
            [str(FFMPEG), "-nostdin", "-v", "error", "-xerror", "-protocol_whitelist", "file",
             "-f", FORMATS[src.suffix.lower()], "-i", str(src), "-vn", "-sn", "-dn",
             "-ac", "1", "-c:a", "pcm_f32le", str(wav)], timeout=600)
        if decoded.returncode:
            raise ValueError("Unable to decode an audio track. Try exporting the recording as WAV.")
        stage("Loading Dettato")
        import numpy as np
        import soundfile as sf
        from dettato import Dettato
        from dettato.audio import Audio
        sys.path.insert(0, str(APP))
        from progress import transcribe_with_progress

        samples, rate = sf.read(wav, dtype="float32")
    if not samples.size or samples.size / rate < 1 / 16000 or not np.isfinite(samples).all():
        raise ValueError("Recording contains no usable audio.")
    model = Dettato.from_pretrained()
    result = transcribe_with_progress(model, Audio(samples, rate), stage)
    stage("Saving MIDI")
    summary = result.summary()
    summary.update(source=job["filename"], sample_rate=rate, device=str(model.device))
    midi, details = folder / "transcription.mid", folder / "summary.json"
    result.save_midi(str(midi))
    details.write_text(json.dumps(summary, indent=2, allow_nan=False) + "\n")
    write_record(folder, dict(job, state="complete", midi_path=str(midi), summary_path=str(details),
                              seconds=summary["seconds"], device=str(model.device), tracks=summary["tracks"],
                              note_count=sum(t["notes"] for t in summary["tracks"]),
                              drums_enabled=rate >= 40000))


if __name__ == "__main__":
    folder = OUTPUT / sys.argv[1]
    job = json.loads((folder / "status.json").read_text())
    try:
        with (OUTPUT / ".gpu.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            run(folder, job)
    except Exception as exc:
        traceback.print_exc()
        write_record(folder, dict(job, state="failed", error=str(exc)[:500], log_path=str(folder / "worker.log")))
        sys.exit(1)
