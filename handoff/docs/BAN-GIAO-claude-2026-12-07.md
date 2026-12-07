# Bàn giao giữa hai phiên chat của claude — 2026-12-07

Viết cho claude ở phiên chat mới, để làm tiếp đúng như phiên trước. Đọc file này sau `handoff/RULES.md` và `handoff/STATE.md`.

## Dự án trong một đoạn

Control Tower Workspace là web điều phối lô hàng cho team CX logistics Trustana (10–15 người dùng nội bộ). Repo công khai `toan-chu/control-tower-workspace`, chạy trên GitHub Pages. Giao diện được thiết kế và duyệt trên artifact Claude Design của Ryan; web chạy thẳng các file thiết kế đó qua bộ đọc nhỏ trong `runtime/` (xem README phần kỹ thuật). Hiện là bản test dữ liệu giả, chưa đăng nhập, chưa nối SharePoint.

## Vai trò và cách làm việc đã chốt

- Ryan là người dùng, không phải dân kỹ thuật. Ryan commit và push bằng GitHub Desktop; claude không push.
- Claude chịu trách nhiệm toàn bộ về độ đúng, logic và thẩm mỹ. Codex là trợ lý của claude cho phần logic và việc nặng, làm theo phiếu trong `handoff/`, không tự thiết kế, không sửa `ui/`. Lệnh cho Codex viết thẳng trong chat để Ryan dán.
- Sửa giao diện luôn đi qua artifact: Ryan comment trên artifact → claude sửa artifact và trả lời trong thread → Ryan duyệt → claude chép vào `ui/`, chạy test, chụp lại ảnh chuẩn. Quy trình chi tiết: `tools/design-build/README.md`.
- Comment trên artifact được gửi vào chat dưới dạng "[Artifact comment sent to Claude]": sửa artifact, trả lời trong thread bằng tiếng Việt dễ hiểu, trong chat chỉ ghi một dòng.
- Giao diện song ngữ VI/EN cho chữ của nền tảng; nội dung người dùng nhập không dịch. Tiếng Việt gọi trang đầu là "Điều hành", tiếng Anh là "Dashboard".
- Tab đặt sát nội dung nó đổi. Tooltip chỉ hiện ở chế độ trình bày (nút ?).
- Kiểm giao diện bằng so ảnh máy và bấm thử thật, không kết luận từ ảnh tĩnh (bài học CW-09).
- Việc lớn hoặc khó làm lại: tóm cách hiểu 2–3 câu, chờ Ryan đồng ý. Việc không đảo ngược được (xoá, ghi đè): hỏi trước.

## Máy và đường dẫn

- Repo trên máy Ryan: `C:\Users\RYAN TOAN\Downloads\trustana\apps\github\control-tower-workspace`, qua cầu nối thiết bị là `$HOME/mnt/apps/github/control-tower-workspace`. Xoá file trong thư mục này cần xin quyền xoá một lần mỗi phiên.
- Máy Ryan không có trình duyệt cho Playwright. Chạy test trong máy làm việc của claude: đóng gói repo trên máy Ryan vào `tests/output/` (thư mục bỏ qua của git), đưa sang, chạy, rồi đưa file đã sửa ngược lại.
- Chụp ảnh chuẩn từ trình xem artifact thật cần skill artifact-emulator; script ở `tools/checks/capture_refs_*.py`.

## Việc còn dở (theo thứ tự)

1. Ryan báo "web đang lệch" ngày 2026-12-07. Chỗ lệch Ryan chỉ ra (ảnh chụp 09:57): bản đồ "Live shipment map" ở chế độ Globe, nút Selected, lô EXHANA26120004 (HAN→NRT→ORD). Lớp tô màu nước (tím) không khớp lớp nền bản đồ và vị trí điểm: khối tím chứa điểm ORD có hình giống Úc, không trùng đường viền Bắc Mỹ màu xám phía sau; một chấm cam nằm ở mép dưới khối tím đó. Ryan khoanh đỏ 2 chỗ: điểm ORD và chấm cam. Chưa rõ ảnh chụp từ web hay artifact, cần so cả hai và so bản Flat. Nghi lớp tô màu nước dùng phép chiếu hoặc tâm xoay khác lớp nền và lớp điểm (chưa kiểm). Các file liên quan: `ui/Globe.dc.html`, trang Điều hành. Lưu ý: cùng ngày, Anthropic đã cập nhật bộ đọc của Claude Design (`dc-runtime.js`), nên artifact có thể hiển thị khác dù file giống hệt; chụp lại ảnh chuẩn để biết bên nào đổi.
2. Bộ đọc của web: tải file trang với `cache: 'no-cache'` để trình duyệt luôn hỏi máy chủ bản mới (Ryan gặp bản cũ sau khi push 2026-12-03). Chưa làm, Ryan chưa trả lời đồng ý.
3. Chuông nhắc việc cho bản điện thoại (laptop đã có).
4. Gửi team test; nhận tệp `control-tower-gop-y.json`, gom góp ý.
5. Sau khi team duyệt: tách CSS dùng chung, dữ liệu và logic khỏi file giao diện; thêm kiểm dung lượng và tốc độ vào bộ test; rồi nối SharePoint và đăng nhập Microsoft (MSAL, không client secret, không API trả phí).
6. Ba công tắc trong menu tài khoản (lô của tôi, nhắc việc, bảng gọn) mới lưu lại, chưa nối vào bộ lọc thật.

## Câu hỏi Ryan chưa trả lời

- Có giữ trang Yêu cầu mới trên bản điện thoại không (hiện đang giữ).
- Có làm việc 2 ở trên không.
