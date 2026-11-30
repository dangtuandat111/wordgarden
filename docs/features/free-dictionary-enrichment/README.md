# Free dictionary enrichment

**ID:** `free-dictionary-enrichment`\
**Status:** `released`\
**Owner/request:** User, 2026-11-30

## Goal

Automatically fill missing English dictionary information using a free source, keeping every returned meaning and pronunciation rather than choosing a single sense.

## Scope and exclusions

Use [Free Dictionary API](https://dictionaryapi.dev/) without an API key. Enrich new web and extension saves and missing definitions on edit. Provide explicit retry for saved entries and sequential backfill for missing definitions. Preserve manual text and existing pronunciation. Store all returned sense groups, phonetic variants, source URLs and license attribution in entry content. Display them in details, review and print; retain them in JSON and include them in CSV. Cambridge and unrelated hidden features stay gated. No automatic translation, AI sense selection or database migration. The user reported the old running UI on 2026-11-30, adding an update of the local Docker app and enrichment of the existing Restock entry to the scope.

## Settled decisions

The user prioritizes free access and requests all meanings and IPA pronunciation. The later clarification explicitly excludes audio. Provider recording links are ignored; no player or recording fetch is added. “All” means every meaning returned by the provider, including different parts of speech and homographs; provider coverage is not exhaustive. A short first definition is retained for existing card/practice compatibility while the complete dictionary result is stored separately. Fetch failures never prevent saving. Limits reject an oversized result as a whole instead of silently truncating senses. Existing content is preserved; changing the term clears stale dictionary enrichment. Dictionary queries use Unicode NFKC compatibility normalization so styled social-media text such as 𝐑𝐞𝐬𝐭𝐨𝐜𝐤 is looked up as restock; display text and existing database identity stay unchanged.

## Acceptance criteria

- [x] Word-only web and extension saves attempt free enrichment; errors remain non-blocking.
- [x] All returned senses and pronunciation variants survive validation and JSON round trips.
- [x] Details, review and print display all senses, source/license attribution and pronunciation; all available IPA variants are shown without audio controls.
- [x] Manual definitions, notes, translations, context and existing pronunciation are preserved.
- [x] Saved missing entries can be retried individually or backfilled sequentially with visible outcomes.
- [x] Network errors, 404/429, timeout, malformed/oversized data and concurrent edits are handled safely.
- [x] Required final checks and verification evidence are recorded.

## Implementation record

Added the free-provider parser/fetch/cache service, complete dictionary JSON validation, automatic web/extension save enrichment, versioned explicit enrichment, sequential library backfill, reusable full dictionary/pronunciation views,  complete search and JSON/CSV exports. Changing a term removes stale generated data. Docker build context excludes local agent tooling and environment variants.

## Verification

| Check | Result | Evidence/date |
| --- | --- | --- |
| TypeScript | Passed | `npm run typecheck`, 2026-11-30 |
| Unit tests | Passed, 26/26 | `npm test`; Windows junction test requires permission-adjusted execution |
| Production build | Passed | `npm run build`; Turbopack requires Windows junction permissions |
| Available ESLint review | Passed | Source, extension, tests, scripts, Next config; zero warnings/errors |
| Live provider / isolated API smoke | Passed | `scripts/dictionary-smoke.mjs`; live bank returned 39 senses; preservation, duplicate/stale/owner/origin checks, concurrent edit, term rename, extension capture, CSV and JSON round trip |
| Desktop/mobile browser | Passed, including final IPA-only check | Chrome 1440px and 390px; all 36 synthetic senses, phonetic variants, no audio controls, attribution, failure/retry, edit preservation, full search, review and print; no horizontal overflow/errors |
| Sonar | Not available | No configured scanner or connected Sonar tool |
| Installed extension / physical print | Not rerun | Extension server API and mocked browser print were checked; extension code unchanged |

## Release

**Local build record:** [2026-11-30 local dictionary build](../../releases/2026-11-30-local-dictionary.md), not a formal Git-tagged release.\
**Deployed:** Yes, local Docker Compose on port 3080; image `sha256:a8107c1f4bbbce461ccfea260477e92b12e1e183926bb0d7257ebf58e1095874`. Health passed; existing styled Restock gained one provider definition without changing context or notes. Provider IPA is absent for Restock.
