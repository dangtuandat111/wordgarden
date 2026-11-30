# Functional workflows

## Automatic free dictionary enrichment and retained Cambridge backend

The editor collects a term, optional definition, folder, and content. New entries use a no-write **Chuẩn hóa & xem trước** preparation step and an explicit atomic batch save. Local NLP proposes base forms using context and WordNet validates compounds/idioms. Users can change grouping, edit proposed forms and select cards. Original selections and observed forms are retained in content. Free Dictionary API is preferred, with local WordNet fallback for missing definitions. Word-only saves (web and extension) and edits without a definition or dictionary object call Free Dictionary API on the server. Requests use a six-second timeout, no redirects and a 500 KB streamed response limit. All returned meanings/pronunciations and supplied attribution are retained; no contextual sense is automatically selected. Successful lookups are cached in process for 24 hours (200 terms), failures for 60 seconds, and simultaneous requests for the same term are coalesced. Provider failures leave the save usable. The term is sent to the external provider, without notes or context sentences. Lookup applies Unicode NFKC normalization before lowercasing so styled/fullwidth text is recognized; existing stored display text and duplicate identity are unchanged by lookup alone; new captures clean typography before storage through the preparation flow.

For existing words, **Bổ sung nghĩa còn thiếu** processes missing entries in the current filter sequentially, with progress and a stop-after-current-word control. A 429 stops the batch. **Bổ sung toàn bộ nghĩa & phiên âm** in details explicitly enriches an entry, including one with a manual definition. Enrichment never replaces manual text or an existing phonetic field. Updates use owner/version checks before and after lookup. A dictionary already saved is reused; this is not an automatic background refresh.

 Cambridge UI controls are temporarily hidden; no lookup request is issued by the active editor. The retained lookup implementation calls `POST /api/lookup`; the server fetches public HTML, parses at most 24 senses and two examples per sense, and returns a URL/status/message. An HTTP error, timeout, or changed markup returns an unavailable status. The learner can still save with an empty definition. `POST /api/entries` validates content, checks folder ownership and duplicates, then creates a due entry. Invalid input returns 400, missing folder 400, duplicate 409.

## Extension capture

The popup requests host permission and calls `POST /api/extension/connect`. The server issues an extension-bound token in local mode. A page selection or context menu sends term, sentence when extractable, and URL to the background worker. The worker calls `POST /api/extension/save` with the token. Simple captures save directly after typography cleanup. A split selection or changed/ambiguous base form returns `requiresReview` without a write; the updated worker opens the app with `#prepare=1` and reports pending review. The API validates the extension ID/token, sanitizes URLs, checks duplicates, and saves. A missing deleted folder falls back to unfiled. A failure is shown and the latest failed capture can be retried; no queue is maintained.

## Editing and review

The UI sends the entry's `version` with `PATCH /api/entries/:id`. The server checks owner and version, validates the new content, and atomically increments version; stale versions return 409. Review uses `PATCH /api/entries/:id/review` with `remembered` and version. It updates stage, due date, and version. New entries are due immediately; see [review schedule](data-model.md#review-schedule).

## Import, export, and authentication

`GET /api/export` reads only the current user's entries; optional IDs restrict the result. CSV is for spreadsheets. JSON includes content and folder information. `POST /api/import` validates the Wordgarden v1 envelope, upserts folder names, skips existing term/definition pairs, and creates new entries with fresh review scheduling. The default local account is resolved automatically. With `LOCAL_MODE=false`, Auth.js Google sign-in requires a verified, allowlisted email; API data access is scoped to that user. State-changing main API requests check `Origin` and JSON content type. Extension requests use their own ID/origin/token checks.

## Daily practice and optional discovery

Opening **Luyện tập hôm nay** creates or resumes the user's local-date session of up to ten eligible due entries from the whole library. Questions use saved context or examples, hide the exact term, and submit answers to the server for grading. A question row lock and entry version guard atomically record the first result and update the existing schedule. Duplicate submissions return that result. Edited/deleted/reviewed entries are skipped. Empty libraries or no suitable sentences create no session.

Cambridge relationship suggestions are temporarily unmounted in both practice results and word details, so neither view requests them. The retained implementation loads them separately from practice. The learner opens a draft with **Tạo từ**, selects or enters meaning/examples, then explicitly saves. Fetch failures do not block practice, and cached source evidence may be used. No AI, automatic translation, or automatic entry creation is involved.
