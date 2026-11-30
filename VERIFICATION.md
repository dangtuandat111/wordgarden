# Verification record

## Daily practice and related vocabulary — 20 November 2026

- Implemented [daily practice](docs/features/daily-practice/README.md): fixed sessions of up to ten due words per browser-local day, exact-term sentence masking, server grading, transactional idempotent scheduling, stale/deleted-entry handling and optional Cambridge-related drafts.
- `npm run typecheck` passed; `npm test` passed 17/17; `npm run build` passed. Initial sandboxed test/build attempts failed on Windows junction permissions and passed with the required permission. Prisma regeneration once failed while a test server held its Windows DLL; stopping that server and rebuilding resolved it. One production-server startup found a missing BUILD_ID; rebuilding produced and verified the artifact, and the final server ran successfully.
- Applied both committed migrations to disposable PostgreSQL `practice_test` on localhost:55434. Final Prisma schema diff reported no differences. An initial diff exposed implicit ON UPDATE CASCADE expectations; the schema now explicitly maps existing and new foreign keys to the migrations' ON UPDATE NO ACTION behavior, without changing existing database constraints.
- `scripts/practice-smoke.mjs` passed against the isolated server on port 3318: session creation races, oldest-due ordering, ten-question cap, hidden answers, correct/incorrect grading, repeat/concurrent submission, version conflicts, deleted words, account isolation, cache filtering/five-suggestion cap, explicit save, resume, next-day sessions and reset cascades. Main API and extension capture smoke scripts also passed and reported removing temporary records.
- In-app browser checks covered empty-library behavior, saving context, masking repeated terms, correct grading, resumed completion after reload, Cambridge failure messaging, cache-backed suggestions, canceling a draft without saving, and explicit saving followed by removal from suggestions. Suggestion success UI used synthetic cached relationship evidence because live Cambridge access was blocked. Desktop and 390 × 844 mobile screenshots were inspected; the final mobile document had matching content/client widths with no horizontal overflow.
- Markdown relative links and whitespace checks passed. No Sonar configuration/scanner or dedicated automated review tool was available; these checks were not run. A manual code review covered API ownership, hidden-answer projection, row locking/version guards, source attribution, restricted outbound links and the additive migration.
- Remaining limitations: successful extraction from a live Cambridge page could not be verified because access was blocked; parser relationships were tested with HTML fixtures. Real Google OAuth, physical printing and installed-extension browser behavior were not rechecked for this feature. No production deployment or release was performed.
- The isolated test server was stopped and its disposable PostgreSQL container/anonymous volume removed after verification. The running app on port 3080 was not deployed or modified.
- Publication: reviewed feature files only; concurrent edits to AGENTS.md, the Git workflow and the separate main-approval verification section are preserved outside this feature commit. Required staged/history secret scans are recorded in the PR check results.

## Main-branch approval rule — 20 November 2026

- Updated the agent guide and personal GitHub workflow to require passing applicable checks and secret scans, plus Sonar and review tools when configured or available, before requesting the user's explicit review/approval for every merge or push to `main`. Changed commits require renewed approval. Commit-message conventions are unchanged.
- Clarified that agents still push the topic branch and create or update the PR, then send its link and check results to the user. The user performs the review and merge; agents leave the PR open and must not enable auto-merge.
- Checked relative links in the changed documents, reviewed the rule against the first-publication and later-change procedures, and checked whitespace in this documentation diff.
- Application tests, build, Sonar, tool review, and secret scans were not run for this documentation-only edit. No commit, push, merge, remote branch-protection change, release, or deployment was performed. The documented gates still apply before publication.

## Local resource notes — 20 November 2026

- Kept `docs/resources-and-reset.md` on disk for personal daily measurements, removed it from the Git index, and added an exact ignore rule. Removed published documentation links to the local-only file.
- Verified the file remains on disk, is ignored, and is absent from the Git index. Checked changed documentation links and whitespace.
- Reviewed the six selected paths for sensitive content; staged-content and existing-history Gitleaks scans passed with redacted output. Publication is limited to these documentation/tracking changes; unfinished daily-practice work remains local.
- Application tests and build were not run because this changes only documentation and Git tracking. No release, deployment, or history rewrite is included; earlier commits still contain the file. Rescan the final staged content and committed history before pushing.

## Initial Git publication preparation — 20 November 2026

- Initialized the local `main` branch and verified personal GitHub account `dangtuandat111` (`User`). GitHub CLI 2.105.0 stores its authentication in the system keyring; Git author identity uses the account's public name and GitHub noreply email.
- Installed Gitleaks 8.30.1. Reviewed the 65 selected source/configuration/documentation files for credentials and personal content. The only email literals in application/test code are synthetic local fixtures; configuration credentials are explicit disposable local defaults or placeholders, not private service credentials. No personal vocabulary export, backup, private key, or local environment file is included.
- Expanded `.gitignore` for environment variants, credential/key files, exports, dumps, logs, and local agent settings. Checked representative sensitive/generated paths are ignored while `.env.example` remains tracked. Changed Markdown hard breaks to backslash syntax where existing trailing spaces failed `git diff --cached --check`.
- `npm run typecheck` passed; `npm test` passed 11/11; `npm run build` passed. The initial sandboxed test and build failed on Windows junction creation (EPERM/access denied); both passed when rerun with the required permission. The build regenerated `next-env.d.ts` with production type paths.
- Staged-content Gitleaks scanning passed with redacted output. Repeat the staged scan after the final documentation update; committed history must also pass before any push. Record the published commit and remote verification in the task handoff after publication; preparation alone does not establish a remote repository or a deployment.
- Database/API smoke tests, browser/extension acceptance, and deployment checks were not rerun: this task establishes source control and changes no application behavior. No versioned release or new PROD baseline is claimed.

## Personal GitHub workflow documentation — 20 November 2026

- Added the reusable [personal GitHub workflow](docs/git-workflow.md) and linked it from the documentation index, development guide, and agent rules. This is documentation maintenance; no application behavior or release status changed.
- Checked local Markdown link targets and parsed all 10 PowerShell example blocks without executing them. CLI syntax was cross-checked against official GitHub CLI and Gitleaks documentation linked in the workflow.
- During that documentation pass, GitHub CLI and Gitleaks were not installed in the shell. Authentication, repository initialization/creation, staged/history secret scans, commits, pushes, and PR creation were not run in that pass. It did not establish that the project was cleared for public publication; the later preparation checks are recorded separately above.
- Typecheck, unit tests, build, and database/browser checks were not run because only documentation changed. Existing verification evidence below remains historical.

## Resource and reset checks — 20 November 2026

- Measured CPU/RAM, folder size, database, volume and image usage; machine-specific figures are retained only in local notes.
- TypeScript passed; 11/11 unit tests passed, including cleanup preview, wrong confirmation and a build junction pointing outside the build folder.
- Docker production build passed. App/database healthy; the real account's 1 entry remains intact.
- Reset verified with real Prisma/PostgreSQL in separate database `wordgarden_reset_verification`: confirmation/origin guards, cascading content/review deletion, account isolation, old tokens returning 401, and a fresh workspace with 3 default folders. Verification database removed afterward.
- UI checked for reset action, counts in the confirmation dialog and deletion enabled only after typing the confirmation. Canceled on real data.
- Docker log limits applied and inspected: 5 MB × 2 files per service. Full machine reset was previewed only; user data and shared build cache were retained.
- Extension storage-reset button syntax checked; not exercised in an installed Chrome/Edge extension.

This record separates earlier project checks from documentation work. It is not a claim that every item was rerun today.

## Earlier implementation checks (recorded before this documentation pass)

- Docker production build, healthy PostgreSQL/web, and successful migration were reported.
- TypeScript and 10 unit tests were reported passing.
- Main API and capture API smoke tests were reported passing with temporary data removed.
- Manual UI checks covered saving without a Cambridge meaning, flashcards, print layouts, and a 390 × 844 viewport.
- Google OAuth with real credentials, extension installation in the user's Chrome/Edge, generated PDF output, and physical printing were **not** directly verified.
- Cambridge automated lookup encountered HTTP 403; saving without a definition was verified as fallback.

## Documentation pass (2026-11-20)

The documentation was checked against route handlers, Prisma schema, shared model, extension code, Compose setup, scripts, and visible UI labels. Markdown relative links passed a local existence check. `npm run typecheck` passed; `npm test` passed 10/10; `npm run build` passed when run with permission to create Windows junction points. A first sandboxed build failed with Windows access denied while Turbopack created a Prisma junction, before the permission-adjusted build succeeded.

An isolated disposable PostgreSQL container on `127.0.0.1:55433` accepted the committed migration. A temporary Next.js dev server on port 3317 passed the health check, main API smoke test, and extension capture API smoke test. Both scripts reported removing their temporary records. The temporary server and database container were stopped. This validates the host development path without using the existing Wordgarden database; it does not prove a clean-machine install or a real-browser extension flow.

## Remaining manual checks

Use an isolated development database for API smoke tests and restore drills. Check extension permissions and capture in real Chrome/Edge, Google OAuth with configured credentials, and PDF/physical print through a browser dialog. Proposed work is tracked in [the roadmap](docs/roadmap.md).

## Temporarily hidden enrichment (2026-11-20)

Implemented [Hide unready enrichment](docs/features/hide-unready-enrichment/README.md). Cambridge lookup/navigation, related suggestions, extension sense capture and additional-example editing/prompts are hidden. Existing examples, original sentences and source attribution are preserved. APIs and the database schema are unchanged. This is source verification, not deployment evidence.

- `npm run typecheck`: passed.
- `npm test`: 18/18 passed, including extension menu rebuild coverage. The initial sandbox run could not create the cleanup test's Windows junction; a permission-adjusted run passed without changing that test.
- `npm run build`: passed with Windows junction permissions.
- Available local ESLint review: passed with zero errors/warnings after resolving its 13 pre-existing findings (types, download/navigation links, effect initialization and keyed state). Manual semantic/content review found no blocking issue.
- Headless Chrome at 1440px and 390px: editor controls hidden; edit save payload retains old examples, dictionary URL and attribution; new manual words save; practice result and print remain usable; settings omit Cambridge guidance. No lookup/related requests or browser errors occurred.
- Extension content script injected into a mocked Cambridge page in headless Chrome: no lookup/sense controls; ordinary selection capture retains the context sentence. Background startup test verifies only save/edit menus remain.
- UI checks used mocked API responses only. Temporary server/browser tooling and screenshots are local and ignored. Initial localhost access failed across sandbox boundaries; a permission-adjusted server/browser run passed.
- Real installed Chrome/Edge extension permissions/update and live Cambridge pages: not exercised. Sonar scanner/configuration and a dedicated connected review tool were not available; the available local ESLint review was run.
- Staged-content and all-ref history Gitleaks scans: passed with no findings. Full available local review runner also passed (lint, TypeScript, 18 tests and production build). No release or deployment was performed.


## Free dictionary enrichment — 2026-11-30

Added [free dictionary enrichment](docs/features/free-dictionary-enrichment/README.md): all returned senses and pronunciation are stored in entry JSON, automatic web/extension save lookup, explicit saved-word enrichment, sequential filtered backfill, source/license attribution, IPA-only display, full dictionary search and complete exports. Manual content is preserved and versioned writes protect concurrent edits.

- `npm run typecheck`, 26/26 unit tests and production build passed. Initial sandbox failures in the existing junction test and Turbopack were resolved with permission-adjusted execution. Local ESLint review passed with zero warnings/errors after removing an unused smoke-test binding.
- Live Free Dictionary API returned 39 senses across four bank entries. The isolated database at `127.0.0.1:55435/dictionary_test` and server on port 3321 passed `scripts/dictionary-smoke.mjs`: save/edit/manual preservation, failed lookup/retry, duplicate/origin/ownership/stale checks, actual concurrent edit, term rename, extension API capture, CSV and JSON round trip. A smoke fixture initially reused a missing term and correctly encountered duplicate 409; the fixture was corrected to use a distinct term and passed.
- Headless Chrome at 1440px and 390px verified every one of 36 synthetic senses, multiple IPA variants, absence of audio controls, source/license links, failure/retry, edit preservation, complete definition search, review and print. No horizontal overflow or browser errors. Screenshots in ignored `test-results/free-dictionary/` were inspected. Final IPA-only verification passed against the exact Docker image: all meanings and IPA remained present, with no audio elements. The isolated API smoke also passed again on that image.
- The user clarified that audio is not needed; recording fields and controls were removed. Physical printing and installed-extension behavior were not rerun. Sonar was not configured/available. No merge or push has been performed.

The final IPA-only image `sha256:a8107c1f4bbbce461ccfea260477e92b12e1e183926bb0d7257ebf58e1095874` was deployed locally on port 3080 and passed container/API health. The screenshot word used mathematical bold Unicode (𝐑𝐞𝐬𝐭𝐨𝐜𝐤), which originally produced provider 404; added NFKC dictionary-query normalization and a regression test without changing stored display text or duplicate identity. The exact final image passed the isolated API/UI checks, including styled Restock. The existing local Restock entry was then enriched successfully with one returned definition; notes and context were preserved. The provider does not supply IPA for Restock. See the [local build record](docs/releases/2026-11-30-local-dictionary.md); this is not a formal source-tagged release.

Post-deployment Chrome read-only acceptance confirmed the real styled Restock detail has a dictionary meaning, the old empty-definition message is absent, and no audio element exists. Disposable candidate/database containers and their network were removed; the deployed app remained healthy.


## Capture normalization and multi-card review — 2026-12-01

Implemented [capture normalization](docs/features/capture-normalization/README.md) following the user's choice of one card per word/phrase. Compromise NLP proposes dictionary roots using the original context, WordNet validates and explains lexical compounds/idioms, Free Dictionary API enriches each proposal, and an editable no-write preview offers automatic/whole/individual grouping. Atomic batch save skips repeated or existing dictionary terms, including older Unicode-style variants. Original selections, observed forms, context and source survive JSON/CSV. Practice masks observed inflections while accepting the saved base. Audio remains excluded.

- TypeScript, 38/38 unit tests, host production build, Docker production build and zero-warning ESLint passed. Pinned added dependencies are Compromise 14.21.0 and WordPOS 2.1.0 with WordNet 3.1 data; npm reported zero known vulnerabilities. WordNet data and its shipped license are included in standalone tracing and the license text is preserved in the docs.
- Exact final candidate image `sha256:7a5e91616772f47453ac11cd6c3a0eab5b8785c71b19336468282c38408f8af0` passed `scripts/capture-preparation-smoke.mjs`, `scripts/dictionary-smoke.mjs`, `scripts/smoke.mjs` and `scripts/capture-smoke.mjs` against only `127.0.0.1:55435/dictionary_test` and port 3321. Checks include no-write preview, regular/irregular roots, noun/verb context, all phrase meanings, grouping overrides, atomic validation, canonical duplicate compatibility, source/folder/origin ownership, extension review handoff, inflected practice and JSON provenance round trip. All temporary records were cleaned up.
- Real Chrome at 1440px and 390px exercised no-write previews, Unicode cleanup, `restocked → restock`, separate `blue`/`car` cards, selected-card counts, `took off → take off` with expanded phrase meanings, grouping overrides, edit/notes preservation, duplicate skip, explicit oversized-copy feedback and a fresh-tab extension hash handoff. Final run had no audio controls, horizontal overflow or browser errors. Screenshots under ignored `test-results/capture-preparation/` were inspected.
- Early unit runs exposed nullable NLP roots and title-case common-word tagging; both were corrected. Early browser runs used selectors that assumed empty note labels and same-tab hash navigation; fixture selectors now match real behavior. A real server/browser date hydration mismatch appeared across UTC/local midnight; date rendering now waits for client mount and the final browser run passed without errors. Stale save notifications are cleared when a new capture starts.
- The actual `extension/content.js` was injected in a Chrome fixture and verified to show pending review instead of claiming a successful save, retaining selection/context. Worker unit fixtures verify review-tab arguments and oversize rejection. Installed Chrome/Edge extension reload/permissions and physical printing were not run. Sonar is not configured/available. No source commit, merge or push has been performed.
- NLP/lexical coverage remains approximate, especially modern unlisted compounds and separated phrasal verbs. The preview explicitly supports corrections. WordNet has no IPA; existing/provider IPA is retained when available. The original app database was not used for tests and existing cards are not bulk rewritten.

Deployed the exact verified capture image locally on port 3080 on 2026-12-01 (Asia/Hovd). Container/API health passed; production no-write previews confirmed styled stock normalization, restocked → restock, separate blue/car cards and took off → take off. Production Chrome preview/cancel had no write requests or browser errors. The prior untagged image was unavailable for tagging; a credential-free filesystem snapshot of the healthy old web container was imported as rollback image `sha256:4d90d715f1ceb04a417fb4ad7c410b59c71262c89471a6d0f07e455f98671d52` and passed an isolated health check before activation. See the [local build record](docs/releases/2026-12-01-local-capture-normalization.md).


## GitHub publication preparation — 2026-12-01

The user requested source publication following the personal GitHub workflow. Verified the active personal account/repository as `dangtuandat111/wordgarden` (public), the existing topic branch `codex/hide-unready-enrichment`, matching GitHub noreply author identity, and open PR #4 targeting `main`. The branch has no divergence from its remote head; unrelated PR #3 remains untouched.

- Manually reviewed the intended 48 text files and outgoing prior commit for code behavior, account scoping, source/licensing, public metadata and sensitive content. No blocking review finding or personal-data/binary attachment was identified. Local environment variants, screenshots, test reports, tools and backups remain ignored; ignore checks passed.
- The full available local review runner passed: all-ref Gitleaks scan, committed whitespace, zero-warning ESLint, TypeScript, 38/38 tests, Prisma generation and production build. Relative Markdown file links passed. The staged Gitleaks scan passed without findings; it is repeated after staging this evidence, and committed all-ref scanning remains a required gate before push.
- Initial staged whitespace checking found trailing spaces in the copied WordNet license. Removed only trailing whitespace and verified the license word sequence is unchanged; the staged whitespace check then passed.
- Sonar scanner/configuration and a connected dedicated review service are unavailable. The repository has no configured GitHub checks; these results are local checks, not CI results. The previously recorded isolated API/browser/extension-fixture checks were not repeated against personal data during publication. Installed extension behavior and physical printing remain unverified as recorded above.
- This publication does not create a formal release/tag or retroactively assign a source commit to either previously deployed image. The PR is left open for the user's review and merge; no merge or auto-merge is authorized by this request.
