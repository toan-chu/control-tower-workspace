Mã: CW-13
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-12
Người làm: codex
Người soát: claude
Trạng thái: đang-làm
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
- "Làm xong ta gửi cho team review (họ nghịch, đọc tooltip để hình dung chức năng) -> team ok thì ta clear dữ liệu test ảo -> nối với sharepoint, để mọi người vào test real lần 2."
- "Claude chịu trách nhiệm toàn bộ. Tôi sẽ trách cậu nếu Codex làm ẩu."

Vai trò: như CW-12. Claude chịu trách nhiệm toàn bộ; codex làm đúng phiếu, không tự thiết kế, không sửa `ui/`.

Mục tiêu: Cả 19 trang (10 laptop, 9 điện thoại) chạy trên web giống artifact như Dashboard ở CW-12, đủ để gửi team bấm thử và đọc tooltip. Kèm hướng dẫn test ngắn cho team.

Ngoài phạm vi: tách dữ liệu/logic khỏi file mockup, SharePoint, đăng nhập (phiếu sau, sau khi team duyệt). Định nghĩa hành vi chuông (giữ như artifact).

Kế thừa:
- CW-12 đạt: bộ chạy `runtime/` chạy thẳng `ui/*.dc.html`; cách so ảnh chuẩn đã chốt lại trong `tests/ref/README.md` (so web với chính DOM chuẩn chụp lại trong cùng trình duyệt).
- Claude đã đặt DOM chuẩn + ảnh xem bằng mắt cho 17 trang còn lại trong `tests/ref/` (tên `<Trang>_laptop_vi.*` cho laptop, `<Trang>_vi.*` cho điện thoại, ví dụ `BangLo_laptop_vi.html`, `PBangLo_vi.html`).
- Lỗi đã biết: bảng `<table>` có `<sc-for>` bên trong (BangLo, Report) hiện trống vì trình duyệt đẩy thẻ lạ ra khỏi bảng khi đọc HTML.

Kịch bản test:
1. Sửa lỗi bảng ở bộ chạy (không sửa `ui/`): bảng Lô hàng và các bảng Quản trị hiện đủ dòng. Thêm phép thử cho trường hợp này vào `tests/runtime.test.mjs`, kèm đối chứng làm hỏng.
2. So ảnh cả 17 trang với `tests/ref/<tên>.html` đúng cách trong `tests/ref/README.md` (cùng trình duyệt, `fonts-test.css`, tắt chuyển động, ẩn dải bản test, che canvas/ô giờ): mỗi trang ≤ 1,5 %; laptop chụp hết trang, điện thoại chụp khung 390 × 844 (PChiTiet khung 390 × 1700). Ghi bảng % từng trang vào AUDIT, ảnh khác biệt vào `handoff/shots/`.
3. Bấm thử, mỗi mục một dòng kết quả trong AUDIT: chuyển qua lại cả 7 tab trên cùng (khối tím trượt); VI/EN và nút "?" giữ khi chuyển trang; Dashboard bấm 3 ô số mở Lô hàng đã lọc; Lô hàng → Chi tiết lô; Chi tiết lô đổi 5 tab, tick mốc, thêm mốc riêng, bấm Đã đọc bài học; Follow-up kéo thả + Hoàn tác; Danh bạ đổi loại và 3 tab; Case thêm/bỏ thẻ, đổi 3 tab, duyệt; Quản trị 3 tab, Mẫu mốc ↑↓ thêm lưu; Quản trị → Công thức giá và quay lại đúng tab; Công thức sửa ô tính lại; Yêu cầu mới thanh 6 bước cuộn tới phần, WIN kiểm số JOB; tải file bằng nút và kéo thả. Điện thoại: thanh dưới đáy đi đủ trang.
4. Dải "Bản test – dữ liệu giả" có ở mọi trang, cùng vị trí, không che nội dung hay thanh dưới đáy điện thoại; Đặt lại và Xuất góp ý chạy.
5. Viết `docs/HUONG-DAN-TEST.md` (tiếng Việt, câu ngắn, cho người không biết kỹ thuật): link mở, cách bật "?" để đọc giải thích, các việc nên thử, cách gửi góp ý (nút Xuất góp ý → gửi file cho user), lưu ý dữ liệu là giả và chỉ lưu trên máy mình.
Tuyệt đối không được xảy ra: sửa `ui/`; tự vẽ lại giao diện; lỗi console; cuộn ngang trên điện thoại; gọi mạng ngoài.

## TODO
- [ ] Sửa bảng trong bộ chạy + phép thử.
- [ ] So ảnh 17 trang, ghi %.
- [ ] Bấm thử theo mục 3, ghi kết quả.
- [ ] Dải bản test đồng nhất.
- [ ] Hướng dẫn test cho team.
- [ ] AUDIT, chờ-soát, push; đóng CW-12 (đóng-đạt, chuyển vào done/, STATE).

## AUDIT
Báo cáo của người làm:
Giả định kỹ thuật:
Soát:
Kết quả:

## HISTORY
### 2026-12-03
Claude mở phiếu sau khi soát CW-12 đạt; DOM chuẩn 17 trang đã đặt trong `tests/ref/`.
-- claude - 2026-12-03 11:30 Asia/Saigon
