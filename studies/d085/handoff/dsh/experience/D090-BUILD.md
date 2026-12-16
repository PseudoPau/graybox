# D090 · clean-build reproduction

**Verified**: 2026-12-16 on macOS 15.8.3 (x86_64), Node v24.15.0, npm 12.0.1.
**Product code**: `dsh/d090-experience-refinement` at `644ce408d929ad5e2b758e939959f206e27c5f93`; the later freeze commits are documentation/evidence only and do not change the build inputs.

## Requirements

- Node packages, exact: `three@0.187.0`, `esbuild@0.28.2`.
- System tool used by `integration/works.cjs`: `sips` on macOS, or ImageMagick `convert` on other platforms.
- Evidence scripts only (not required to build): Playwright 1.58.2 + Chrome, with `CHROME` set to the Chrome executable.
- `studies/d085` has no package.json; install the two packages at their exact versions. No other Node package is needed for the build.

## Commands

```bash
# one-time, fresh dependency dir
npm install --prefix /tmp/graybox-d090-deps --no-audit --no-fund \
  --no-package-lock --save-exact three@0.187.0 esbuild@0.28.2

cd studies/d085
NODE_PATH=/tmp/graybox-d090-deps/node_modules node integration/build.cjs

# full-tree regressions
node contracts/check.cjs
node smoke.cjs
NODE_PATH=/tmp/graybox-d090-deps/node_modules node d086-check.cjs
```

## Verified result

- A clean checkout of the remote branch at `644ce40` (build inputs only) was built with the fresh pinned dependencies above. Build exited 0 and reproduced the committed outputs byte-for-byte:
  - `LivingArchive.html`: 12,345,837 bytes, SHA-256 `2acfd4f2d215581db551000f55618370b11de84ceb630581da23f1df46be08f0`
  - `plan-data.js`: 4,827,956 bytes, SHA-256 `1d653821c8b653baac772d55e9f9c63eb260baf7ade286436681882d7aa9b1fc`
  - `git hash-object` blob IDs: HTML `5ca90499e60555035b7e2d15c3a63638256ec200`, `banks.js` `6ea4be28b13c78b2f2fe3b128f2d7b14da186b81`, `archive.template` `823048ebab287f8c07c3971a73c74502a53eba75`.
- All 313 build-input files under `studies/d083`, `studies/d084`, `studies/d085/integration`, `studies/d085/contracts`, the 17 selected `studies/d085/library` works, and the top-level template/plan/test files match the remote D090 tree by Git blob hash: 0 missing, 0 mismatched.
- Of the 238 non-handoff files in `studies/d085`, 230 are present in the remote tree and all 230 match. The 8 local-only files are optional capture/verify script copies and are not read by the build; the D090 evidence copies for this delivery are under `evidence/d090/scripts`.
- Clean-checkout smoke (6 labelled passes) and `d086-check` passed. On the complete worktree, `contracts/check.cjs` reports `68 works 71 parts`; the clean checkout was intentionally limited to build inputs, so its contract count is lower because the non-selected library entries were not checked out.
- The earlier `/tmp/d088-deps` path is not required; the fresh install above is sufficient.

## Scope note

This confirms build reproducibility on the tested macOS/Node environment. Cross-platform build and browser validation are not claimed; the `sips`/`convert` branch is the only platform switch in the build path.
