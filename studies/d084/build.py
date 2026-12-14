import pathlib, subprocess
subprocess.run(["node", "integration/build.cjs"], cwd=pathlib.Path(__file__).resolve().parent, check=True)
