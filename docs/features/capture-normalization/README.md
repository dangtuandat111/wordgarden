# Normalize and split vocabulary before saving

**ID:** `capture-normalization`\
**Status:** `released`\
**Owner/request:** User, 2026-11-30

## Goal

Clean copied formatting, suggest base dictionary forms using sentence context, and save separate vocabulary cards for individual words while preserving lexical phrases with their complete meaning.

## Scope and exclusions

New web/editor and extension captures receive a reviewable preparation step. Normalize Unicode compatibility forms, typography, whitespace and surrounding punctuation. Analyze inflected words locally, using the original sentence when available. Prefer evidence-backed multiword dictionary entries over splitting; preserve phrasal verbs, compounds and idioms recognized by the lexicon. Split remaining text into separate draft cards, each with its own dictionary explanation and retained original context/source. Do not invent contextual translations or silently rewrite ambiguous forms. Existing cards and imports are not bulk rewritten. Keep all senses and IPA, without audio. Update the local Docker app after verification. A later user request on 2026-12-01 authorizes topic-branch publication through a user-reviewed PR; it does not authorize merging main.

## Settled decisions

The user chose one card per word/phrase. Preparation is an editable preview; checking/saving the prepared items is part of the product flow. Use free local NLP and lexical evidence, with Free Dictionary API enrichment. A local WordNet fallback supplies meanings for recognized compounds when the web provider lacks them. Unknown/ambiguous selections remain reviewable rather than being treated as certain dictionary lemmas. Retain the original selection in content, and original sentence/source on every resulting card. Limit selections to 200 characters and 30 tokens; report longer input instead of silently truncating it. No paid or generative API. NLP and lexical coverage are approximate, particularly unknown modern compounds and separated phrasal verbs; users can override grouping/forms. No automatic contextual translation is claimed.

## Acceptance criteria

- [x] Styled text such as `𝐒𝐭𝐨𝐜𝐤` is stored as plain dictionary text.
- [x] Regular/irregular inflections are suggested in base form with context and an explanation of changes.
- [x] Separate words become separate selectable cards with their own definitions; duplicate tokens are coalesced.
- [x] Recognized compounds, idioms and phrasal verbs remain complete and show the phrase meaning.
- [x] Ambiguous/unrecognized words and service failures are visible; users can edit the proposed segmentation.
- [x] Web and extension capture use preparation, preserving the source and original sentence; edits/imports do not unexpectedly split entries.
- [x] All senses, IPA, notes and provenance survive save/export/import; duplicate/conflict handling is understandable.
- [x] Required automated and isolated browser/API checks pass before local deployment.

## Implementation record

Added Compromise 14.21.0, WordPOS 2.1.0 and its WordNet 3.1 data. The server prepares context-aware base-form candidates, uses longest lexical phrase matches (up to eight tokens), checks newer whole selections against Free Dictionary API, and exposes editable grouping overrides. Added an atomic batch save with duplicate compatibility for older styled terms, capture provenance in JSON/CSV, observed-form practice masking, extension review handoff and accurate pending status. The standalone image traces local dictionary data and its license. Fixed a date hydration mismatch exposed by UTC/server versus browser dates at midnight, and prevent stale save notifications during a new preview.

## Verification

| Check | Result | Evidence/date |
| --- | --- | --- |
| TypeScript | Passed | `npm run typecheck` |
| Unit tests | Passed, 38/38 | Full suite including real local WordNet lexical evidence, morphology/context, splitting/override and extension worker fixtures |
| Production build | Passed | Host `npm run build` and Linux Docker build; standalone WordNet exercised through API |
| ESLint | Passed, zero warnings/errors | Full source/extension/tests/scripts/config |
| Isolated capture API | Passed on final image | No-write preview, roots/context/phrases, batch/duplicates/limits/origin/ownership, extension handoff, practice, provenance round trip |
| Desktop/mobile UI | Passed with zero browser errors | 1440px and 390px; initial run exposed a real pre-existing date hydration mismatch, fixed and final no-error run passed. Selectors were adjusted for note labels and fresh-tab extension behavior. |
| Extension content script | Passed in Chrome fixture | Actual `content.js` injection: pending review keeps context and never claims successful save |
| Installed Chrome/Edge extension | Not run | Reload of unpacked extension and reading pages remains a user step |
| Sonar | Not available | No configured scanner or connected tool |
| Physical printing | Not run | Existing print path and exported data are retained; no installed printer acceptance |

## Release

**Local build:** [2026-12-01 local capture normalization](../../releases/2026-12-01-local-capture-normalization.md), not a formal source-tagged release.\
**Deployed:** Yes, local Compose on port 3080, image `sha256:7a5e91616772f47453ac11cd6c3a0eab5b8785c71b19336468282c38408f8af0`. Container/API health and no-write production browser preview passed. Existing cards were not bulk rewritten.
