"""Blender background entry point. Always create fresh output."""
import sys, json, tempfile
from pathlib import Path
root = Path(__file__).resolve().parent
sys.path.insert(0, str(root))
import studio, bpy
studio.bpy = bpy
dest = Path(tempfile.mkdtemp(prefix='run-', dir=root))
print(dest, flush=True)
for look in ('paper','raw','clay'):
    job = studio.validate(json.loads((root/'evidence'/(look+'.json')).read_text()))
    out = dest/look
    out.mkdir()
    (out/'job.json').write_text(json.dumps(job, indent=2))
    studio.draw(job,out)
    print(out/'frame.png', flush=True)
