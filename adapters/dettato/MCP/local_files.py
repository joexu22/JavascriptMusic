"""Shared paths and job records for the MCP server and the separate ML process."""
import json, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "Launcher/app"
INPUT = ROOT / "Input"
OUTPUT = ROOT / "Exports/MCP"
PYTHON = APP / "env/bin/python"
FFMPEG = Path(shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg")
FORMATS = {
    ".wav": "wav", ".mp3": "mp3", ".flac": "flac", ".ogg": "ogg", ".opus": "ogg",
    ".aif": "aiff", ".aiff": "aiff", ".m4a": "mov", ".mp4": "mov", ".mov": "mov",
    ".webm": "matroska", ".mkv": "matroska",
}


def input_path(filename: str) -> Path:
    path = INPUT / filename
    if INPUT.is_symlink() or not path.is_relative_to(INPUT):
        raise ValueError("Use a file inside the Dettato Input folder.")
    rel = path.relative_to(INPUT)
    if any(part.startswith(".") for part in rel.parts) or path.resolve() != path:
        raise ValueError("Hidden paths, traversal and symbolic links are not accepted.")
    if path.suffix.lower() not in FORMATS:
        raise ValueError("Unsupported media type. See dettato_list_inputs for formats.")
    if not path.is_file():
        raise ValueError("File missing. Use a filename returned by dettato_list_inputs.")
    return path


def write_record(folder: Path, record: dict):
    temp = folder / ".pending"
    temp.write_text(json.dumps(record, indent=2, allow_nan=False) + "\n")
    temp.replace(folder / "status.json")
