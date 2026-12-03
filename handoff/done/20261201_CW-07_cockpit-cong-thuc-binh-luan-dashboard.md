Mã: CW-07
Mạch: CW - Control Tower Workspace
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Thực hiện phiếu CW-07 user cung cấp ngày 2026-12-01: khung tab ngang, cockpit vận hành, bình luận theo lô, công thức giá xếp ô và preset, dashboard quản trị, tiện ích song ngữ/xuất bảng, và xem trước dọn TEST an toàn. Giữ Graph delegated, GitHub Pages, môi trường CTTEST_ và dữ liệu cũ. Không đụng AOG_, không chạy Dọn, không xoá dữ liệu.

## THIẾT KẾ VÀ KIỂM
Product owner: OPS ca ngày/đêm mở cockpit để nhận việc và lô gấp trong một lần nhìn; Pricing cấu hình preset theo dòng có tên và số thử ngay; CX đọc bình luận theo lô; quản trị xem các chỉ số có nguồn. Đầu tiên thêm schema và store, sau đó giao diện, rồi logic tính giá và test. Giá trị nghiệp vụ chưa chốt nằm trong Settings hoặc câu hỏi bàn giao. Playwright hai khung, kiểm Graph TEST thật và ảnh; unit test công thức, giờ, lọc dọn.

## AUDIT
[GIẢ ĐỊNH KỸ THUẬT] Giữ công thức khối cũ để tính báo giá đã lưu; công thức xếp ô là kiểu dữ liệu mới có phiên bản và preset.
Vì sao chọn: Không thay giá đã báo cho khách trong khi Pricing đang thử cách cấu hình mới.
Sai thì làm lại: Chuyển nốt preset cũ và bản lưu cũ bằng phép so kết quả trước khi bỏ kiểu khối.

## KẾT QUẢ CW-07

- **A — Khung giao diện:** tab ngang trên laptop, thanh dưới trên điện thoại; tìm nhanh `Ctrl+K`, refresh có trạng thái tải, chuông nhắc việc, tạo yêu cầu, người dùng, đăng xuất, sáng/tối nhớ trên máy. Đồng hồ VN ⇄ sân bay theo lô đang chọn, gợi ý giờ quy đổi ngay dưới ô giờ.
- **B — Cockpit:** lô đang chạy, chuyến sắp bay/đáp, việc sắp hạn theo ngưỡng Settings, hoạt động gần đây theo `ActivityDays` (mẫu 14), tra kg thể tích và múi giờ. Poll khoảng 30 giây chỉ khi tab hiển thị. Đo ở tab đứng yên 65 giây: **3 lượt Graph/phút** trên laptop và điện thoại; thao tác chủ động trong kịch bản CW-07 có thể lên 26 lượt/phút.
- **C — Bình luận:** `CT_Comments`/`CTTEST_Comments`, index `ShipmentCode` và `CreatedAt`; tải riêng bình luận lô bằng `$filter` phía Graph; cockpit tải bình luận gần đây. Dùng `CommentAuthor` vì `Author` là cột hệ thống SharePoint, Graph từ chối tạo lại cột đó (403). Enter gửi, Shift+Enter xuống dòng, tìm được nội dung qua Ctrl+K.
- **D — Công thức:** dòng giá xếp ô, click/chạm hoặc kéo, phép tính và ngoặc, số thử trên ô, lỗi theo dòng, lưu preset mới theo phiên bản. Công thức khối cũ chuyển sang dòng và có test so sánh đúng giá; báo giá cũ giữ bản tính cũ. Chưa chốt quy tắc chọn preset theo khách/tuyến.
- **E — Quản trị:** dashboard theo khoảng ngày cho trạng thái/sản phẩm/trễ hạn, tỉ lệ Win, thời gian báo giá, giá trị lô Win theo tuần/tháng, task/cảnh báo, case/góp ý; ô trống chờ CX Manager. Chỉ email `AdminEmails` vào được.
- **F — Tiện ích:** mẫu VI/EN, Copy/Chia sẻ, xuất Bảng lô theo bộ lọc thành CSV UTF-8 BOM mở bằng Excel. Không dùng thư viện XLSX vì CSV đáp ứng trường hợp xuất bảng và không thêm phụ thuộc tải trang.
- **G — Dọn TEST:** chỉ nhận Title bắt đầu `TEST ` hoặc `TEST MẪU`; `Latest cargo` và `Testco Ltd` không khớp. Xem trước liệt kê thêm file/thư mục TEST ở CT_Documents; dòng giá MẪU có tick riêng, mặc định tắt. **Không chạy Dọn; không xoá list, cột, dòng hay file.**

## KIỂM CHỨNG

- `tests/formulaTiles.test.mjs`: 7/7; `tests/cleanup.test.mjs`: 9/9; `tests/price.test.mjs`: 9/9; `tests/logic.test.mjs`: 12/12; `tests/paste.test.mjs`: 13/13; `node --check js/app.js` đạt.
- Playwright Graph thật TEST: bộ luồng **10/10** đạt trên laptop 1366×768 và điện thoại 390×844; bài poll riêng **2/2** đạt. CW-07 kiểm cockpit, chuông, bình luận/tìm, preset, báo giá, dashboard, CSV và tối. Kịch bản luồng cũ xác minh OBC/AOG Delivered, case thành luật, bằng chứng/POD đúng thư mục Graph, nút ≥44 px và không tràn ngang.
- Đo poll cockpit **laptop**: paint đầu 507 ms, dữ liệu 2556 ms; có cache paint 110 ms, dữ liệu 1445 ms. **Điện thoại**: paint đầu 1040 ms, dữ liệu 2880 ms; có cache paint 106 ms, dữ liệu 1421 ms. Mạng và SharePoint thay đổi theo thời điểm; đây là số trên máy test ngày 2026-12-01.
- Ảnh laptop/điện thoại cho cockpit, dashboard, công thức, tối: `handoff/shots/20261201_CW-07_*`. Test che tên tài khoản và thông báo nổi trong ảnh; không chứa token.

## GIỚI HẠN / CẦN SOÁT NGHIỆP VỤ

- Ngưỡng hạn, thời hạn hoạt động, định nghĩa Win, mốc bắt đầu báo giá, kỳ ghi nhận giá trị và điều kiện áp preset là cấu hình/giả định TEST; 6 câu hỏi nằm trong `handoff/docs/CW-05_cau-hoi-nghiep-vu.md` mục 10–15.
- `RequestStartedAt` đo lúc OPS mở form trong phiên hiện tại. Nếu tải lại trước khi lưu thì mốc này không thể đại diện thời điểm khách gửi request; dashboard hiển thị chưa có dữ liệu cho lô cũ.
- Xuất Excel ở dạng CSV UTF-8 BOM; không có định dạng ô/worksheet như `.xlsx`. Giao diện tối có thể cần chỉnh thêm tương phản theo ý kiến người dùng.

### Soát của claude
Kết quả: ĐẠT để dùng trong môi trường TEST. Phải sửa mục 1 trước khi chạy THẬT hoặc trước khi bấm Dọn.
Cách kiểm: clone commit b7b74e3, Chrome thật 1366×768 và 390×844, đăng nhập/Graph giả lập [RUNTIME UNVERIFIED trên SharePoint thật]. Test node: formulaTiles 7, cleanup 9, price 9, logic 12, paste 13 đều đạt. Đọc bộ tính xếp ô: thuật toán shunting-yard, có ưu tiên phép tính, ngoặc, chặn chia 0, chỉ dùng kết quả dòng trên, không eval. Bình luận, hoạt động và Ctrl+K đều esc() trước khi hiện. Gợi ý giờ đúng: 02/12 09:00 VN hiện "= 18:00 1/12/26 giờ LAX". 7 trang không cuộn ngang ở 390 px, console không lỗi.
Còn mở:
1. [Cao] js/app.js:1672 và :1316 luôn đặt Title "TEST …" cho bình luận và preset công thức, kể cả ở môi trường THẬT. Ở THẬT, bình luận và preset thật sẽ bị coi là dữ liệu thử và bị nút Dọn xoá. Chỉ gắn TEST khi environment === "test".
2. [Trung bình] Trang Công thức giá trên điện thoại: ô phép tính "×" đứng cạnh nút xoá "×" nên đọc thành "× ×"; nút xoá ô nhỏ hơn 44 px; trang dài khoảng 4.100 px. Chưa đạt mục tiêu "trẻ con cũng xếp được" trên điện thoại.
3. [Nhỏ] js/cleanup.js:1 khớp /^TEST\s/i không phân biệt hoa thường, nên Title thật bắt đầu bằng "Test " cũng bị coi là dữ liệu thử. Nên khớp đúng chữ in hoa "TEST ".
4. [Nhỏ] Ô tìm nhanh trên điện thoại thấp hơn 44 px.
-- claude - 2026-12-01 10:50 Asia/Saigon

## HISTORY
### 2026-12-01
Không có công cụ tự đổi model trong phiên này; đề nghị dùng model mạnh nhất với reasoning cao cho cockpit và công thức giá, nhưng tiếp tục triển khai bằng model đang có. CSS và tài liệu sẽ làm sau phần logic.
-- codex - 2026-12-01 Asia/Saigon

Vòng kiểm cuối: `npx playwright test --config playwright.config.mjs --grep-invert 'CW-07: thời gian mở cockpit'` đạt 10/10 trong 3,7 phút; `npx playwright test cw07-poll.spec.mjs --config playwright.config.mjs` đạt 2/2 trong 2,4 phút. Tải dữ liệu trong luồng tổng thể: laptop 1295/1333 ms, điện thoại 896/863 ms (đầu/sau). Đã khôi phục ảnh lịch sử CW-02/CW-04 do phép thử tự ghi đè; chỉ đưa ảnh CW-07 mới vào commit. Không chạy Dọn. Chuyển chờ-soát cho claude.
-- codex - 2026-12-01 Asia/Saigon
