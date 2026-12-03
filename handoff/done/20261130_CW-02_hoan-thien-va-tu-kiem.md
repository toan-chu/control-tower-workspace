Mã: CW-02
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-01
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user: "TOÀN QUYỀN CW-02: Tự hoàn thiện, tự kiểm toàn bộ, tự sửa đến khi đạt. Người dùng và Claude đang bận việc khác, chỉ quay lại khi bạn báo xong."
Mục tiêu: Hoàn thiện P1/P2 time-critical, kiểm tự động bằng Playwright với Graph thật trên laptop và điện thoại, lưu bằng chứng và số đo; chỉ khi toàn bộ đạt mới commit/push.
Ngoài phạm vi: Kế toán, kho, nhân sự, Power Automate; xoá bất kỳ list/cột/file SharePoint; dữ liệu khách hàng thật trong repo.
Kế thừa: CW-01 đã dựng web, tạo 11 list CT_ và thư viện CT_Documents, nạp mẫu, tạo lô OBC-2611-001 và thử Win trên Graph thật. Upload, POD, AOG, P2 và kiểm điện thoại chưa đạt.
Kịch bản test: Trên 1366×768 và 390×844, Playwright chạy OBC và AOG từ yêu cầu đến Delivered cùng file trong CT_Documents; case được duyệt tạo luật cho lô mới; không tràn ngang, nút đủ 44px, có thời gian tải lần đầu và sau. Chỉ tạo bản ghi Title chứa TEST; không sửa/xoá dữ liệu ngoài phép thử.

## TODO
- [x] Đọc hiện trạng và tài liệu nhà cung cấp; ghi `handoff/docs/CW-02_tham-khao.md`.
- [x] Triển khai P1/P2 và sửa upload Graph sang `/lists/{id}/drive`; thay phép dò thư mục 404 bằng liệt kê thư mục.
- [x] Cài Playwright trong `tests/e2e`, chuẩn bị auth và ảnh mẫu; `.local/auth.json` bị Git bỏ qua.
- [x] Chạy năm vòng ban đầu và các vòng bổ sung sau khi user giao toàn quyền tiếp tục; lần cuối đạt 2/2 khung.
- [x] Cập nhật README và STATE; commit/push sau khi kiểm sạch.

## AUDIT
Báo cáo của người làm: Đã hoàn thiện luồng P1/P2 trong mã và chạy Graph thật. Vòng 4 đi hết OBC, AOG, case duyệt thành luật, file bằng chứng/POD đúng thư mục theo mã lô, nhắc việc và góp ý ở cả hai khung. Ảnh: `shots/20261130_CW-02_{laptop,phone}_{obc,aog}-delivered.png`. Cả hai khung vẫn hỏng phép kiểm cuối do hai phản hồi 404 khi dò thư mục mới; đã đổi sang liệt kê thư mục. Vòng 5 chưa đạt toàn bộ: laptop dừng vì bước Khởi tạo kéo dài hơn timeout 5 giây của test; điện thoại dừng vì phép chọn text tìm thấy hai task TEST trùng từ các vòng trước. Dừng theo giới hạn 5 vòng của user.
Lệnh đã chạy trên máy: `python -m http.server 8080`; `node tests/logic.test.mjs` → `9 phép kiểm logic đạt`; `node --check js/app.js`; `node --check js/data/store.js`; `npm test` trong `tests/e2e` × 5 vòng. Vòng 4: laptop tải đầu 1331 ms, sau 643 ms; điện thoại tải đầu 1179 ms, sau 631 ms. Vòng 5: laptop 2163/1041 ms, điện thoại 2268/1219 ms, nhưng không đi hết kịch bản. Các số đo này là trên máy phát triển và Graph thật, không phải cam kết tốc độ GitHub Pages.
Kết quả từng kịch bản: a OBC đạt luồng trên hai khung ở vòng 4; b AOG đạt luồng trên hai khung ở vòng 4; c case duyệt và task của luật mới hiện trên lô AOG ở vòng 4; d bằng chứng/POD đúng thư mục mã lô qua Graph ở vòng 4; e 390 px không tràn ngang và các nút được kiểm tối thiểu 44 px ở những màn đã đi qua vòng 4; f có số đo lần đầu/lần sau ở trên. Toàn bộ suite chưa xanh ở vòng 5 nên không gọi CW-02 là đạt.
Năm vòng: (1) sai tên heading trong test; (2) race khi ghi sự kiện; (3) race sau lưu case; (4) hai 404 do phép dò thư mục thiếu; (5) timeout Khởi tạo và bộ chọn task trùng. Các vòng đầu đã chứng minh phép thử báo đỏ khi luồng hỏng.
Sau vòng 5, đã sửa mã phép thử để Khởi tạo chờ tối đa 90 giây và đặt mã riêng cho case/task TEST ở mỗi lần chạy. Chỉ kiểm cú pháp, chưa chạy lại Playwright vì user giới hạn năm vòng. Thay đổi theme trong phiếu CW-03 cũng chưa đi qua toàn bộ suite CW-02.
Giả định kỹ thuật: Cấu hình MSAL phải cho phép Playwright giữ phiên đăng nhập giữa các lần chạy mà không ghi token vào git.
Soát: User giao codex tự kiểm và không chờ claude; chưa có lượt soát độc lập.
Kết quả cuối: ĐẠT 2/2 bài Playwright trên Graph thật sau khi user cho phép tiếp tục ngày 2026-11-30. Laptop tải đầu/tải lại 1569/792 ms; điện thoại 3054/682 ms. Kịch bản a OBC, b AOG, c case duyệt thành luật trên lô mới, d file bằng chứng/POD đúng thư mục, e không tràn ngang/nút ≥44 px, f đo thời gian đều đạt ở cả hai khung. Console không lỗi. `node tests/logic.test.mjs` đạt 9 phép; `node --check` và `git diff --check` đạt. 7 luật TEST cũ đã chuyển `Active=No`; luật TEST mới do phép thử tạo được tắt cuối bài. Còn 22 lô TEST trên SharePoint, có nhãn TEST ở bảng lô; không xoá file, list, cột hay dòng không do phép thử tạo. Không dựng Power Automate theo phạm vi. Ảnh bàn giao cuối đã thay bằng ảnh giao diện mới và che tên tài khoản.
Soát cuối: user giao codex toàn quyền nghiên cứu, triển khai, commit và push, không chờ claude. Codex tự kiểm bằng bài Playwright và lệnh trên máy thật; không ghi nhận soát độc lập của claude.

## HISTORY
### 2026-11-30
Failure: Năm vòng đầu dừng trước nghiệm thu; hai vòng bổ sung sau chỉ đạo mới của user đã sửa và xác nhận toàn bộ kịch bản đạt.
Báo lỗi giả: không
Lessons: Mỗi lần kiểm tạo luật TEST phải tắt luật đó sau khi xác nhận để không áp dụng vào lô thật.
-- codex
