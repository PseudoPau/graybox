import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

REPO = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("spark_sync", REPO / "scripts/sync-spark.py")
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)


class SparkSyncTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.release = self.root / "release"
        shutil.copytree(REPO / "content/spark/graybox", self.release)
        self.old = sync.ROOT, sync.CACHE, sync.PUBLIC
        self.addCleanup(self.restore)
        sync.ROOT = self.root / "standalone-graybox"
        sync.CACHE = sync.ROOT / "content/spark/graybox"
        sync.PUBLIC = sync.ROOT / "graybox-mvp/public/exhibition"
        references = sync.ROOT / "graybox-mvp/content/reader-references.json"
        references.parent.mkdir(parents=True)
        shutil.copyfile(REPO / "graybox-mvp/content/reader-references.json", references)

    def restore(self):
        sync.ROOT, sync.CACHE, sync.PUBLIC = self.old

    def public_bytes(self):
        return (sync.PUBLIC / "content.json").read_bytes()

    def alter_release(self, operation):
        file = self.release / "content.json"
        data = json.loads(file.read_bytes())
        operation(data)
        file.write_text(json.dumps(data, ensure_ascii=False))
        manifest_file = self.release / "manifest.json"
        manifest = json.loads(manifest_file.read_bytes())
        manifest["files"]["content.json"] = hashlib.sha256(file.read_bytes()).hexdigest()
        manifest_file.write_text(json.dumps(manifest))

    def test_explicit_import_then_offline_rebuild_without_spark(self):
        sync.build(self.release)
        before = self.public_bytes()
        shutil.rmtree(self.release)
        sync.build()
        sync.build(check=True)
        self.assertEqual(before, self.public_bytes())
        self.assertEqual(json.loads(before)["chapters"][3]["id"], "chapter-04")

    def test_corrupt_package_cannot_replace_current_reader(self):
        sync.build(self.release)
        before = self.public_bytes()
        (self.release / "content.json").write_text("broken")
        with self.assertRaisesRegex(ValueError, "Checksum"):
            sync.build(self.release)
        self.assertEqual(before, self.public_bytes())
        sync.build(check=True)

    def test_path_escape_is_rejected(self):
        file = self.release / "manifest.json"
        data = json.loads(file.read_bytes())
        data["files"]["../escape.md"] = "not-a-checksum"
        file.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError, "Unsafe"):
            sync.build(self.release)
        self.assertFalse(sync.CACHE.exists())

    def test_changed_chapter_identity_needs_explicit_mapping_review(self):
        self.alter_release(lambda data: data["chapters"][0].update(id="different"))
        with self.assertRaisesRegex(ValueError, "IDs/order"):
            sync.build(self.release)
        self.assertFalse(sync.PUBLIC.exists())

    def test_new_release_preserves_graybox_curation_and_pins_new_hash(self):
        sync.build(self.release)
        before = json.loads(self.public_bytes())
        lock = (sync.ROOT / "content/spark.lock.json").read_bytes()
        self.alter_release(lambda data: data["chapters"][3].update(bodyHtml="<p>New approved text</p>"))
        sync.build(self.release)
        after = json.loads(self.public_bytes())
        self.assertEqual(after["references"], before["references"])
        self.assertEqual(after["chapters"][3]["bodyHtml"], "<p>New approved text</p>")
        self.assertNotEqual(lock, (sync.ROOT / "content/spark.lock.json").read_bytes())


if __name__ == "__main__":
    unittest.main()
