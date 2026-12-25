"""Local Dettato MCP server. All protocol traffic uses stdio."""
import fcntl
import json
import re
import subprocess
import threading
import time
import uuid
from typing import Annotated, Any

from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations
from pydantic import Field

from local_files import APP, FFMPEG, FORMATS, INPUT, OUTPUT, PYTHON, ROOT, input_path, write_record

mcp = FastMCP("Dettato", log_level="WARNING", instructions=(
    "Transcribe user-provided local media to multitrack MIDI. Use dettato_list_inputs "
    "to discover filenames. If a transcription is queued or running, call dettato_status "
    "with the job_id until complete or failed. Do not resubmit a pending job."
))
READ = ToolAnnotations(readOnlyHint=True, openWorldHint=False)
WRITE = ToolAnnotations(readOnlyHint=False, destructiveHint=False, idempotentHint=False, openWorldHint=False)
Wait = Annotated[int, Field(ge=0, le=30, description="Maximum seconds to wait for this response. Zero returns immediately.")]


def check_output():
    if OUTPUT.resolve() != OUTPUT:
        raise ValueError("Exports and MCP must be real folders inside the project.")


@mcp.tool(annotations=READ)
def dettato_list_inputs(offset: Annotated[int, Field(ge=0)] = 0) -> dict[str, Any]:
    """List up to 100 local audio/video files in Input and show installation status. No transcription."""
    if INPUT.is_symlink() or not INPUT.is_dir():
        raise ValueError(f"Expected a regular directory at {INPUT}")
    media = []
    for path in INPUT.rglob("*"):
        if path.suffix.lower() in FORMATS:
            try:
                media.append(str(input_path(str(path)).relative_to(INPUT)))
            except (OSError, ValueError, RuntimeError):
                continue
    media.sort()
    required = [PYTHON, ROOT / "MCP/worker.py", APP / "progress.py", ROOT / "Launcher/app/env/.dettato-ready"]
    for model in ("dettato", "dettato-evidence", "dettato-grouper", "dettato-drums"):
        required.extend(APP / "models" / model / f for f in ("model.safetensors", "config.json"))
    return {"input_folder": str(INPUT), "output_folder": str(OUTPUT), "formats": sorted(FORMATS),
            "files": media[offset:offset+100], "count": len(media),
            "next_offset": offset+100 if offset+100 < len(media) else None,
            "missing_files": [str(p) for p in required if not p.is_file()] +
                              ([] if FFMPEG.is_file() else [str(FFMPEG)])}


def read_job(job_id, wait_seconds):
    check_output()
    folder = OUTPUT / job_id
    if not re.fullmatch("[a-f0-9]{32}", job_id) or folder.is_symlink() or not folder.is_dir():
        raise ValueError("Unknown job_id. Use the ID returned by dettato_transcribe.")
    record = folder / "status.json"
    lock = folder / ".active"
    if any(p.is_symlink() or not p.is_file() for p in (record, lock)):
        raise ValueError("Missing or invalid job record.")
    end = time.monotonic() + wait_seconds
    with lock.open("rb") as handle:
        while True:
            result = json.loads(record.read_text())
            if result["state"] in ("complete", "failed"):
                return result
            try:
                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                if time.monotonic() >= end:
                    return result
                time.sleep(0.25)
            else:
                # Re-read after the worker exits to catch its final atomic write.
                result = json.loads(record.read_text())
                if result["state"] not in ("complete", "failed"):
                    result.update(state="failed", error="Worker stopped unexpectedly. Check worker.log.")
                return result


@mcp.tool(annotations=READ)
def dettato_status(job_id: str, wait_seconds: Wait = 10) -> dict[str, Any]:
    """Check a transcription job. Returns stage or final MIDI and JSON paths, duration and track counts."""
    return read_job(job_id, wait_seconds)


@mcp.tool(annotations=WRITE)
def dettato_transcribe(filename: str, wait_seconds: Wait = 20) -> dict[str, Any]:
    """Transcribe one user-provided recording from Input to a new local MIDI and JSON file.
    Use a relative filename from dettato_list_inputs. Poll dettato_status for queued/running jobs.
    Inputs stay unchanged. Each call creates a separate export.
    """
    path = input_path(filename)
    check_output()
    if not PYTHON.is_file() or not FFMPEG.is_file():
        raise ValueError("Missing local Python or FFmpeg. Check dettato_list_inputs.")
    job_id = uuid.uuid4().hex
    folder = OUTPUT / job_id
    folder.mkdir(mode=0o700, parents=True)
    job = dict(job_id=job_id, state="queued", filename=str(path.relative_to(INPUT)))
    write_record(folder, job)
    with (folder / ".active").open("xb") as lock, (folder / "worker.log").open("xb") as log:
        fcntl.flock(lock, fcntl.LOCK_EX)
        # The inherited lock closes on worker exit, including crashes. No HTTP listener.
        proc = subprocess.Popen(
            [str(PYTHON), "-u", str(ROOT / "MCP/worker.py"), job_id],
            cwd=ROOT, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
            start_new_session=True, pass_fds=(lock.fileno(),))
    threading.Thread(target=proc.wait, daemon=True).start()
    return read_job(job_id, wait_seconds)


if __name__ == "__main__":
    mcp.run(transport="stdio")
