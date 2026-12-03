# cw10/ — phần của claude (phiếu CW-10)

Thư mục này do claude ghi; codex không sửa. Gồm:

- `logic/`: hàm thuần (không đụng giao diện, không đụng lưu trữ) cho 6 trang của CW-10 và cho khối "Bài học cho lô này" ở Chi tiết lô.
  - `lessons.mjs`: ghép bài học với lô (`lessonsFor`, `lessonMatch`, `tipSteps`). Trang Chi tiết lô của codex dùng hàm này, đọc dữ liệu `data/lessons.json`.
  - `templates.mjs`: Mẫu mốc (đổi thứ tự, thêm, xoá, lưu phiên bản, sinh bộ mốc cho lô mới).
  - `followup.mjs`: chuyển cột và Hoàn tác.
  - `contacts.mjs`: lọc danh bạ, điền link tra cứu hãng, điều kiện gửi file.
  - `priceSheet.mjs`: tính bảng giá.
  - `feedback.mjs`: hashtag góp ý.
- `i18n/cw10.vi.json`, `i18n/cw10.en.json`: chữ hệ thống của 6 trang (laptop + điện thoại), lấy từ mockup.
- `tests/cw10.logic.test.mjs`: chạy `node --test cw10/tests/cw10.logic.test.mjs`.

Dữ liệu mẫu của claude nằm ở `data/`: `contacts.json`, `contact-files.json`, `lessons.json`, `milestone-templates.json`, `users.json`, `report.json`, `price-sheet.json`, `feedback.json`, `quotes.json`. Chỉ dữ liệu giả.

Khi phần nền CW-09 có, claude nối các hàm và chữ này vào giao diện theo `handoff/docs/NOTE-CW09-cach-them-trang.md`; cấu trúc thư mục cuối cùng theo quy ước của codex.
