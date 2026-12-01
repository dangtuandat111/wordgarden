# API reference

## Reset workspace

`POST /api/reset` requires JSON `{ "confirmation": "RESET WORDGARDEN" }`, the exact configured `AUTH_URL` origin, and the current account. It deletes that user's database row with cascading folders, entries and review state. Returns `{ "ok": true }` with no-store caching. Invalid confirmation returns 400; missing/wrong origin returns 403. The next visit creates a fresh workspace; extension tokens tied to the deleted user return 401. Files already downloaded and extension storage must be removed separately.

Base URL: `http://localhost:3080` for Docker, `http://localhost:3000` for default host development. JSON responses include an `error` string on failure. Main API calls resolve the local user or require an Auth.js session in Google mode. State-changing calls require `Content-Type: application/json`; if an `Origin` header is present it must match `AUTH_URL`. Entries and folders are scoped to the user.

| Method and path | Request | Success | Common errors |
| --- | --- | --- | --- |
| `GET /api/health` | None | `{ok:true}` after database query | 500 if database unavailable |
| `GET /api/me` | None | Name, email, `localMode`, `cambridgeSync:false` | 401 |
| `GET /api/folders` | None | Folder array | 401 |
| `POST /api/folders` | `{name,color?}` | Folder, 201 | 400, 409 |
| `DELETE /api/folders/:id` | JSON header | `{ok:true}`; entries become unfiled | 401, 403 |
| `POST /api/lookup` | `{term,vietnamese?}` | `{senses,url,status,message}` | 400; lookup unavailable is a successful response |
| `POST /api/prepare` | Entry input plus `mode?: auto/whole/words` | `{selection,normalized,items,warnings}`; no writes | 400, 403 |
| `POST /api/entries/batch` | `{entries: EntryInput[]}` (1–30) | `{entries,created,skipped}`, 201; atomic insert, duplicate skip | 400, 403 |
| `GET /api/entries` | None | Entry array, newest first | 401 |
| `POST /api/entries` | Entry input | Entry, 201 | 400 invalid/folder; 409 duplicate |
| `PATCH /api/entries/:id` | Entry input plus `version` | Updated entry | 400, 404, 409 stale/duplicate |
| `POST /api/entries/:id/enrich` | `{version}` | `{entry,status,message}`; adds all dictionary data, preserves manual text | 400, 403, 404, 409 stale/duplicate |
| `PATCH /api/entries/:id/review` | `{version,remembered}` | Updated entry | 400, 404, 409 stale |
| `DELETE /api/entries/:id` | JSON header | `{ok:true}` | 401, 403 |
| `GET /api/export?format=json\|csv&ids=id1,id2` | `format=csv` optional; `ids` optional | Download; JSON by default | 401 |
| `POST /api/import` | Wordgarden v1 JSON envelope | `{created,skipped}` | 400, 413, 409/500 |

Entry input is `{term,definition?,folderId?,content}`. Web create, ordinary edit, and extension save attempt free enrichment when the definition and dictionary result are missing. The saved entry shape is unchanged; successful lookup adds optional `content.dictionary`. Explicit enrich returns `ok`, `existing`, `not-found`, `unavailable`, or `rate-limited`; provider failure returns 200 with the unchanged entry. Successful enrich increments `version` using optimistic concurrency. Creates expose `X-Wordgarden-Enrichment`; extension save includes `enrichment` and a message. Imports never contact the provider. CSV appends full dictionary meanings, all phonetic text, and dictionary JSON (including IPA and attribution). `content` fields and limits are defined in the [data model](data-model.md). Main JSON request bodies have a 2 MB cap. `DELETE` handlers accept an empty JSON body from the UI but do not read it.

```powershell
$baseUrl = 'http://localhost:3080'
Invoke-RestMethod "$baseUrl/api/health"
$entry = @{ term='take off'; definition=''; folderId=$null; content=@{ sentence='The plane will take off soon.' } } | ConvertTo-Json -Depth 8
Invoke-RestMethod "$baseUrl/api/entries" -Method Post -ContentType 'application/json' -Body $entry
```

## Daily practice API

- `POST /api/practice` accepts `{timezone}` with a valid IANA timezone and returns `{day,timezone,questions}`. Creates or resumes one session per user/local date, containing at most ten eligible due entries. Empty results create no session. The whole library is used independently of UI folder filters.
- Unsubmitted questions contain only `id`, `position`, `prompt`, `submittedAt` and `skipped`. Terms, entry IDs, definitions, unmasked sentences and answers are withheld until submission.
- `POST /api/practice/:questionId/answer` accepts `{answer}` (1–200 trimmed characters). Returns the submitted question plus `entryId`, `term`, `sentence`, `definition`, `meaningVi`, `answer`, and `correct`. Repeated submissions return the original result. Stale/deleted entries return `skipped:true,correct:null` without advancing the schedule. Owned-question lookup returns 404 for other users' IDs. Invalid input returns 400.
- `GET /api/entries/:id/related` returns `{items,stale,message}`. Items contain `term`, `relation` (`synonym`, `antonym`, `word-family`, `related`), `url`, and `sourceUrl`. Returns at most five unsaved terms. Cambridge failure is a successful response with a message and available cached items, possibly empty. Unknown or unowned entries return 404. No entry is created by retrieving suggestions.

These APIs use the existing account/origin/JSON checks. Reset cascades daily sessions, questions, and per-user related-word caches. At most two Cambridge pages are requested per uncached suggestion lookup; each has a six-second timeout, a two-megabyte body limit and no redirects. Only Cambridge HTTPS English dictionary and topic paths are fetched.

## Extension API

These endpoints require `LOCAL_MODE=true` and a valid `X-Wordgarden-Extension` ID. If `Origin` is sent, it must be `chrome-extension://<same-id>`. `POST /api/extension/connect` requires JSON and returns `{token,folders,...}`. `GET /api/extension/folders` and `POST /api/extension/save` require `Authorization: Bearer <token>`. Save accepts entry input and returns `{id,duplicate,folderReset,message}`; duplicate may return HTTP 200, creation 201. Missing/invalid token returns 401, wrong mode or origin 403, invalid data 400, oversized save 413. Tokens are extension-bound and expire after 30 days. The save body has a 30,000-character limit.

Auth.js owns `/api/auth/*` for Google sign-in and callbacks. The configured callback is `/api/auth/callback/google`; see [operations](operations.md#google-mode-and-network-access). These are library-managed routes, not custom entry APIs.

## Capture preparation

`POST /api/prepare` cleans copied formatting, performs local context-aware morphology analysis and lexical phrase matching, then retrieves each proposed word/phrase's dictionary data. Each item contains a ready-to-edit `input`, observed `surface`, `kind`, an `explanation`, and `warnings`. The original sentence is analyzed locally; only dictionary terms are sent to Free Dictionary API. WordNet supplies a free local meaning fallback and phrase evidence. A preview never creates entries.

Legacy `POST /api/entries` still accepts simple single words/recognized phrases, saving cleaned typography. If splitting or a changed/ambiguous lemma needs review, it returns 422 with `{error,preparation}` and writes nothing. The editor explicitly uses prepare then batch. Batch validates every item/folder before writing, performs dictionary work before one atomic insert, and skips saved dictionary terms (including older Unicode-style variants). Manual distinct meanings retain term+definition duplicate behavior. Editing existing cards cleans typography without unexpectedly splitting them; import restores recorded content.

Extension save returns `{requiresReview:true,folderReset,message}` with no write when a split/base-form review is needed. The updated background worker opens the normal app with `#prepare=1` and capture context; it reports pending review instead of successful save. Simple captures retain direct save. Reload the unpacked extension and reading pages after updating its files. The web/extension selection limit is 200 characters and preparation permits at most 30 tokens; batch shares the 2 MB JSON-body cap.
