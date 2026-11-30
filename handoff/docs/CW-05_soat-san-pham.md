# CW-05 — Soát màn hình theo công việc của OPS

| Màn hình | Ai dùng và việc chính | Điểm gây khó đã thấy | Cách sửa / trạng thái |
|---|---|---|---|
| Đăng nhập | Người được cấp quyền mở ca | Sau redirect có thể mất tham số môi trường | Giữ URL bắt đầu đăng nhập để quay lại đúng `?env=test` hoặc `?env=live`; đã sửa. |
| Bảng lô | OPS tìm lô cần xử lý, lọc Ca đêm | “Yêu cầu mới” từng nằm cả menu và trang | Chỉ còn một nút cam ở topbar, trên điện thoại là nút nổi; đã sửa. |
| Yêu cầu mới | Sales/Pricing nhập dữ liệu, xem và gửi báo giá | Chuyến bị loại từng biến mất không lý do; số AOG/NFO mới là đơn giá | Hiện lý do loại từng chuyến, từng khối tính tiền, kg thực/thể tích/tính cước; đã sửa. |
| Chi tiết lô | OPS làm task, ghi sự kiện, upload và bàn giao | Ô sự kiện tự do dễ gõ sai luật; refresh làm mất bản nháp | Chọn từ Trigger trong Rules, có “Khác”; giữ ô chưa lưu khi làm mới. Khi Delivered, tin khách đổi theo trạng thái mới và ẩn nút đóng lô; đã sửa. |
| Follow-up | Sales/CX hỏi lại khách | Tin nhắc phải tự ghép mã lô | Copy/Chia sẻ tin nhắc lấy dữ liệu lô, vẫn cho OPS sửa ngoài ứng dụng; đã có từ CW-04. |
| Case | CX ghi kinh nghiệm, quản lý duyệt luật | Chưa có danh sách email riêng cho CX Manager | Ghi câu hỏi nghiệp vụ số 2; chưa coi nút duyệt là phân quyền chính thức. |
| Nhắc việc | OPS ca đêm xem việc sát hạn | Từ “nhắc” dễ hiểu lầm có thông báo khi đóng trình duyệt | README nói rõ đây là bảng trong ứng dụng; Teams/email chưa dựng. |
| Góp ý | Mọi vai trò báo lỗi trong buổi thử | Người thử không biết ghi bối cảnh | Hướng dẫn Ethan yêu cầu ghi số nhiệm vụ và ảnh; liên kết Góp ý có trên menu mọi trang. |
| Quản trị | Người có email trong AdminEmails | Khởi tạo từng ở menu chung | Chuyển Khởi tạo, Nạp mẫu, Công thức giá và xem trước dọn TEST vào Quản trị; dọn cần gõ XOA và chưa chạy. |
| Công thức giá | Pricing/Admin cấu hình | JSON thô khó đọc và sửa | Danh sách khối có tên tiếng Việt, kéo đổi thứ tự, ↑/↓ trên điện thoại, xem thử từng khối và lưu phiên bản mới; đã sửa. |

## Quyết định điều hướng và màu sắc

Menu trái trên laptop và menu dưới trên điện thoại chỉ dùng để **đến nơi làm việc**. Hành động bắt đầu lô mới luôn là một nút cam cố định trong topbar hoặc nút nổi trên điện thoại. Cam còn đánh dấu môi trường TEST, cảnh báo chuyến bị loại và viền khối giá; tím là màu điều hướng/chức năng thường. Chuyển động chỉ là nhấn nút và hiện panel ngắn; người bật “giảm chuyển động” không nhận animation.

## Kiểm thực tế

Playwright chạy 1366×768 và 390×844, kiểm không tràn ngang và nút cao ít nhất 44 px ở các màn chính. Ảnh công thức ở `../shots/20261130_CW-05_laptop_formula.png` và `../shots/20261130_CW-05_phone_formula.png`; ảnh lô OBC/AOG sau Delivered ở `../shots/20261130_CW-02_*_delivered.png` được chụp lại trong lần chạy mới. Việc đánh giá nội dung báo giá cuối cùng vẫn cần Pricing/CX chốt các câu hỏi bên trên.
