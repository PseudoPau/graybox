# RC1 · build reproduction

**Date**: 2026-12-17. **Host**: MacBookPro15,3 (Intel Core i9-9880H, Intel UHD Graphics 630 + Radeon Pro Vega 20), macOS 15.8.3, Node v24.15.0, npm 12.0.1. **Chrome**: 159.0.8154.59.

## Baseline and ancestry

D090 product code is `644ce408d929ad5e2b758e939959f206e27c5f93`; its frozen branch head is `2f170948414914ed821d2c5a29e465778d8a85ee`. `release/living-archive-rc1` was created at `2f170948…`. GitHub compare results show the frozen D090 already contains the D086, D088 and D089 history (65f11de → 70 ahead; 2690e6 → 4 ahead; 057fab → 3 ahead; 655c21c → 2 ahead; 644ce40 → 1 ahead), so no inherited development was merged again.

## Clean environment

A full source copy was made without `node_modules`, generated `LivingArchive.html`/`LivingArchive.standalone.html` or generated `plan-data.js`; it included the complete D085 library, D083 and D084 inputs. Then:

```sh
cd studies/d085
npm ci --no-audit --no-fund
node integration/build.cjs          # D090-equivalent source check
node integration/build.cjs          # RC1 source after the attribution-link fix
node integration/build-rc1.cjs      # both variants, public entry runtime, credits, manifest
```

`npm ci` installed only the locked packages `three@0.187.0` and `esbuild@0.28.2`. No global `NODE_PATH` was used.

## Results

| build | result |
|---|---|
| D090 frozen source (original attribution renderer) | `LivingArchive.html` SHA-256 `2acfd4f2d215581db551000f55618370b11de84ceb630581da23f1df46be08f0`; `plan-data.js` `1d653821c8b653baac772d55e9f9c63eb260baf7ade286436681882d7aa9b1fc` |
| RC1 source (adds license links in the source panel) | `LivingArchive.html` SHA-256 `ec7484b72fdf245d7ba422e196c3ea4edd5ddc0abb6ba7b644aba92cc2c9d457`, 12,345,989 B; same plan-data |
| RC1 standalone | SHA-256 `e7f5010ea6effd37de9440619dd9388f4dbf8cb6f3dd7788902e7ca5d8672f01`, 17,173,891 B |
| RC1 public build | `build-rc1.cjs` copied exactly the two-file/standalone hashes above and generated 68-work credits |

`npm test` passed in both the working tree and the clean source copy: `contracts/check.cjs` → **68 works / 71 parts**; the six labelled smoke checks and `d086-check` passed. The public build's only runtime data request is `plan-data.js` for the two-file version; standalone has no plan-data request.

The D090 code path was rebuilt with the original attribution block restored in the clean copy and matched the D090 frozen hash. The RC1 code path differs from D090 by the license-link fix in `integration/banks.js` and the regenerated HTML; after acceptance, the naming baseline also changed the document title only (see below). Build/manifest files are documented here.

## Post-acceptance naming title change (2026-12-17)

The final naming baseline changes the generated document `<title>` only: from `GRAY BOOKS　／　潮汐档案` to `Gray Books: Living Archive`. Re-running `npm run build:rc1` produced:

| Build | Two-file | Standalone | plan-data |
| --- | --- | --- | --- |
| RC1 acceptance build | `ec7484b72fdf245d7ba422e196c3ea4edd5ddc0abb6ba7b644aba92cc2c9d457` (12,345,989 B) | `e7f5010ea6effd37de9440619dd9388f4dbf8cb6f3dd7788902e7ca5d8672f01` (17,173,891 B) | `1d653821c8b653baac772d55e9f9c63eb260baf7ade286436681882d7aa9b1fc` |
| Current naming build | `db66406c11db96bd1e8edaa5589a17b4bd89472a1638d91714101a29aec34af8` (12,345,984 B) | `1663d2bac3401f80542545c57b0c99409efc3cde960c3ddaddf470e8e7e2f52a` (17,173,886 B) | unchanged |

The D090 source reproduction hash `2acfd4f2…` is unchanged. This was a build re-run after a title-only source edit; it was not a fresh dependency reinstall.
