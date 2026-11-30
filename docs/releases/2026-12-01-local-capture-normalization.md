# Local build 2026-12-01 — capture normalization

**Status:** Deployed local build; not a formal numbered release\
**Local deployment date:** 2026-12-01 (Asia/Hovd)\
**Source reference at build time:** Uncommitted working tree based on `19fd9403d1e9fef8b86f72dc1b1fec9e751ebe15`; no new source commit/tag\
**Build artifact:** `sha256:7a5e91616772f47453ac11cd6c3a0eab5b8785c71b19336468282c38408f8af0`

## Included changes

| Change | Feature record | Evidence |
| --- | --- | --- |
| Clean copied Unicode/typography; propose context-aware roots; preserve lexical phrases; review and save separate selected cards with provenance | [Capture normalization](../features/capture-normalization/README.md) | Unit, real dictionary, isolated API and desktop/mobile checks |
| Free local WordNet meaning fallback and runtime dictionary/license packaging | Same feature | Exact Linux image API tests and source/license attribution |
| Correct extension pending-review feedback and prevent truncation of oversized selections | Same feature | Worker unit tests, actual content-script Chrome fixture, browser hash handoff |
| Mask observed inflections in practice; avoid date hydration mismatch and stale capture notifications | Small supporting fixes | API practice grading and zero-error final browser run |

## Checks

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| Unit tests | Passed, 38/38 |
| Host / Docker production build | Passed |
| Available ESLint review | Passed, zero warnings/errors |
| Isolated smoke tests | Passed: capture preparation, dictionary, basic API, extension capture |
| Desktop/mobile Chrome | Passed at 1440px and 390px; no browser errors/overflow/audio |
| Actual extension script fixture | Passed; pending review does not claim saved |
| Installed extension / physical print | Not run; unpacked-extension and reading-page reload remain user steps |
| Sonar | Not configured/available |

## Known limitations and recovery

NLP tags, lexical coverage and online availability are approximate. The preview supports manual forms, whole-phrase and word-by-word overrides. Meanings are source definitions; no contextual translation is generated. WordNet has no IPA. New preparation supports at most 200 characters/30 tokens, and the batch API retains the 2 MB body limit. Existing cards/imports are not bulk rewritten.

The prior deployed image is `sha256:a8107c1f4bbbce461ccfea260477e92b12e1e183926bb0d7257ebf58e1095874`; its original image manifest had been removed from the local image store. A filesystem-only export of the healthy running web container was imported as `wordgarden-web:before-capture-normalization-20261201`, rollback image `sha256:4d90d715f1ceb04a417fb4ad7c410b59c71262c89471a6d0f07e455f98671d52`. Runtime environment credentials were not copied into that image. Roll back by tagging that retained image as `wordgarden-web:latest`, then `docker compose up -d --no-deps --no-build web`. No schema migration or database reset is introduced. Keep the database volume. This local artifact record does not establish a formal source-tagged release.

## Deployment verification

**Environment:** Local Docker Compose on `127.0.0.1:3080`\
**Health and critical flow:** Container/API healthy. No-write deployed API previews confirmed styled stock cleanup, restocked → restock, blue/car separation and took off → take off. Chrome verified two-card preview and cancellation with no write requests, audio or browser errors. Rollback snapshot also passed an isolated health check.\
**PROD record:** Updated after health and critical-flow checks.
