Mã: CW-03
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-02
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
User cung cấp `C:\Users\RYAN TOAN\Downloads\trustana\apps\tools\spring` để tham khảo theme và font cho Control Tower, đồng thời hỏi điểm vướng và việc tiếp theo. Áp dụng bộ nhận diện Trustana vào giao diện vận hành, giữ chữ và số dễ đọc trên laptop và điện thoại. Không thay nghiệp vụ hay dữ liệu SharePoint.

## TODO
- [x] Đọc `spring/assets/BRAND.md` và giao diện `spring/src/Landing.html`.
- [x] Đưa logo, font Quicksand/Montserrat và giấy phép font vào repo; không tải font từ CDN.
- [x] Chuyển màu chính sang tím Trustana, nền sáng; cam chỉ là điểm nhấn tĩnh, không dùng làm trạng thái.
- [x] Kiểm giao diện trên laptop và điện thoại; cập nhật README và STATE.

## AUDIT
Báo cáo của người làm: Đã áp dụng logo Trustana và font tự lưu trong `assets/`; nền sáng, tím cho nút/chọn/focus, màu lỗi và trạng thái thành công giữ riêng. Không thay nghiệp vụ hoặc dữ liệu SharePoint. Lệnh kiểm `node --check js/app.js` và `node tests/logic.test.mjs` đạt 9 phép. Browser Edge qua `http://localhost:8080/` với phiên đã đăng nhập: laptop 1366×768 và điện thoại 390×844 đều nạp logo, nhận Montserrat ở thân bài, Quicksand ở tiêu đề, không tràn ngang. Ảnh ở `shots/20261130_CW-03_laptop_dashboard.png`, `shots/20261130_CW-03_phone_dashboard.png`, `shots/20261130_CW-03_phone_login.png` (đã che tên tài khoản trên hai ảnh bảng lô). Đây là kiểm giao diện CW-03, không tính là vòng Playwright CW-02; chưa chạy lại kịch bản nghiệp vụ CW-02.
[GIẢ ĐỊNH KỸ THUẬT] Tiêu đề dùng Quicksand 700; thân bài và số dùng Montserrat 400/700.
Vì sao chọn: `spring/assets/BRAND.md` mô tả đúng vai trò hai font; font được lưu tại chỗ để trang hoạt động độc lập CDN.
Sai thì làm lại: Đổi khai báo `@font-face`, các quy tắc tiêu đề và rà lại độ rộng trên điện thoại.
Soát: User giao codex tự kiểm và không chờ claude; chưa có lượt soát độc lập.
Kết quả: Giao diện CW-03 đạt kiểm nhanh trên hai khung và được kiểm tiếp trong toàn bộ suite CW-02 cuối cùng (2/2 khung đạt). User giao codex toàn quyền hoàn thiện và push, không chờ claude. Không ghi nhận soát độc lập của claude.

## HISTORY
### 2026-11-30
Failure: Chưa có.
Báo lỗi giả: không.
Lessons: Bộ màu trạng thái phải tách khỏi cam brand để OPS không đọc nhầm cảnh báo.
-- codex
