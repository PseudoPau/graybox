# Verification failure, not journey stills

These are **stale headless-browser compositor screenshots**, not actual frames at the requested video times. `seeked`/currentTime changed but screenshot pixels stayed at the initial frame. The old metadata/console/preservation checks were correct; its frame-decode PASS implication was too broad. Native ffmpeg decoding of the source movie confirmed actual moving content. Final root-level `movie-*.png` are native decoded frames; these failed outputs remain for audit only.
