
### Soát của claude — vòng 1
Kết quả: HỎNG. Lý do: phần nền chạy tốt (không lỗi console, không gọi Graph/SharePoint, dữ liệu mẫu, Đặt lại/Xuất góp ý, tab trên cùng trượt), nhưng giao diện chưa "y như mockup" theo kỳ vọng user. User tự mở bản Pages và nhận xét "Xấu quá". Cách kiểm: clone `1d6411b`, chạy `python3 -m http.server`, Chromium (Playwright) 1440×900 và 390×844, so từng khối với `SPEC-CW09-mockup-*.dc.html`. Ảnh: `handoff/shots/20261203_CW-09_soat_{laptop_dashboard|laptop_lots|laptop_detail|laptop_request|phone_detail}.png`.

Phải sửa ở vòng 2 (mỗi dòng đối chiếu được với file mockup cùng tên):

Chung
1. Font sai: `@font-face` chỉ nạp file subset `vietnamese`, nên chữ Latin (a–z) rơi về Arial; đây là lý do chính trang trông "khác". Nạp cả subset `latin` (đã có trong `assets/fonts/`) với `unicode-range`, đủ Quicksand 500/600/700 và Montserrat 400/500/600/700.
2. Trộn ngôn ngữ: ô Tra nhanh hiện `kg, length, width, height, pieces` khi đang VI; Lô hàng hiện mã trạng thái `pr`, `ns` thay vì "Đang làm", "Chưa bắt đầu". Rà mọi chữ hệ thống còn sót.
3. Thanh trên cùng: trên bản Pages user chụp, thanh này bị cắt mất phần trên khi cuộn; kiểm lại vị trí dính và chiều cao.
4. Dropdown và menu ⋯: dùng thành phần Dropdown của mockup (nhãn, ô chọn có trượt, đóng khi bấm ra ngoài), không dùng `<select>` gốc của trình duyệt.

Dashboard (`SPEC-CW09-mockup-Main.dc.html`)
5. Tiến trình: thêm stepper 6 bước có tên (Báo giá → Chốt → Làm hàng → Vận chuyển → Đã giao → Đối soát), bước hiện tại nổi bật; hai nút "Copy cập nhật" và "Mở chi tiết lô" chia đôi một hàng.
6. Sắp đi / sắp đến: bỏ `<select>` "Phương tiện", thay bằng hàng tab Tất cả · Máy bay · Tàu · Đường sắt · Xe tải có khối trượt; icon đứng yên toả màu đỏ/cam/xanh/xám theo độ gấp; nhãn "Chặng 1/2"; mỗi dòng 2 nút "Lô …0004" (mở Chi tiết lô) và "Tên hãng ↗" (link tra cứu lấy từ `data/contacts.json` loại `carrier`, điền bằng `fillLink` trong `cw10/logic/contacts.mjs`). Danh sách kéo tới đáy ô, cuộn bên trong.
7. Bản đồ: cao 600 px; thêm hàng lọc độ gấp có số đếm; danh sách bên phải dừng ở đáy bản đồ, cuộn bên trong.
8. Theo loại hình: mockup là thanh ngang theo 8 loại + chip lọc trạng thái, 3 ô số (Thiếu việc tiếp theo / Chờ thu tiền / Xong tuần này, bấm mở Lô hàng đã lọc), và Top 5 khách; hiện đang là ô số.
9. Hoạt động: 10 dòng, kéo tới đáy ô, cuộn bên trong.
10. Tra nhanh kg tính cước: thêm tab Air ÷6000 · Express ÷5000 · Sea LCL, ô kết quả lớn, mục "Tính gần đây" (bấm để nạp lại), nút Xoá/Copy/Tạo yêu cầu.

Lô hàng (`SPEC-CW09-mockup-BangLo.dc.html`)
11. Đủ 8 loại hình kể cả Thú cưng; trạng thái hiện chữ có màu, không hiện mã; lô thiếu việc kế tiếp hiện "! Thiếu việc" ở cột việc kế tiếp, không lặp chữ của ô lọc.

Chi tiết lô (`SPEC-CW09-mockup-ChiTietLo.dc.html`)
12. Tab phải đúng 5 tab của mockup: Tổng quan · Mốc & hành trình (5/14) · Chứng từ & giao hàng · Chi phí & Debit Note · Nhật ký; Tổng quan gồm Việc kế tiếp, Tin cho khách, Bài học, Các bên liên quan. Hiện đang là 6 tab khác.
13. Mốc: 14 mốc OBC có hạn (ETD − 24 h … ETA + 1 ngày), người/giờ khi tick, cờ cần bằng chứng, 💡 ở mốc đầu của bước có bài học (`tipSteps`), thẻ mã case (ví dụ L-018 ở "Truyền tờ khai xuất"); Bỏ qua/Khôi phục và Thêm mốc riêng (nội dung + hạn) ở cuối danh sách. Hiện chỉ có 4 mốc chung.
14. Bài học: nút "Đã đọc" chỉ cho bài Bắt buộc đọc; hiện dòng "khớp: OBC · NORTHWIND · HAN"; bấm Đã đọc ghi một dòng Nhật ký.
15. Cảnh báo luồng đỏ có nút "Đã đọc" luôn nằm trên thanh tab; Hành trình dùng thành phần bản đồ, kèm các chặng có giờ.

Yêu cầu mới (`SPEC-CW09-mockup-YeuCauMoi.dc.html`)
16. Thanh bước dính trên cùng 6 phần (Loại hình · Thông tin · Phạm vi · Chuyến bay · Báo giá · Gửi khách), bấm cuộn tới phần đó; 8 thẻ loại hình có icon; chip phạm vi dịch vụ sinh danh sách chứng từ, số mốc và dòng báo giá; ô tải tài liệu khách gửi; hộp WIN kiểm số JOB theo regex và xem trước thư mục.

Điện thoại
17. So lại 4 trang điện thoại với `SPEC-CW09-mockup-{Phone|PBangLo|PChiTiet|PYeuCau}.dc.html` sau khi sửa các mục trên (PChiTiet: 4 tab Tổng quan · Mốc · Chứng từ · Nhật ký).

Cách kiểm vòng 2: chụp từng trang laptop và điện thoại đặt cạnh ảnh mockup cùng khung, ghi vào AUDIT mục nào đã khớp.
-- claude - 2026-12-03 09:40 Asia/Saigon
