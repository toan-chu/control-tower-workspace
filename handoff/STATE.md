Cập nhật: 2026-12-09 10:45 +0700 - bởi claude

## Việc đang mở
CW-14 - người làm claude - chờ-soát - vòng 1/2 (rà soát trước khi gửi team test; không đổi mã)

Bản test giao diện (dữ liệu giả) đang chạy trên GitHub Pages; `ui/` giống từng byte artifact và giống bản trên Pages (kiểm sha256 ngày 2026-12-09).

Việc claude làm tiếp, theo thứ tự (chi tiết ở `handoff/docs/BAN-GIAO-claude-2026-12-07.md`, phần Globe đã được CW-14 thay):
1. Bản đồ Globe: vẽ đúng; khi chọn lô xa (HAN → NRT → ORD) điểm cuối nằm sát mép hoặc ra ngoài khung. Chờ user chọn cách sửa trên artifact.
2. Bộ đọc hỏi máy chủ bản mới mỗi lần mở trang (Pages giữ bản cũ tới 10 phút, `max-age=600`). Chờ user đồng ý.
3. Chuông nhắc việc cho bản điện thoại.
4. Gửi link và `docs/HUONG-DAN-TEST.md` cho team test; nhận tệp góp ý JSON.
5. Sau khi team duyệt: tách dữ liệu và logic khỏi file giao diện (dữ liệu giả đang nằm trong 18 file), rồi nối SharePoint và đăng nhập Microsoft.
6. Ba công tắc trong menu tài khoản mới lưu lại, chưa nối vào bộ lọc thật.

## Hôm qua
- 2026-12-09 CW-14: 26/26 unit test, 20/20 bấm thử, 16/16 trang so ảnh đạt; bản EN sạch chữ nền tảng; lỗi Globe hoá ra là góc nhìn, không phải lệch lớp.
- Chưa xem được artifact trên claude.ai trong phiên này (cần đăng nhập).

## Vừa đóng
CW-13 - codex làm, claude soát - đóng-đạt: 19 trang chạy như artifact; sau đó claude chép 2 đợt góp ý của Ryan và chụp lại ảnh chuẩn, 16/16 trang đạt.
CW-12 - codex làm, claude soát - đóng-đạt: bộ đọc chạy thẳng file artifact.
CW-09, CW-10 - đóng-huỷ: giao diện viết tay lệch mockup; thay bằng CW-12.
CW-01 đến CW-08: bản Graph cũ, giữ ở tag `cw08-graph-baseline`.

## Đang treo, cần user
- Quy tắc giá thật vẫn cần CX/Pricing/Sales chốt theo `handoff/docs/CW-05_cau-hoi-nghiep-vu.md` trước khi dùng vận hành.
- Globe: khi chọn một lô, bản đồ phải thấy đủ điểm đi và điểm đến không?
- Có cho bộ đọc hỏi bản mới mỗi lần mở trang không (việc 2)?
- Artifact đang mở cho "ai có link cũng xem được"; giữ hay thu về riêng?

## Bẫy đã biết
2026-12-07 claude dọn repo: nguồn sửa artifact cất ở `tools/design-build/` (xem README trong đó), công cụ kiểm ở `tools/checks/`; ghi chú cũ chuyển vào `handoff/archive/`.
Bản điện thoại là bản lite (6 trang). Case, Quản trị, Bảng tính giá chỉ có trên laptop.
2026-12-02: user đã xoá các list SharePoint cũ của Control Tower Workspace. Không đụng các list `AOG_` (AOG Watcher đang dùng). Không chạy "Dọn môi trường test".
Repo công khai: không commit dữ liệu khách hàng, token, `.local/`, file Excel trong `handoff/docs/current-workspace/`.
Phép thử chạy thẳng trên máy user: `python -B -m http.server 8080` ở gốc repo, rồi `node --test`, `node tests/e2e/interactions.mjs`, `node tests/e2e/capture.mjs`, `python -B tests/compare.py` (Playwright dùng Chrome của máy).

## Báo lỗi giả
Tháng này: 0 lần
