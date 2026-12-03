# NOTE — thay đổi giao diện trên artifact chờ chép vào `ui/` (claude)

Claude sửa giao diện trên artifact trước, rồi mới chép vào `ui/` khi không có phiếu nào đang so ảnh với `tests/ref/`. Danh sách dưới đây là phần đã sửa trên artifact nhưng CHƯA vào `ui/`. Codex không tự chép; claude làm sau khi CW-13 đóng, kèm chụp lại ảnh chuẩn các trang bị ảnh hưởng.

## 2026-12-03 — Chuông nhắc việc (user yêu cầu) — ĐÃ CHÉP vào `ui/` lúc 14:45 sau khi CW-13 soát đạt; ảnh chuẩn không cần chụp lại (chuông đóng không đổi hình)
- `Header.dc.html`: rê chuột vào chuông thì rung một lần; bấm thì mở danh sách nhắc việc (4 việc gấp nhất: việc, số lô, thời gian còn lại; bấm một dòng mở Chi tiết lô; "Xem tất cả việc" mở Follow-up; phím Esc đóng). Song ngữ VI/EN.
- 10 trang laptop (`Main BangLo ChiTietLo YeuCauMoi DanhBa FollowUp Case GopY Report CongThuc`): CSS chung thêm hiệu ứng rung khi rê chuột/khi mở danh sách (`.hb:hover svg`, keyframes `ring2`).
- Chưa làm cho điện thoại (`Phone.dc.html` và các trang P*): làm cùng đợt góp ý của team.
