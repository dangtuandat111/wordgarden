# Current deployed instance

**Formal release:** Not established. No versioned release record or Git source tag exists in this folder.\
**Observed environment:** Local Docker Compose Wordgarden instance on `127.0.0.1:3080`.\
**Observed on:** 2026-12-01 (Asia/Hovd date).\
**Running web image ID:** `sha256:7a5e91616772f47453ac11cd6c3a0eab5b8785c71b19336468282c38408f8af0`.\
**Observed state:** Web container healthy and `/api/health` passed after deployment.\
**Source reference at build time:** Uncommitted working tree based on `19fd9403d1e9fef8b86f72dc1b1fec9e751ebe15`; no new source commit/tag.\
**Local build record:** [2026-12-01 capture normalization](2026-12-01-local-capture-normalization.md). No formal versioned release.

Capture preparation is deployed: Unicode cleanup, context-aware base-form proposals, separate selectable word/phrase cards, whole-phrase explanations, atomic saves, original-selection provenance and inflected-form practice. Free Dictionary API and local WordNet supply meanings; audio is excluded. Container/API and no-write deployed Chrome preview checks passed. Existing cards were not bulk rewritten. Reload the unpacked extension and reading pages for its updated review handoff/status. A tested filesystem rollback image is retained; see the local build record.

This is an observed local deployment, not a claim that `package.json` version `0.1.0` or extension version `0.2.0` was formally released. The [project overview](../overview.md) describes repository capabilities, which may differ from this running image. To establish a formal PROD baseline, identify the exact source/build, create and verify a [release record](README.md), deploy that artifact, then update this page after a post-deployment check. Never add unfinished features here.
