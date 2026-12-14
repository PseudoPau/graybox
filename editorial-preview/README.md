# Graybox editorial preview 01

## Preview

From an isolated checkout of branch `codex/editorial-home-v1`:

```sh
python3 -m http.server 4380 --directory editorial-preview
```

Open http://127.0.0.1:4380/ and follow Continuous World to its work page. No build, npm or world engine required. Internet access is required for the source images hosted on GitHub. The existing public Pages deployment is unchanged.

## Editorial decisions (author-confirmed)

- Homepage is a works-first exhibition. Individual work pages carry the research questions, creative process and reflection.
- Swiss modernist composition, based on Atlas typography, grid and clear hierarchy; a gallery plus graphic approach for homepage and a gallery plus publication approach for work pages.
- Separate public editorial pages from playable worlds and the production repository.

## Implementation scope

- index.html: seven exhibition positions, three named candidates recovered from source, four explicitly reserved.
- continuous-world.html: experience, four existing flight storyboard sheets, reference synthesis, D080/D081 runtime comparison with a range input, reflection and source links.
- style.css: common responsive layout; no framework, no animation dependency, reduced-motion support.

The seven-item final list was not recovered from the prior Work discussion. Titles/order for Continuous World, Morphogenesis and Gray Books are provisional as homepage placements. The latter two use labeled typographic covers, not screenshots. No play URLs are invented; the existing public exhibition is labeled as early, other links lead to source/local setup. Raw image links point at the working branch; pin to approved commit IDs and copy assets into the publication directory before release.

Verified by source lookup: D081 before-6/after-6 PNGs and the four flight JPG sheets exist in the source branch. The source files are saved remotely; browser rendering, accessibility, mobile layout and actual external image fetching have not yet been tested in this environment. No main merge, Pages change, engine changes or release. The next task is author review of composition plus recovery of the seven-item list and actual covers.
