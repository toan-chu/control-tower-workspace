Mã: CW-01
Mạch: CW - Control Tower Workspace
Nối tiếp:
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user: "Dựng web Control Tower Workspace BẢN THẬT cho Trustana, nối thẳng SharePoint qua Microsoft Graph. Chiều nay đem demo với sales, pricing và CX; mọi người sẽ đánh giá cả tốc độ tải lẫn cách làm việc, trên laptop và trên điện thoại."
Mục tiêu: P1 phải cho phép đăng nhập, tạo schema, nạp mẫu, báo giá và theo dõi AOG/NFO/OBC đến Delivered, lưu trên SharePoint. Web chạy trực tiếp trên GitHub Pages và điện thoại.
Ngoài phạm vi: Power Automate và dữ liệu khách hàng thật trong repo. P2 làm sau khi P1 đủ chạy.
Kế thừa:
Kịch bản test: Trên localhost, người dùng đăng nhập, khởi tạo và nạp mẫu. Tạo một OBC và AOG, xử lý đến Delivered cùng bằng chứng/POD; không rò dữ liệu trước token. Trên 390px, các màn hình P1 không tràn ngang. Ghi thời gian tải lần đầu/lần sau và lỗi console.

## TODO
- [x] Dựng phòng bàn giao v2.0, schema và mã web nền.
- [ ] Kiểm thử trình duyệt và sửa lỗi P1.
- [ ] Kiểm thử SharePoint thật và hai lô mẫu.
- [x] Hoàn tất README và ghi kết quả kiểm có thể thực hiện khi chưa có phiên Trustana.

## AUDIT
Báo cáo của người làm: Đã tạo `index.html`, `style.css`, `manifest.json`, `icons/`, `lib/`, `js/`, `tests/`, `LICENSE`, README và phòng bàn giao. `node tests/logic.test.mjs`: 7 phép kiểm đạt, exit 0. `node --check` các module: exit 0. `git diff --check`: exit 0. `python -m http.server 8080`: trang đăng nhập mở được; console lỗi: 0. Chưa push hay commit. Chưa đo được thời gian Graph lần đầu/lần sau, chưa chạy được OBC/AOG đến Delivered và chưa xác nhận 390px sau đăng nhập vì Microsoft đang yêu cầu tài khoản. Tất cả file mới nằm trong các thư mục đã liệt kê, không có `memory/` vì sản phẩm không có tác nhân AI chạy vòng lặp.
Giả định kỹ thuật: Danh sách CT_ chưa tồn tại hoặc có thể được tạo bằng quyền Sites.Manage.All. Cước mẫu chỉ phục vụ kiểm thử, không gửi khách thật.
Soát: Chờ Claude.
Kết quả: KHÔNG ĐO ĐƯỢC — chưa có phiên đăng nhập Trustana để xác nhận Graph thật.

## HISTORY
### 2026-11-30
Failure: Chưa vào được Microsoft vì trình duyệt thử nghiệm chưa có tài khoản đăng nhập.
Báo lỗi giả: không
Lessons: Cần phân biệt kiểm thử mã offline và chạy trọn quy trình trên site AOG.
-- codex

### 2026-12-02
Đóng hành chính theo lệnh user vì CW-09 thay thế toàn bộ giao diện và môi trường chạy. Kết quả của bản cũ được giữ ở tag `cw08-graph-baseline`; trạng thái đóng này không có nghĩa bản Graph cũ còn đang phục vụ.
-- codex - 2026-12-02 17:14 Asia/Saigon
