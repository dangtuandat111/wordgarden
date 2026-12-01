# Project overview

Wordgarden helps an individual learner retain English words found while reading. Each saved word or phrase can retain the sentence where it appeared. A learner may save immediately, add a meaning later, then revisit it through scheduled flashcards.

| Area | Current behavior |
| --- | --- |
| Library | Create, edit, search, filter, and delete entries; organize folders. |
| Context | Original sentence, optional translation, notes, tags, links, definition, and display of up to two previously saved extra examples; extra-example editing is temporarily hidden. |
| Dictionary | Free Dictionary API with WordNet fallback fills meanings; capture preview cleans formatting, proposes base forms and separates words while preserving lexical phrases. All returned senses and IPA are retained. Cambridge UI stays hidden. |
| Review | New entries due immediately; remembering advances through 1, 3, 7, 14, 30 day intervals; forgetting schedules tomorrow. |
| Daily practice | Up to ten due words per local day in persisted fill-in-the-blank sessions; Cambridge-related suggestions temporarily hidden. |
| Output | Browser print dialog for study sheets/worksheets; CSV and JSON export; JSON import. |
| Capture | Chrome/Edge extension saves selected text and context in local mode. |
| Accounts | Default local account; separately configurable Google OAuth and per-user isolation. |

PostgreSQL holds the data. Docker binds the default app to `127.0.0.1:3080` for one computer. The PWA manifest supports adding the site to a home screen, but the app requires a server connection.

Cambridge lookup, related discovery, and additional-example editing are temporarily hidden. Existing examples and source attribution remain intact. Cambridge may refuse automated requests or change its HTML; live retrieval must be checked before restoring these controls. Wordgarden neither bypasses access restrictions nor invents definitions, examples, or translations. It does not write Cambridge Word Lists. Quick capture works only with `LOCAL_MODE=true`; Google mode requires the extension's open-form route. JSON import restores content and folders, but resets the review schedule for newly imported entries. See the [roadmap](roadmap.md) for proposals and the [verification record](../VERIFICATION.md) for evidence.
