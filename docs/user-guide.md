# User guide

Open **http://localhost:3080** after starting the project. The left navigation contains the library, **Ôn tập**, **Luyện tập hôm nay**, and **In & xuất tệp**. The top right **Thêm từ mới** button opens the editor.

## Save a word in context

While reading “The plane will take off soon,” click **Thêm từ mới**, enter `take off` in **Từ / cụm từ**, add the original sentence, choose a **Thư mục**, and click **Chuẩn hóa & xem trước**. Review the proposed cards, then click **Lưu N thẻ**. A definition is optional: saving without one attempts a free dictionary lookup. All returned meanings and pronunciation are stored, with all available IPA variants. A missing word or connection failure still allows saving. The entry appears in the library and is due for review immediately.

Expand **Bổ sung nghĩa & bản dịch** for an English definition, Vietnamese meaning, pronunciation, context note, notes, and tags. Cambridge controls and additional-example editing are temporarily hidden. Previously saved examples and source attribution remain visible and are preserved when editing. Original context sentences can still be entered or edited. The app does not translate sentences automatically.

## Normalize copied words and split selections

New captures clean styled Unicode, invisible formatting, quotes and spacing before storage. **Chuẩn hóa & xem trước** proposes dictionary base forms, using **Câu gốc / ngữ cảnh** when supplied: `restocked → restock`, `went → go`, `took off → take off`. Context helps distinguish a noun such as `a saw` from the verb in `I saw a bird`. Automatic NLP is approximate; inspect the proposed form rather than treating it as a guaranteed grammar analysis.

A normal selection such as `blue car` produces two selectable cards with separate explanations. Recognized compounds/phrasal verbs/idioms such as `high school`, `take off`, and `kick the bucket` remain one card with meanings for the whole expression. Phrase meanings expand by default. Use **Tự nhận diện cụm**, **Giữ nguyên cả cụm**, or **Tách từng từ** to correct segmentation. Edit each **Từ/cụm thứ N** field or uncheck a card before **Lưu N thẻ**. No cards are saved during preview. Repeated terms and saved dictionary words are skipped as duplicates; manual distinct definitions remain possible.

Each saved card retains the copied selection, observed word form, original sentence and reading source. Existing cards/imports are not bulk rewritten. Practice can mask the observed inflected form while accepting the saved base form. Words/phrases missing from the web provider may use free Princeton WordNet definitions; it has no IPA. Unknown words remain editable. WordNet and NLP do not cover every idiom, modern compound or separated phrasal verb, so the segmentation override remains available. Audio is excluded.

Selections are limited to 200 characters and 30 tokens per preparation. Long captures are rejected rather than silently shortened. Manually supplied meaning/IPA for a whole selection keeps that selection together; clear those fields before requesting individual words to avoid assigning the phrase meaning to every word.

## Read all meanings and IPA

Open a word's details for **TOÀN BỘ NGHĨA & PHIÊN ÂM**. Meanings are numbered within each part of speech; different dictionary entries are retained. All pronunciation variants returned by the source are shown. Only written IPA is included; no audio player is added. These meanings come from Free Dictionary API or Princeton WordNet and are not automatically selected for your sentence; the source may lack some words or phrases.

For older words, choose **Bổ sung nghĩa còn thiếu** in the library (current filter only), or **Bổ sung toàn bộ nghĩa & phiên âm** in details. Processing shows progress; **Dừng sau từ này** stops before the next lookup. Your own definition, pronunciation and notes stay intact. If lookup fails, retry later or type a definition. Adding dictionary information does not automatically translate into Vietnamese.

## Find and maintain entries

Use **Tìm từ, nghĩa hoặc ghi chú…** above library cards and **Lọc thư mục** beside it. The buttons at the right change card/list layout. Click a card for details, then **Chỉnh sửa** or **Xóa từ**. The pencil button on a card also edits. Press **Lưu thay đổi** when done. If another device changed the entry, reload before retrying.

Open settings using **Lưu từ khi lướt web** at the top right. Under **Quản lý thư mục**, click **Thêm thư mục** or the delete icon beside a folder. Deleting a folder moves its words to **Chưa phân loại**.

## Review

Choose **Ôn tập** on the left. Read the front, press **Lật thẻ xem nghĩa**, then **Đã nhớ** or **Chưa nhớ**. **Ẩn tiếng Việt** toggles translations. The card back also allows editing. Only due cards in the current folder appear; see [review scheduling](data-model.md#review-schedule).

## Daily sentence practice

Choose **Luyện tập hôm nay** to practice up to ten due words from the whole library, oldest due first. The app uses your browser's timezone for the daily date. A fixed session is saved when eligible questions exist; reload or return later to resume it. Completing it does not create another session that day. An empty library starts no session.

Each question masks every exact occurrence of the saved word or phrase in its original sentence or an example. Enter the English answer and press **Kiểm tra**. Grading ignores case, Unicode composition and extra whitespace, but does not accept synonyms, inflections or spelling errors. Correct answers advance the existing review schedule; incorrect answers reset it to tomorrow. Submitting a question again does not change scheduling twice. If the word was edited, deleted or reviewed elsewhere, the question is skipped without changing its schedule.

Words without a suitable sentence remain available in **Ôn tập**. Edit **Câu gốc / ngữ cảnh** to add a sentence containing the exact saved word. Newly saved entries keep the usual immediate due date and do not join an already created daily session.

Cambridge-related suggestions and their **Tạo từ** actions are temporarily hidden. Daily sessions and suggestion caches are not included in JSON/CSV exports; use a database backup to preserve them. Restoration requirements are tracked in the [roadmap](roadmap.md#temporarily-hidden-enrichment).

## Print and move content

Choose **In & xuất tệp**. Select a folder and **Tài liệu học** or **Phiếu tự kiểm tra + đáp án**. **Hiện tiếng Việt** and **Kèm ví dụ bổ sung** adjust the sheet. Press **In / Lưu PDF** and choose a printer or Save as PDF in the browser dialog. Use Chrome/Edge if an embedded browser cannot open it.

**Xuất CSV** and **Sao lưu JSON** download the currently filtered entries. In settings, **Tải JSON** exports all entries and **Nhập JSON** imports a Wordgarden JSON file. Existing term/definition pairs are skipped; newly imported entries start review again. To retain review history, use a [database backup](operations.md#database-backup-and-restore). For capture, see the [extension guide](extension.md).

After updating, reload the unpacked extension in **chrome://extensions** or **edge://extensions**, then reload reading pages so the updated review handoff/status is active. Older extension builds can use **Mở form lưu…** manually when a capture requires review.
