"""Compatibility entry point: rebuild the local Spark snapshot, without network access."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).resolve().parents[2]/"scripts"/"sync-spark.py"), run_name="__main__")
