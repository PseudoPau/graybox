"""Import a checked Spark release; build Graybox offline from its pinned copy."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "content/spark/graybox"
PUBLIC = ROOT / "graybox-mvp/public/exhibition"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_release(source):
    source = Path(source).resolve()
    raw = (source / "manifest.json").read_bytes()
    manifest = json.loads(raw)
    if manifest.get("schema") != "spark-export-v1" or manifest.get("collection") != "graybox":
        raise ValueError("Expected a spark-export-v1 Graybox collection")
    files = manifest.get("files")
    required = {"content.json", "GRAYBOX.md", "assets/event-coordinate-map.png"}
    if not isinstance(files, dict) or not required.issubset(files):
        raise ValueError("Incomplete Spark release")
    result = {}
    for name, checksum in files.items():
        relative = PurePosixPath(name)
        if relative.is_absolute() or ".." in relative.parts or "\\" in name or ":" in name:
            raise ValueError("Unsafe release path")
        if name not in required and not (name.startswith("writings/") and name.endswith(".md")):
            raise ValueError("Unsupported release file: " + name)
        target = (source / name).resolve()
        target.relative_to(source)
        data = target.read_bytes()
        if digest(data) != checksum:
            raise ValueError("Checksum mismatch: " + name)
        result[name] = data
    content = json.loads(result["content.json"])
    if content.get("schema") != "spark-reader-v1" or content.get("collection") != "graybox":
        raise ValueError("Invalid Spark reader contract")
    chapters = content.get("chapters", [])
    if [c.get("id") for c in chapters] != [f"chapter-{n:02d}" for n in range(1, 9)]:
        raise ValueError("Chapter IDs/order changed; review the exhibition mapping first")
    for chapter in chapters:
        if not all(isinstance(chapter.get(k), str) for k in ["title", "question", "bodyHtml", "excerpt", "group"]):
            raise ValueError("Invalid chapter fields")
    result["manifest.json"] = raw
    return result, content, manifest


def replace_directory(target, payload):
    target.parent.mkdir(parents=True, exist_ok=True)
    stage = Path(tempfile.mkdtemp(prefix=".spark-", dir=target.parent))
    backup = stage.with_name(stage.name + "-previous")
    try:
        for name, data in payload.items():
            file = stage / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(data)
        if target.exists():
            target.rename(backup)
        try:
            stage.rename(target)
        except BaseException:
            if backup.exists():
                backup.rename(target)
            raise
    finally:
        if stage.exists():
            shutil.rmtree(stage)
        if backup.exists():
            shutil.rmtree(backup)


def build(source=None, check=False):
    payload, content, manifest = read_release(source or CACHE)
    references = json.loads((ROOT / "graybox-mvp/content/reader-references.json").read_text())
    # The prose belongs to Spark. Exhibition reference groups remain Graybox curation.
    exhibition = {"version": "0.6", "chapters": content["chapters"], "references": references}
    outputs = {
        PUBLIC / "content.json": (json.dumps(exhibition, ensure_ascii=False, indent=2) + "\n").encode(),
        PUBLIC / "assets/event-coordinate-map.png": payload["assets/event-coordinate-map.png"],
        ROOT / "assets/event-coordinate-map.png": payload["assets/event-coordinate-map.png"],
        ROOT / "GRAYBOX.md": payload["GRAYBOX.md"],
        ROOT / "content/spark.lock.json": (json.dumps({
            "schema": "graybox-spark-lock-v1", "repository": "https://github.com/PseudoPau/Spark",
            "collection": "graybox", "manifestSha256": digest(payload["manifest.json"]),
            "sourceDigest": manifest["sourceDigest"],
        }, ensure_ascii=False, indent=2) + "\n").encode(),
    }
    if check:
        if any(not p.is_file() or p.read_bytes() != data for p, data in outputs.items()):
            raise ValueError("Graybox reader snapshot is stale; run python3 scripts/sync-spark.py")
        print("Graybox reader and lock match the pinned Spark release.")
        return
    # Validate every file and mapping before touching the pinned copy or public output.
    if source and Path(source).resolve() != CACHE.resolve():
        replace_directory(CACHE, payload)
    for file, data in outputs.items():
        file.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=file.parent, delete=False) as f:
            temp = Path(f.name)
            f.write(data)
        temp.replace(file)
    print(f"Synced 8 Spark chapters; source digest {manifest['sourceDigest'][:12]}. No network/model calls.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="Explicit Spark export directory, e.g. ../spark/exports/graybox")
    parser.add_argument("--check", action="store_true", help="Verify only; do not write")
    args = parser.parse_args()
    build(args.source, args.check)
