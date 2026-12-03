Cập nhật: 2026-12-03 Asia/Saigon - bởi codex

## Việc đang mở
CW-13 - người làm codex (trợ lý), claude chịu trách nhiệm - chờ-soát - vòng 1/2: bộ chạy 19 trang, 17/17 ảnh đạt ≤1,5%, 17/17 nhóm thao tác đạt, hướng dẫn test đã viết. Chờ Claude soát.

## Hôm qua
CW-01 đã có nền web và Graph. CW-02 đã thêm luồng P2, kiểm Playwright trên máy thật, cập nhật README và tài liệu tham khảo.

## Vừa đóng
CW-12 - codex làm, claude soát - đóng-đạt: bộ chạy đọc thẳng mockup và Dashboard laptop/điện thoại. So ảnh theo DOM chuẩn chụp lại cùng trình duyệt: claude đo 0,098–0,644 %, dưới ngưỡng 1,5 %.
CW-09 - đóng-huỷ: giao diện viết lại lệch mockup, hỏng 2 vòng; thay bằng CW-12.
CW-10 - đóng-huỷ: chưa làm giao diện; cw10/ và 9 file data/ giữ lại cho CW-13.
CW-01, CW-06 - codex - đóng-đạt theo lệnh user vì CW-09 thay thế bản Graph và giao diện Công thức cũ; tag `cw08-graph-baseline` giữ bản trước.
CW-08 - codex làm, claude soát - đóng-đạt: Title TEST/THẬT tách đúng, lọc Dọn chỉ "TEST " in hoa, công thức điện thoại thu gọn.
CW-07 - codex làm, claude soát - đóng-đạt cho TEST. AUDIT về Title TEST, công thức điện thoại và lọc dọn được xử lý trong CW-08, đang chờ claude soát.
CW-05 - codex làm, claude soát - đóng-đạt: đủ để Ethan test ở môi trường TEST. Chưa được chạy Dọn TEST trước khi sửa bộ lọc /TEST/i (xem AUDIT CW-05).
CW-02 - codex - đóng-đạt: Playwright Graph thật 2/2 khung; laptop 1569/792 ms, điện thoại 3054/682 ms; 9 phép logic đạt. User giao toàn quyền hoàn thiện và push, không chờ claude.
CW-03 - codex - đóng-đạt: theme SPRING, logo và font lưu tại chỗ; đã kiểm cùng suite CW-02.
CW-04 - codex - đóng-đạt: dán bảng Excel, lưu nguyên văn, copy/bàn giao; 4/4 Playwright Graph thật, 10 phép parser, 11 phép logic; laptop 1420/884 ms, điện thoại 1626/1070 ms.


## Đang treo, cần user
Quy tắc giá thật vẫn cần CX/Pricing/Sales chốt theo `handoff/docs/CW-05_cau-hoi-nghiep-vu.md` trước khi dùng vận hành.

## Bẫy đã biết
2026-12-03 claude dọn repo: `cw10/` → `logic/` (test ở `tests/logic.test.mjs`); xoá `js/`, `css/`, `assets/_goc/`, `handoff/shots/`, bản sao `SPEC-CW09-mockup-*` (nguồn duy nhất là `ui/`), 3 file `data/` không dùng; địa chỉ trang đổi sang tiếng Anh trong `runtime/routes.js` (địa chỉ cũ vẫn mở); test bỏ tiền tố cw13 và ghi ảnh vào `tests/output/`. Xem `handoff/MAP.md`.
2026-12-02: user đã xoá các list SharePoint cũ của Control Tower Workspace; web cũ đọc các list đó nên đang hỏng. Không đụng các list `AOG_` (AOG Watcher đang dùng).
Phiên đăng nhập Playwright nằm trong `.local/auth.json`, không được commit. Lô TEST từ các vòng kiểm CW-02–07 và file bằng chứng/POD TEST còn trên SharePoint; không xoá. Bài kiểm tự tắt luật TEST mới sau khi đạt. TEST mới dùng CTTEST_ và thư viện CTTEST_Documents; nút dọn chỉ được xem trước, chưa chạy.

## Báo lỗi giả
Tháng này: 0 lần
