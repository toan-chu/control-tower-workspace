Mã: CW-05
Mạch: CW - Control Tower Workspace
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Tách TEST/THẬT theo URL và tiền tố list; tạo trang Quản trị có công thức giá dạng khối; sửa các lỗi review sau CW-04; soát giao diện theo vai OPS; viết hướng dẫn Ethan. Dữ liệu khách hàng và token không vào repo. Không chạm list AOG_. Không chạy dọn dữ liệu test.

## KẾ HOẠCH
A. Tách tên list theo môi trường tại store; cache riêng, dải cam TEST, quản trị và xem trước dọn test.
B. Viết test đỏ cho lỗi parser, số tiền, chuyến loại, mã lô, luật sự kiện và giữ form; sửa tại lớp chịu trách nhiệm.
C. Bộ tính công thức JSON theo khối, phiên bản, giải thích; trang quản trị thao tác khối và xem thử.
D. Một nút Yêu cầu mới trên topbar/nút nổi, menu chỉ điều hướng; màu cam có mục đích và chuyển động nhẹ.
E. Hướng dẫn Ethan, câu hỏi nghiệp vụ, Playwright hai khung trên Graph TEST, ảnh, commit/push rồi chờ claude soát.

## AUDIT
[GIẢ ĐỊNH KỸ THUẬT] CTTEST_ dùng cùng schema cột và khóa logic CT_ trong giao diện; store dịch tên tại biên Graph.
Vì sao chọn: Giữ mọi màn hình hiện có cùng một đường dữ liệu và tránh trộn cache.
Sai thì làm lại: Chuyển toàn bộ màn hình sang khóa theo môi trường và di trú cache nếu cấu trúc list TEST cần khác.

[GIẢ ĐỊNH KỸ THUẬT] Người đầu tiên có quyền site trong TEST được khởi tạo và nạp mẫu; thao tác nạp mẫu ghi email của họ vào `CTTEST_Settings.AdminEmails`. THẬT không tự cấp quyền này.
Vì sao chọn: TEST mới chưa có Settings để kiểm danh sách admin, còn THẬT không được cho người mở trang đầu tiên thành admin.
Sai thì làm lại: Provision AdminEmails từ nhóm Entra đã được xác nhận, rồi bỏ bootstrap TEST.

### A — Môi trường TEST/THẬT
Store dịch khóa `CT_` sang `CTTEST_` khi `?env=test` và tách cache/ID theo môi trường; không có tham số cũng là TEST. Dải cam cố định hiển thị sau đăng nhập. Quản trị có khởi tạo, nạp mẫu, công thức và xem trước dọn. Xem trước đã đếm list CTTEST_, dòng bên trong và dòng có TEST ở Title trong list CT_ (không tính CT_Documents). Nút dọn đòi gõ XOA, có kiểm admin ở UI và kiểm môi trường trong store. **Chưa chạy nút dọn; không xoá dữ liệu.** Mọi Title mẫu tạo trong TEST mang cả TEST và MẪU. URL bắt đầu đăng nhập được giữ khi MSAL chuyển hướng.

### B — Lỗi review
Parser từ chối `1,200`, `1.200`, `12,500`; phép kiểm này đã đỏ trước khi sửa. Trigger luật chuẩn hoá hoa/thường và khoảng trắng; phép kiểm này đã đỏ trước khi sửa. AOG/NFO dùng kg tính cước và mức tối thiểu; số trong tin khách dùng `en-US` hai số lẻ; chuyến OBC bị loại được hiện lý do. Mã lô đọc mới từ Graph trước khi lưu, thử lại khi Graph báo trùng; Playwright hai tab cùng lưu không trùng mã. Sự kiện chọn từ Trigger với lựa chọn Khác. Bản nháp ô chi tiết còn sau Làm mới, nhưng tin Delivered đổi theo trạng thái mới. Các mục B ngoài parser/trigger được bổ sung phép kiểm sau khi sửa; không ghi nhận sai là đã có test đỏ trước sửa.

### C — Công thức giá
`CT_PriceFormulas`/`CTTEST_PriceFormulas` lưu JSON, phiên bản, người sửa, giờ sửa và Active. Bộ tính thuần JS hỗ trợ Hằng số, Theo kg, Theo kiện, Theo ngày (gồm/không gồm cuối tuần), Tra bảng, Nhân hệ số, Cộng phần trăm, Nếu… thì… và Làm tròn; không dùng `eval`. Bản mẫu v1 cho OBC giữ tổng cũ; AOG/NFO dùng đơn giá × `max(kg thực, thể tích/6000)` và `MinimumCharge` nếu có. Báo giá lưu `FormulaVersion` và `PriceExplanationJson`. Trang Công thức giá cho thêm/xoá/kéo/↑↓, chọn lô mẫu, thấy từng khối bên phải trên laptop và phía dưới trên điện thoại, rồi lưu phiên bản mới. Những quy tắc cần Pricing/CX chốt ở `docs/CW-05_cau-hoi-nghiep-vu.md` (9 câu).

### D — Soát sản phẩm và giao diện
Menu chỉ điều hướng; một nút cam Yêu cầu mới ở topbar hoặc nút nổi trên điện thoại. Cam còn dùng cho dải TEST, chuyến bị loại và viền khối giá. Animation 160–180 ms và tôn trọng giảm chuyển động. Không còn nút Delivered trên lô đã đóng và không hiện URL POD thô trong lịch sử. Đã soát theo màn tại `docs/CW-05_soat-san-pham.md`; ảnh công thức laptop/điện thoại ở `shots/20261130_CW-05_*_formula.png`.

### E — Hướng dẫn và kiểm
README có link TEST và 10 nhiệm vụ cho Ethan, từng bước bấm gì và thấy gì. `node tests/logic.test.mjs`: 12 đạt; `node tests/paste.test.mjs`: 13 đạt; `node tests/price.test.mjs`: 9 đạt. Playwright Graph thật **8/8** trên 1366×768 và 390×844, gồm hai tab, công thức, dán Excel, OBC/AOG đến Delivered, case thành luật, file đúng thư mục, không tràn ngang. Tải đầu/tải lại trong lần chạy cuối: laptop **1246/1229 ms**, điện thoại **726/779 ms**. Sau chỉnh nhãn công thức, chạy lại bài Quản trị **2/2**. Không thấy lỗi console trong luồng OBC/AOG và không có pageerror ở bài Quản trị. Môi trường THẬT chỉ đọc để kiểm banner; không sửa dòng thật. Còn chờ Claude soát và CX/Pricing trả lời 9 câu nghiệp vụ.

### Soát của claude
Kết quả: ĐẠT cho giai đoạn test với Ethan. Chưa được bấm "Dọn môi trường test" cho tới khi sửa mục 1 dưới đây.
Cách kiểm: clone đúng commit 411d8b7, chạy Chrome thật 1366×768 và 390×844; đăng nhập và Graph được giả lập vì máy ảo của user bị chặn mạng tới Microsoft [RUNTIME UNVERIFIED trên SharePoint thật]. `node tests/logic|paste|price.test.mjs`: 12/13/9 đạt.
Đã xác nhận chạy thật trên giao diện: giá vé `1,200` bị từ chối kèm lời nhắc; dán bảng lỗi không thay form; AOG 100 kg × 180 = 18,000.00 USD trong tin gửi khách; chuyến bay trước giờ ready hiện trong "Chuyến không phù hợp" kèm lý do; OPS khác lưu OBC-2611-001 sau khi trang đã mở thì lô mới nhận OBC-2611-002; sự kiện chọn từ danh sách và hiện cảnh báo; ghi chú bàn giao chưa lưu còn nguyên sau Win; task cần bằng chứng bị khoá; 5 trang ở 390 px không cuộn ngang, không có nút dưới 44 px; console không lỗi.
Còn mở:
1. [Cao, chặn trước khi chạy Dọn] `js/data/store.js` cleanupPreview dùng `/TEST/i` trên Title của list CT_: xoá cả dòng thật có chữ "test" trong tên (ví dụ Latest, Contest, tên khách có "Test"). Cần khớp đúng tiền tố "TEST " ở đầu Title. Cũng chưa dọn file TEST trong CT_Documents và các dòng cấu hình "MẪU" giá giả trong CT_, trong khi user muốn SharePoint sạch sau test.
2. [Trung bình] Ethan không phải admin TEST nên không vào được Quản trị/Công thức giá; cần thêm email vào CTTEST_Settings.AdminEmails nếu muốn cậu ấy thử phần này.
3. [Nhỏ] Tin cập nhật cho khách đang soạn sẽ quay về bản mẫu khi lô đổi giai đoạn; chấp nhận được vì nội dung theo giai đoạn mới.
-- claude - 2026-11-30 16:40 Asia/Saigon

## HISTORY
### 2026-11-30
Giai đoạn A: Môi trường không cho tự đổi model. Đề nghị user chuyển sang model mạnh nhất/reasoning cao cho thiết kế công thức giá và soát nghiệp vụ; tiếp tục bằng model hiện tại theo phiếu.
Giai đoạn B: Đề nghị model gpt-6.2-sol/reasoning medium cho sửa lỗi rõ và test; phiên không cho tự đổi, tiếp tục bằng model hiện tại.
Giai đoạn C: Đề nghị model gpt-6.2-astra/reasoning high cho thiết kế giá và điều kiện nghiệp vụ; phiên không cho tự đổi, tiếp tục bằng model hiện tại.
Giai đoạn D: Đề nghị model gpt-6.2-sol/reasoning medium cho CSS và soát thao tác; phiên không cho tự đổi, tiếp tục bằng model hiện tại.
Giai đoạn E: Đề nghị model gpt-6.2-sol/reasoning low cho README và tổng hợp kiểm; phiên không cho tự đổi, tiếp tục bằng model hiện tại.
Failure: Test Playwright đầu gặp thao tác bấm khi Làm mới còn bận; sau đó phát hiện tin cũ vẫn hiện khi Delivered. Đã sửa UI và thêm chờ đúng trạng thái trong test. Bài kéo khối đầu không hoạt động vì kéo từ nội dung thay vì tay cầm; đã thêm tay cầm và kiểm đạt. Không xoá dữ liệu từ các vòng lỗi.
Lessons: Test môi trường rỗng có thể hiện tải 0 ms sau cache ID vì không có list để fetch; đo tốc độ sau Khởi tạo/Nạp mẫu. Bản nháp chỉ giữ khi lô chưa đổi giai đoạn.
-- codex - 2026-11-30 Asia/Saigon
