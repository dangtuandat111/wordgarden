# Wordgarden

Wordgarden is a local English vocabulary notebook. Save a word with its original sentence, add a meaning when available, and review due flashcards. PostgreSQL stores the data; an optional Chrome/Edge extension captures words while you read.

## Start locally

Start Docker Desktop, then run:

```powershell
docker compose up -d --build
docker compose ps
```

Open **http://localhost:3080**. The first build requires internet access. Startup waits for the database, runs migrations, then starts the web service. No `.env` is needed for local defaults. `docker compose down` preserves data; **do not use `down -v` if you want to keep your words**.

You can save words and context, organize folders, review cards, practice daily sentence questions, print study sheets, export CSV/JSON, import JSON, and capture selections with the extension. Missing definitions are automatically looked up through Free Dictionary API, keeping all returned senses and IPA pronunciation. Saved entries can be enriched from the library or details. Cambridge controls and additional-example editing are temporarily hidden; existing examples remain available. The app does not generate translations or examples, sync Cambridge Word Lists, or work offline.

See the [documentation index](docs/README.md) for the [user guide](docs/user-guide.md), [developer setup](docs/developer-setup.md), architecture, API, operations, roadmap, [feature workflow](docs/features/README.md), [release process](docs/releases/README.md), and [verification record](VERIFICATION.md). Coding agents should follow the root [repository rules](AGENTS.md).

New vocabulary captures use **Chuẩn hóa & xem trước**: clean copied styling, review proposed base forms, keep lexical phrases together, and save separate cards for selected words/phrases. Free local Compromise/WordNet analysis supports the preview; ambiguous segmentation remains editable. Reload the unpacked extension after updating its files.
