# Local build 2026-11-30 — free dictionary

**Status:** Deployed local build; not a formal numbered release\
**Local deployment date:** 2026-11-30 (Asia/Hovd)\
**Source reference at build time:** Uncommitted working tree based on `19fd9403d1e9fef8b86f72dc1b1fec9e751ebe15`; no source tag or new commit created\
**Build artifact:** `wordgarden-web`, image `sha256:a8107c1f4bbbce461ccfea260477e92b12e1e183926bb0d7257ebf58e1095874`

## Included changes

| Change | Feature record | Verification |
| --- | --- | --- |
| Automatically enrich missing meanings, retain all returned senses and IPA, Unicode compatibility lookup, backfill existing words, preserve manual content, complete dictionary exports | [Free dictionary enrichment](../features/free-dictionary-enrichment/README.md) | Unit, live isolated API and desktop/mobile checks |
| Keep local agent tools and environment variants out of the Docker build context | Small packaging fix | Docker image build passed; context about 309 KB |

## Checks

| Check | Result | Evidence/date |
| --- | --- | --- |
| TypeScript | Passed | `npm run typecheck`, 2026-11-30 |
| Unit tests | Passed, 26/26 | `npm test`; permission-adjusted Windows junction test |
| Production build | Passed | Host `npm run build` and `docker compose build web` |
| Available lint review | Passed | Zero warnings/errors across source, extension, tests, scripts and Next config |
| Live isolated smoke | Passed | `scripts/dictionary-smoke.mjs`; bank: 39 senses; preservation, concurrent writes, term changes, ownership/origin, extension API, JSON/CSV |
| Desktop/mobile browser | Passed | Chrome 1440px and 390px; all synthetic senses, IPA-only display, search, edit, review and print; screenshots inspected |
| Sonar | Not available | No scanner configuration or connected tool |

## Known limitations and recovery

The provider's word/phrase coverage is incomplete. Meanings are not selected for the original sentence and Vietnamese translations are not generated. Audio is excluded at the user’s request; all IPA text returned by the provider is retained. Installed-extension interaction and physical printing were not repeated; the capture API and browser print view were checked.

The previous running image is retained as `wordgarden-web:before-free-dictionary-20261130`, image `sha256:c31c1fefb6820a9d78ee30a26da7cc6108b92e69492c88069916068c62803fb7`. To roll back, retag that image as `wordgarden-web:latest`, then run `docker compose up -d --no-deps --no-build web`. No database schema migration is introduced. Dictionary additions live in the existing JSON field; do not reset or replace the database volume. This local artifact record does not establish a formal Git-tagged release.

## Deployment verification

**Environment:** Local Docker Compose at `127.0.0.1:3080`\
**Health and critical flow:** Web container healthy; `/api/health` passed; existing styled Restock enriched successfully with one returned sense, unchanged display text, notes and sentence. Provider has no IPA for this word.\
**PROD record:** Updated after health and critical-flow checks.
