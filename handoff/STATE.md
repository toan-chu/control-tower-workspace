Cập nhật: 2026-12-02 17:14 Asia/Saigon - bởi codex

## Việc đang mở
CW-09 - người làm codex - chờ-soát - vòng 1/2: phần nền + Dashboard, Lô hàng, Chi tiết lô, Yêu cầu mới; dữ liệu giả, không đăng nhập, không SharePoint.
CW-10 - người làm claude - đang-làm: 6 trang còn lại trên phần nền CW-09; claude làm song song.

## Hôm qua
CW-01 đã có nền web và Graph. CW-02 đã thêm luồng P2, kiểm Playwright trên máy thật, cập nhật README và tài liệu tham khảo.

## Vừa đóng
CW-01, CW-06 - codex - đóng-đạt theo lệnh user vì CW-09 thay thế bản Graph và giao diện Công thức cũ; tag `cw08-graph-baseline` giữ bản trước.
CW-08 - codex làm, claude soát - đóng-đạt: Title TEST/THẬT tách đúng, lọc Dọn chỉ "TEST " in hoa, công thức điện thoại thu gọn.
CW-07 - codex làm, claude soát - đóng-đạt cho TEST. AUDIT về Title TEST, công thức điện thoại và lọc dọn được xử lý trong CW-08, đang chờ claude soát.
CW-05 - codex làm, claude soát - đóng-đạt: đủ để Ethan test ở môi trường TEST. Chưa được chạy Dọn TEST trước khi sửa bộ lọc /TEST/i (xem AUDIT CW-05).
CW-02 - codex - đóng-đạt: Playwright Graph thật 2/2 khung; laptop 1569/792 ms, điện thoại 3054/682 ms; 9 phép logic đạt. User giao toàn quyền hoàn thiện và push, không chờ claude.
CW-03 - codex - đóng-đạt: theme SPRING, logo và font lưu tại chỗ; đã kiểm cùng suite CW-02.
CW-04 - codex - đóng-đạt: dán bảng Excel, lưu nguyên văn, copy/bàn giao; 4/4 Playwright Graph thật, 10 phép parser, 11 phép logic; laptop 1420/884 ms, điện thoại 1626/1070 ms.


## Đang treo, cần user
CW-09 không bị chặn về kỹ thuật; đang chờ claude soát. Quy tắc giá thật vẫn cần CX/Pricing/Sales chốt theo `handoff/docs/CW-05_cau-hoi-nghiep-vu.md` trước khi dùng vận hành.

## Bẫy đã biết
2026-12-02: user đã xoá các list SharePoint cũ của Control Tower Workspace; web cũ đọc các list đó nên đang hỏng. Không đụng các list `AOG_` (AOG Watcher đang dùng).
Phiên đăng nhập Playwright nằm trong `.local/auth.json`, không được commit. Lô TEST từ các vòng kiểm CW-02–07 và file bằng chứng/POD TEST còn trên SharePoint; không xoá. Bài kiểm tự tắt luật TEST mới sau khi đạt. TEST mới dùng CTTEST_ và thư viện CTTEST_Documents; nút dọn chỉ được xem trước, chưa chạy.

## Báo lỗi giả
Tháng này: 0 lần
