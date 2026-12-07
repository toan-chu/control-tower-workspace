# tools/design-build — bộ công cụ sửa artifact Claude Design (claude)

Thư mục này là nguồn để claude sửa giao diện trên artifact Claude Design "Control Tower – Dashboard mockup", rồi mới chép vào `ui/`. Web không dùng thư mục này khi chạy.

- Artifact: slug `3d9db7ba-99c5-49ed-83f5-bfdc6db7f2bd`, link https://claude.ai/artifact/8cJPSssZZ1r5b3q4tn2G1A (riêng của Ryan).
- Bản trong `ui/` phải giống từng byte bản trên artifact. Kiểm bằng cách so sha256 của từng file với `list_files` của artifact.

## Có gì ở đây

| File | Nội dung |
|---|---|
| `src/*.dc.html` | Nguồn của 16 trang (10 laptop, 6 điện thoại). Có 4 chỗ trống: `<!--HELMET-->`, `<!--LOADER-->`, `/*@MIX*/`, `/*@DATA*/`. |
| `helmet.html` | CSS dùng chung mọi trang: lớp nền, thẻ, nút, tab trượt, giải thích (tooltip) chế độ trình bày, màu tối `.th.dk`. |
| `mix.js` | Logic dùng chung chèn vào mọi trang: ngôn ngữ, chế độ trình bày, chế độ tối (`ct-dark`), tab trượt `tabBar`, thông báo nhỏ `toast`, hoàn tác Ctrl+Z / làm lại Ctrl+Y (mỗi trang khai `histKeys()`). |
| `ex.js` | Câu giải thích VI/EN của chế độ trình bày (nút ?). |
| `data.js` | Dữ liệu giả dùng chung (lô, khách). |
| `theme.py` | Đổi mã màu sáng thành `var(--x, mã-cũ)` để có chế độ tối; chế độ sáng giữ nguyên. |
| `make.py` | Ráp nguồn thành file trang, kiểm nhanh logic VI/EN bằng Node. |
| `canvas.json` | Vị trí các bảng vẽ trên canvas artifact (cần khi chụp ảnh chuẩn). |

8 file thành phần không có nguồn ở đây, sửa thẳng bản trong `ui/` rồi đưa lên artifact: `Header`, `Components`, `Upload`, `PhoneField`, `Dropdown`, `ActionMenu`, `Globe`, `PhoneNav`.

## Quy trình một lần sửa

1. Ryan comment trên artifact (hoặc nhắn trong chat).
2. Claude sửa `src/` (hoặc file thành phần trong `ui/` bản sao), chạy `python tools/design-build/make.py <Trang>`; màu mới thì chạy `theme.py` trước.
3. Claude kiểm trên bộ đọc của web: `python -m http.server 8080` tại gốc repo, chép `out/*.dc.html` vào một bản sao `ui/` tạm, mở trang, bấm thử; tooltip thì chạy `tools/checks/tooltip_audit.py`.
4. Đưa lên artifact bằng `publish_files` (mode patch, `as: project/<Tên>.dc.html`), trả lời trong thread comment.
5. Ryan duyệt trên artifact.
6. Chép vào `ui/` (`make.py --out ui` cho trang có nguồn; chép tay file thành phần), chạy đủ test, chụp lại ảnh chuẩn bằng `tools/checks/capture_refs_*.py` (cần skill artifact-emulator), so ảnh `tests/compare.py`.

## Bẫy đã gặp

- Ô nhiều dòng: dùng `<textarea value="{{x}}">`, không đặt `{{x}}` giữa thẻ (trình xem artifact hiện "[object Object]").
- Tooltip chế độ trình bày hiện bên trong khối (`top:44px`), vì thanh dính (sticky) đè lên tooltip đặt phía trên.
- Bộ đọc của Claude Design do Anthropic cập nhật (2026-12-07 đã đổi `dc-runtime.js`). File của ta không đổi; nếu trang trên artifact hiển thị khác web, so lại bằng ảnh chuẩn trước khi sửa.
- Không xoá trang khỏi artifact khi chưa có lệnh; bỏ trang thì xoá cả bảng vẽ trong `canvas.json`.
