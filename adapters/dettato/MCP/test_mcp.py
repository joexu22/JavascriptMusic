"""Exercise the real stdio protocol, offline engine and MIDI writer on silence."""
import asyncio
import json
import shutil
import subprocess
import sys
import tempfile
import wave
from contextlib import asynccontextmanager
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from local_files import INPUT, OUTPUT, ROOT, PYTHON, FFMPEG

@asynccontextmanager
async def connected():
    server = StdioServerParameters(command=sys.executable, args=[str(ROOT / "MCP/dettato_mcp.py")])
    async with stdio_client(server) as streams, ClientSession(*streams) as client:
        await client.initialize()
        yield client

async def call(client, tool, **kw):
    result = await client.call_tool("dettato_" + tool, kw)
    assert not result.isError, result.content
    return result.structuredContent

async def main():
    with tempfile.TemporaryDirectory(dir=INPUT, prefix="MCP test ") as tmp:
        wav = Path(tmp) / "Silent clip.wav"
        with wave.open(str(wav), "wb") as output:
            output.setparams((1, 2, 44100, 0, "NONE", "NONE"))
            output.writeframes(bytes(44100 * 2 * 2))
        video = wav.with_suffix(".mp4")
        subprocess.run([str(FFMPEG), "-nostdin", "-v", "error", "-i", str(wav),
                        "-c:a", "aac", str(video)], check=True)
        invalid = Path(tmp) / "broken.wav"
        invalid.write_bytes(b"not a recording")
        link = Path(tmp) / "link.wav"
        link.symlink_to(wav)
        ids = []
        async with connected() as c:
            names = {tool.name for tool in (await c.list_tools()).tools}
            assert names == {"dettato_list_inputs", "dettato_transcribe", "dettato_status"}
            listing = await call(c, "list_inputs")
            assert str(wav.relative_to(INPUT)) in listing["files"] and not listing["missing_files"]
            assert str(link.relative_to(INPUT)) not in listing["files"]
            for filename in ["../not-allowed.wav", "/etc/hosts", str(link), "a.txt", "https://example.org/test.wav"]:
                assert (await c.call_tool("dettato_transcribe", {"filename":filename})).isError
            assert (await c.call_tool("dettato_status", {"job_id":"../"})).isError
            print("Discovery and input checks passed")
            for file in (wav, video, invalid):
                record = await call(c, "transcribe", filename=str(file.relative_to(INPUT)), wait_seconds=0)
                print(record)
                ids.append(record["job_id"])
        # Reconnect to exercise status persistence and job lifetime.
        async with connected() as c:
            for i, job in enumerate(ids):
                for _ in range(15):
                    data = await call(c, "status", job_id=job, wait_seconds=10)
                    print(data)
                    if data["state"] in ("complete", "failed"):
                        break
                folder = OUTPUT / job
                if i == 2:
                    assert data["state"] == "failed" and "decode" in data["error"]
                else:
                    assert data["state"] == "complete" and data["note_count"] == 0
                    assert json.loads(Path(data["summary_path"]).read_text())["tracks"] == []
                    subprocess.run([str(PYTHON), "-c", "import sys,mido; mido.MidiFile(sys.argv[1])", data["midi_path"]], check=True)
                assert folder.parent == OUTPUT and len(job) == 32
                shutil.rmtree(folder)
        print("All Dettato MCP checks passed")

if __name__ == "__main__":
    asyncio.run(main())
