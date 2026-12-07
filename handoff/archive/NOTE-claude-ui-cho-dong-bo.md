# NOTE — thay đổi giao diện trên artifact chờ chép vào `ui/` (claude)

Claude sửa giao diện trên artifact trước, rồi mới chép vào `ui/` khi không có phiếu nào đang so ảnh với `tests/ref/`. Danh sách dưới đây là phần đã sửa trên artifact nhưng CHƯA vào `ui/`. Codex không tự chép; claude làm sau khi CW-13 đóng, kèm chụp lại ảnh chuẩn các trang bị ảnh hưởng.

## 2026-12-03 — Chuông nhắc việc (user yêu cầu) — ĐÃ CHÉP vào `ui/` lúc 14:45 sau khi CW-13 soát đạt; ảnh chuẩn không cần chụp lại (chuông đóng không đổi hình)
- `Header.dc.html`: rê chuột vào chuông thì rung một lần; bấm thì mở danh sách nhắc việc (4 việc gấp nhất: việc, số lô, thời gian còn lại; bấm một dòng mở Chi tiết lô; "Xem tất cả việc" mở Follow-up; phím Esc đóng). Song ngữ VI/EN.
- 10 trang laptop (`Main BangLo ChiTietLo YeuCauMoi DanhBa FollowUp Case GopY Report CongThuc`): CSS chung thêm hiệu ứng rung khi rê chuột/khi mở danh sách (`.hb:hover svg`, keyframes `ring2`).
- Chưa làm cho điện thoại (`Phone.dc.html` và các trang P*): làm cùng đợt góp ý của team.

## 2026-12-03 chiều — Góp ý của Ryan trên artifact — ĐÃ CHÉP vào `ui/` cùng đợt 16:55
- `Header.dc.html`: ô tìm lô có gợi ý khi gõ (10 lô mẫu, ↑↓ Enter Esc); menu tài khoản khi bấm RY (3 công tắc lưu ở `localStorage['ct-user']`, chưa nối vào bộ lọc); tooltip đồng hồ; tiếng Việt "Dashboard" → "Điều hành".
- `YeuCauMoi.dc.html`: mở dần từng bước 1–6, bước khoá cho tới khi xong bước trước, tick xanh khi xong; tooltip các khối hiện bên trong khối.
- Mọi trang (CSS chung và chữ giải thích): "Dashboard" → "Điều hành" ở bản tiếng Việt; thêm kiểu tooltip `.exdn`.
- Khi chép: chạy lại toàn bộ test; nhóm thao tác "Yêu cầu mới: 6 bước" trong `tests/e2e/interactions.mjs` phải sửa theo luồng mở dần; chụp lại ảnh chuẩn các trang laptop (thanh đầu trang đổi chữ).

## 2026-12-03 tối — đợt góp ý thứ hai — ĐÃ CHÉP vào `ui/` lúc 16:55 (claude), ảnh chuẩn chụp lại, test đạt
- Chế độ tối cho mọi trang: ĐÃ LÀM (Ryan đổi ý, làm luôn). Màu sáng đổi sang `var(--x, mã-màu-cũ)`; chỉ khi bật tối (`localStorage['ct-dark']='1'`, lớp `.th.dk` ở gốc trang) mới đổi màu. Đã đo: chế độ sáng giống hệt trước, lệch 0,000 % cả 19 trang. Nút sáng/tối ở thanh đầu trang laptop và cạnh nút VI/EN trên điện thoại.
- Ctrl+Z / Ctrl+Y hoàn tác, làm lại trên mọi trang (cơ chế chung trong phần mã dùng chung của trang, mỗi trang khai `histKeys`).
- Tooltip chế độ trình bày hiện bên trong khối; sửa lỗi "[object Object]" ở ô nhiều dòng (dùng `value="{{...}}"`).
- Danh bạ kiểu ERP: một hồ sơ nhiều vai trò, tab Người liên hệ, tab Địa chỉ & kho, Ẩn thay vì xoá, sửa trong bảng (lưu `localStorage['ct-contact-edits']`).
- Bản điện thoại lite: bỏ 3 trang `PCase`, `PReport`, `PCongThuc` khỏi artifact; thanh dưới còn Điều hành, Lô hàng, Danh bạ, Follow-up.

Khi chép đã làm thêm (xong):
- Xoá `ui/PCase.dc.html`, `ui/PReport.dc.html`, `ui/PCongThuc.dc.html`; bỏ `m/cases`, `m/admin`, `m/price-sheet` khỏi `runtime/routes.js` và bảng địa chỉ trong README.
- `runtime/shell.css`: nền ngoài trang và dải bản test theo chế độ tối.
- `runtime/store.js`: nút Đặt lại xoá cả các khoá `ct-contact-edits`, `ct-user`, `ct-dark`.
- Sửa test: nhóm "Yêu cầu mới: 6 bước", Danh bạ (tab Tất cả), điện thoại (còn 4 nút); chụp lại toàn bộ ảnh chuẩn từ artifact.
