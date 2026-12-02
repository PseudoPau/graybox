#!/usr/bin/env python3
"""Build the disposable Godot comparison with explicit portable tools, never install/deploy."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / 'experiments/godot-material-lab'

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--godot', required=True, type=Path)
    parser.add_argument('--template', type=Path)
    parser.add_argument('--output', type=Path, default=ROOT / 'graybox-mvp/public/genesis-engine')
    parser.add_argument('--audit-output', type=Path, default=ROOT / 'graybox-mvp/output/g1/godot-state.json')
    args = parser.parse_args()
    shutil.copyfile(ROOT / 'graybox-mvp/public/genesis-lab/fixture.json', PROJECT / 'fixture.json')
    args.audit_output.parent.mkdir(parents=True, exist_ok=True)
    command = [str(args.godot), '--headless', '--path', str(PROJECT)]
    subprocess.run(command + ['--', '--audit', '--audit-output=' + str(args.audit_output.resolve())], check=True)
    if not args.template:
        return
    args.output.mkdir(parents=True, exist_ok=True)
    # Custom template path avoids modifying the user's installed Godot templates.
    (PROJECT / 'export_presets.cfg').write_text('[preset.0]\nname="Web"\nplatform="Web"\nrunnable=true\nexport_filter="all_resources"\ninclude_filter=""\nexclude_filter=""\nexport_path=""\n\n[preset.0.options]\ncustom_template/release=' + json.dumps(str(args.template.resolve())) + '\nvariant/extensions_support=false\nvariant/thread_support=false\nhtml/canvas_resize_policy=2\n')
    subprocess.run(command + ['--editor', '--import'], check=True)
    subprocess.run(command + ['--export-release', 'Web', str(args.output.resolve() / 'index.html')], check=True)
    shutil.copyfile(PROJECT / 'bridge.js', args.output / 'bridge.js')
    html = args.output / 'index.html'
    html.write_text(html.read_text().replace('</body>', '<script src="bridge.js"></script></body>'))
    print('LOCAL_BUILD ' + str(html))

if __name__ == '__main__':
    main()
