"""Install the four Dettato model snapshots and check file integrity."""
from pathlib import Path
import hashlib, json, subprocess
from concurrent.futures import ThreadPoolExecutor

setup = Path(__file__).resolve().parent
lock = setup / "models.json"
root = setup.parent / "Launcher/app/models"
files = ("config.json", "model.safetensors")
curl = ["curl", "--proto", "=https", "-fsSL", "--retry", "3", "--max-time", "240"]
def metadata(name):
    repo = "kobimusic/" + name
    obj = json.loads(subprocess.check_output(curl + ["https://huggingface.co/api/models/" + repo + "?blobs=true"]))
    selected = {f["rfilename"]:f for f in obj["siblings"] if f["rfilename"] in files}
    return dict(repo=repo, revision=obj["sha"], files={f:selected[f] for f in files})

def verify(path, info):
    if not path.is_file() or path.stat().st_size != info["size"]:
        return False
    if "lfs" in info:
        with path.open("rb") as stream:
            return hashlib.file_digest(stream, "sha256").hexdigest() == info["lfs"]["sha256"]
    data = path.read_bytes()
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest() == info["blobId"]

def download(model):
    folder = root / model["repo"].split("/")[1]
    folder.mkdir(exist_ok=True, parents=True)
    for name in files:
        info = model["files"][name]
        target = folder / name
        if not verify(target, info):
            url = f"https://huggingface.co/{model['repo']}/resolve/{model['revision']}/{name}"
            tmp = target.with_suffix(".part")
            subprocess.run(curl + ["-o", str(tmp), url], check=True)
            if not verify(tmp, info):
                raise ValueError(f"Failed integrity check for {target}")
            tmp.replace(target)
    print("Verified", model["repo"], flush=True)

with ThreadPoolExecutor(max_workers=4) as pool:
    if not lock.exists():
        models = list(pool.map(metadata, ["dettato", "dettato-evidence", "dettato-grouper", "dettato-drums"]))
        lock.write_text(json.dumps(models, indent=2) + "\n")
    list(pool.map(download, json.loads(lock.read_text())))
