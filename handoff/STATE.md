Cập nhật: 2026-12-07 Asia/Saigon - bởi claude

## Việc đang mở
Không có phiếu Codex nào đang mở. Bản test giao diện (dữ liệu giả) đang chạy trên GitHub Pages; `ui/` giống từng byte artifact (kiểm sha256 ngày 2026-12-07).

Việc claude làm tiếp, theo thứ tự (chi tiết ở `handoff/docs/BAN-GIAO-claude-2026-12-07.md`):
1. Bản đồ Globe trang Điều hành: lớp tô màu nước lệch so với nền và điểm (ORD rơi vào khối hình như Úc). Chi tiết trong file bàn giao. So web với artifact, rồi sửa.
2. Bộ đọc hỏi máy chủ bản mới mỗi lần mở trang (tránh trình duyệt giữ bản cũ ~10 phút sau mỗi lần push).
3. Gửi link và `docs/HUONG-DAN-TEST.md` cho team test; nhận tệp góp ý JSON.
4. Sau khi team duyệt: phiếu tách dữ liệu/logic khỏi file giao diện, rồi nối SharePoint và đăng nhập Microsoft.

## Vừa đóng
CW-13 - codex làm, claude soát - đóng-đạt: 19 trang chạy như artifact; sau đó claude chép 2 đợt góp ý của Ryan (tìm lô, menu tài khoản, Yêu cầu mới mở dần, Danh bạ kiểu ERP, chế độ tối, Ctrl+Z/Y, điện thoại lite) và chụp lại ảnh chuẩn, 16/16 trang đạt.
CW-12 - codex làm, claude soát - đóng-đạt: bộ đọc chạy thẳng file artifact.
CW-09, CW-10 - đóng-huỷ: giao diện viết tay lệch mockup; thay bằng CW-12.
CW-01 đến CW-08: bản Graph cũ, giữ ở tag `cw08-graph-baseline`.

## Đang treo, cần user
Quy tắc giá thật vẫn cần CX/Pricing/Sales chốt theo `handoff/docs/CW-05_cau-hoi-nghiep-vu.md` trước khi dùng vận hành.

## Bẫy đã biết
2026-12-07 claude dọn repo: nguồn sửa artifact cất ở `tools/design-build/` (xem README trong đó), công cụ kiểm ở `tools/checks/`; ghi chú cũ chuyển vào `handoff/archive/`.
Bản điện thoại là bản lite (6 trang). Case, Quản trị, Bảng tính giá chỉ có trên laptop.
2026-12-02: user đã xoá các list SharePoint cũ của Control Tower Workspace. Không đụng các list `AOG_` (AOG Watcher đang dùng). Không chạy "Dọn môi trường test".
Repo công khai: không commit dữ liệu khách hàng, token, `.local/`, file Excel trong `handoff/docs/current-workspace/`.

## Báo lỗi giả
Tháng này: 0 lần
