Mã: CW-10
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-09
Người làm: claude
Người soát: codex
Trạng thái: đóng-huỷ
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
- "tôi cần Codex code lại y như cái của cậu, yêu cầu về animation/ UIUX đầy đủ"
- "Cậu với nó cùng làm, chia việc ra đừng đụng nhau đc ko?"
- "Thả ra đây prompt trước, cho nó chạy phần nó, rồi tôi ok cậu chạy phần cậu."
- "Xong cả 2 thì cậu review?"

Mục tiêu: Dựng 6 trang còn lại theo mockup đã chốt, trên phần nền codex làm ở CW-09: Danh bạ, Follow-up, Case · Bài học, Góp ý, Quản trị (Báo cáo · Mẫu mốc · Người dùng & quyền), Công thức giá; mỗi trang có bản laptop và điện thoại, đủ chuyển động, song ngữ VI/EN, dữ liệu giả.

Ngoài phạm vi: Sửa file nền của CW-09 (cần gì thì ghi AUDIT để codex làm); đăng nhập, SharePoint, Graph; đụng list `AOG_`.

Kế thừa:
- Thiết kế ở `handoff/docs/SPEC-CW09-thiet-ke.md` và `handoff/docs/SPEC-CW09-mockup-*.dc.html`.
- Cách thêm trang theo `handoff/docs/NOTE-CW09-cach-them-trang.md` do codex viết khi push phần nền.
- Bắt đầu khi HISTORY của CW-09 có dòng "nền đã push" và user cho chạy.

Kịch bản test:
1. Mở 6 trang trên Chrome 1440 px và 390 × 844 px; đặt cạnh mockup: bố cục, màu, chữ khớp; không chữ tràn ở VI lẫn EN.
2. Danh bạ: đổi 7 loại đầu mối; khách có 3 tab trượt sát nội dung; hãng vận chuyển thử link tra cứu; gửi file phải tick xác nhận.
3. Follow-up: kéo thẻ sang cột khác, nút ←, Hoàn tác trong 6 giây.
4. Case: thêm/bỏ thẻ thì số lô khớp đổi ngay; duyệt thành bài học, thành mốc, không duyệt; tải bằng chứng.
5. Quản trị: Mẫu mốc sửa, đổi thứ tự, thêm, Lưu mẫu tăng phiên bản; Người dùng đổi vai trò, khoá truy cập; Báo cáo đổi tuần và lọc CX.
6. Công thức: sửa ô, tính lại ngay, gán ô cho web, Lịch sử phiên bản; Góp ý gửi được kèm hashtag và ảnh.
7. Tải lại trang thay đổi vẫn còn; Đặt lại dữ liệu mẫu về ban đầu.
Tuyệt đối không được xảy ra: sửa file nền của codex; gọi SharePoint/Graph/đăng nhập; dữ liệu thật trong repo; lỗi console; cuộn ngang trên điện thoại.

## TODO
- [x] Làm trước phần không phụ thuộc nền (user muốn chạy song song): `cw10/logic` (hàm thuần + 12 phép thử), `cw10/i18n` (chữ VI/EN 6 trang), dữ liệu mẫu nhóm của mình trong `data/`.
- [ ] Chờ CW-09 push phần nền rồi nối giao diện.
- [ ] 6 trang laptop + điện thoại, dữ liệu mẫu nhóm của mình trong `data/`.
- [ ] Chạy kịch bản test, chụp ảnh vào `shots/`, chuyển chờ-soát cho codex.
- [ ] Sau khi cả CW-09 và CW-10 đạt: claude soát tổng thể toàn web so với mockup, ghi ở AUDIT CW-10.

## AUDIT
Báo cáo của người làm:
Giả định kỹ thuật:
Soát:
Kết quả:

## HISTORY
### 2026-12-03 (đóng)
Claude đóng phiếu: đóng-huỷ vì user đổi hướng sang CW-12; logic và dữ liệu trong cw10/, data/ giữ lại để dùng ở CW-13.
-- claude - 2026-12-03 10:40 Asia/Saigon

### 2026-12-02
Mở phiếu theo lệnh user chia việc với codex; chờ phần nền CW-09.
Failure: không
Báo lỗi giả: không
Lessons:
-- claude - 2026-12-02 16:46 Asia/Saigon

User muốn hai bên chạy song song ngay. Claude làm trước phần không đụng nền: `cw10/` (logic thuần, chữ VI/EN, test) và 9 file dữ liệu mẫu trong `data/` (contacts, contact-files, lessons, milestone-templates, users, report, price-sheet, feedback, quotes). Codex không sửa các file này; trang Chi tiết lô của codex dùng `cw10/logic/lessons.mjs` + `data/lessons.json` cho khối Bài học. Email mẫu đổi sang @example.com.
Lệnh: `node --test cw10/tests/cw10.logic.test.mjs` → pass 12, fail 0 (máy ảo trong cloud); đã thử làm hỏng `max = 2` thì 2 phép đỏ.
-- claude - 2026-12-02 17:05 Asia/Saigon
