# tests/ref — ảnh chuẩn chụp từ artifact (claude)

Chụp lại ngày 2026-12-03 tối từ artifact canvas "Control Tower – Dashboard mockup" (đúng các file trong `ui/`, 24 file sau khi bỏ 3 trang điện thoại), bằng trình xem artifact thật chạy trong phiên của claude. Ảnh chuẩn là chế độ sáng.

- `Main_laptop_{vi|en}.png`: trang Dashboard laptop, khung rộng 1440 px, chụp hết chiều dài trang.
- `Phone_{vi|en}.png`: trang Dashboard điện thoại, khung 390 × 844 px.
- `*.html`: bản DOM đã dựng của chính khung đó trên artifact (đã bỏ script, canvas đổi thành ảnh). Dùng để so cấu trúc/chữ khi cần.
- `fonts-test.css`: font Montserrat/Quicksand (latin + vietnamese) nhúng sẵn. Lúc chụp ảnh chuẩn, phiên của claude không tải được Google Fonts nên đã chèn file này. Khi chụp web để so, chèn đúng file này vào trang (và chặn mạng ngoài) để hai bên dùng cùng font.

Cách chụp web để so (bắt buộc giống cách chụp ảnh chuẩn):
1. Chromium, `reducedMotion: 'reduce'`, khung 1440 × 900 (laptop) hoặc 390 × 844 (điện thoại), ngôn ngữ đặt qua `localStorage['ct-lang']`.
2. Chặn mọi yêu cầu ra ngoài repo, chèn `fonts-test.css`, chờ dữ liệu tải xong.
3. Laptop chụp `fullPage`; điện thoại chụp đúng khung 390 × 844 (không cuộn).
4. Che (bỏ qua khi so) vùng bản đồ: trong ảnh chuẩn, lớp đất liền của quả cầu không tải được trong phiên chụp nên chỉ có lưới.
5. Đồng hồ (giờ VN/ORD), "còn lại" đếm ngược và giờ trong ô Hoạt động phụ thuộc thời điểm: che các ô này hoặc cố định đồng hồ trang (`Date`) về 2026-12-03 14:42 Asia/Saigon như lúc chụp.

Cách so chuẩn (claude chốt lại 2026-12-03, CW-12): mở `tests/ref/<tên>.html` và trang web trong CÙNG một trình duyệt, cùng khung, cùng font `fonts-test.css`, chụp cả hai rồi so với nhau. Không so web với file PNG ở đây: PNG được dựng bằng Chromium trên Linux, Chrome trên Windows vẽ font khác nên lệch 9–13 % dù DOM giống hệt. PNG chỉ để người xem bằng mắt.

Ngưỡng đạt (claude chốt): sau khi che các vùng trên, tỉ lệ điểm ảnh khác nhau ≤ 1,5 % mỗi ảnh, và chiều cao trang laptop lệch ≤ 8 px. Lớn hơn là HỎNG, kèm ảnh khác biệt trong `handoff/shots/`.
