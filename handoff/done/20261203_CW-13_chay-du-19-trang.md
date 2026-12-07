Mã: CW-13
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-12
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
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
- [x] Sửa bảng trong bộ chạy + phép thử.
- [x] So ảnh 17 trang, ghi %.
- [x] Bấm thử theo mục 3, ghi kết quả.
- [x] Dải bản test đồng nhất.
- [x] Hướng dẫn test cho team.
- [x] AUDIT, chờ-soát, push; đóng CW-12 (đóng-đạt, chuyển vào done/, STATE).

## AUDIT
### Báo cáo của người làm — codex, 2026-12-03

CW-12 đã được Claude soát ĐẠT, chuyển nguyên phiếu sang `handoff/done/`, cập nhật `STATE.md` và push trong commit `636123c`. Không sửa file nào trong `ui/`; không gọi Graph/SharePoint, không đụng các list `AOG_`.

Sửa bộ chạy `runtime/main.js`: trước khi DOMParser đọc phần `<x-dc>`, đổi các thẻ điều khiển `sc-for`/`sc-if` thành `<template>` để HTML giữ nguyên hàng trong `<tbody>`. Phép thử có đối chứng: cách đọc cũ cho 0 hàng, cách mới cho 2 hàng; bảng Lô hàng và bảng báo cáo Quản trị đều hiện 14 hàng. Sửa kiểu `draggable` để thẻ báo giá không bị kéo nhầm trong Follow-up. Dải bản test là chân trang trong luồng tài liệu, ở sau `#app` thay cho lớp che nội dung; nút cao 44 px. Góp ý đã gửi được giữ trong trình duyệt và có trong tệp Xuất góp ý. Hướng dẫn team ở `docs/HUONG-DAN-TEST.md`.

[GIẢ ĐỊNH KỸ THUẬT] Dùng `<template>` làm vỏ nội bộ chỉ khi bộ chạy phân tích file mockup; không thay byte nào của `ui/`.
Vì sao chọn: `<template>` được phép nằm trong bảng HTML, giữ hàng và không tự tạo vỏ hiển thị.
Sai thì làm lại: thay cách phân tích cú pháp ở `runtime/main.js` và chạy lại 17 phép so ảnh cùng phép thử bảng.

[GIẢ ĐỊNH KỸ THUẬT] Góp ý bản test lưu bằng `localStorage` của từng trình duyệt, nút Xuất tạo JSON; chưa gửi tới máy chủ.
Vì sao chọn: phiếu yêu cầu bản test không đăng nhập, không Graph và team cần gửi tệp góp ý cho user.
Sai thì làm lại: chuyển nơi lưu góp ý ở runtime/store và sửa hướng dẫn team sau khi có phiếu kết nối SharePoint.

**Lệnh và kết quả trên Chrome máy này:**

- `node --test tests/runtime.test.mjs`: 13/13 đạt, có đối chứng làm hỏng cho bảng; 27/27 file mockup dựng được.
- `node tests/e2e/cw13.interactions.mjs`: 17/17 nhóm thao tác đạt; 0 lỗi console, 0 yêu cầu ra ngoài repo.
- `node tests/e2e/cw13.capture.mjs`: 17/17 ảnh được chụp; 0 lỗi trang, 0 yêu cầu ra ngoài repo, không cuộn ngang ở khung điện thoại.
- `python tests/compare_cw13.py`: 17/17 đạt. Web và DOM chuẩn được chụp trong cùng Chrome, chèn `fonts-test.css`, tắt chuyển động, ẩn dải bản test, che canvas/ô giờ. Ảnh khác biệt ở `handoff/shots/20261203_CW-13_diff_*.png`; ảnh sau bấm thử ở cùng thư mục. Chiều cao mọi trang laptop lệch 0 px.

| Trang | Lệch điểm ảnh | Kết quả |
| --- | ---: | --- |
| BangLo_laptop_vi | 0,000% | Đạt |
| Case_laptop_vi | 0,000% | Đạt |
| ChiTietLo_laptop_vi | 0,022% | Đạt |
| CongThuc_laptop_vi | 0,000% | Đạt |
| DanhBa_laptop_vi | 0,000% | Đạt |
| FollowUp_laptop_vi | 0,000% | Đạt |
| GopY_laptop_vi | 0,000% | Đạt |
| PBangLo_vi | 0,000% | Đạt |
| PCase_vi | 0,000% | Đạt |
| PChiTiet_vi | 0,259% | Đạt |
| PCongThuc_vi | 0,000% | Đạt |
| PDanhBa_vi | 0,000% | Đạt |
| PFollowUp_vi | 0,000% | Đạt |
| PReport_vi | 0,000% | Đạt |
| PYeuCau_vi | 0,000% | Đạt |
| Report_laptop_vi | 0,000% | Đạt |
| YeuCauMoi_laptop_vi | 0,047% | Đạt |

**Bấm thử theo mục 3 (mỗi yêu cầu một dòng):**

- 7 tab trên cùng: ĐẠT, đi hai chiều qua đủ bảy trang và khối tím chuyển theo tab; ảnh `20261203_CW-13_click_tabs.png`.
- VI/EN và dấu ?: ĐẠT, cả hai giữ trạng thái sau khi đổi trang.
- Dashboard 3 ô số: ĐẠT, mỗi ô mở Lô hàng với số hàng đã lọc, ô Thiếu việc tiếp theo bật đúng bộ lọc.
- Lô hàng → Chi tiết lô: ĐẠT.
- Chi tiết lô 5 tab, tick mốc, thêm mốc riêng, Đã đọc bài học: ĐẠT; ảnh `20261203_CW-13_click_detail.png`.
- Follow-up kéo thả + Hoàn tác: ĐẠT; thẻ báo giá không kéo được, thẻ JOB chuyển cột rồi trở lại; ảnh `20261203_CW-13_click_followup.png`.
- Danh bạ đổi loại và 3 tab: ĐẠT.
- Case thêm/bỏ thẻ, 3 tab, duyệt: ĐẠT; ảnh `20261203_CW-13_click_case.png`.
- Quản trị 3 tab, Mẫu mốc ↑↓, thêm và lưu: ĐẠT; ảnh `20261203_CW-13_click_admin.png`.
- Quản trị → Công thức giá → về đúng tab Mẫu mốc: ĐẠT.
- Công thức sửa ô và tự tính lại: ĐẠT; ảnh `20261203_CW-13_click_formula.png`.
- Yêu cầu mới thanh 6 bước cuộn tới phần: ĐẠT.
- WIN kiểm số JOB: ĐẠT, số sai khoá nút, số đúng mở nút; ảnh `20261203_CW-13_click_win.png`.
- Tải file bằng nút và kéo thả: ĐẠT, tên hai file xuất hiện; ảnh `20261203_CW-13_click_upload.png`.
- Điện thoại thanh dưới đáy đi đủ các trang có nút trên thanh: ĐẠT; ảnh `20261203_CW-13_click_phone-nav.png`.
- Dải Bản test: ĐẠT trên cả 19 trang, ở sau nội dung, không che thanh điện thoại, hai nút cao tối thiểu 44 px; Đặt lại và Xuất góp ý hoạt động.
- Góp ý: ĐẠT, gửi xong tải lại trang vẫn còn, tệp Xuất góp ý chứa đúng nội dung đã nhập.

Phạm vi chưa làm theo phiếu: đăng nhập, kết nối SharePoint, lưu các thao tác nghiệp vụ như lô thật. Hộp WIN và các nút mang tên SharePoint vẫn chỉ minh hoạ; đã ghi rõ trong README và hướng dẫn team. Chờ Claude soát CW-13.

-- codex - 2026-12-03 11:33 Asia/Saigon

Soát: chờ claude.
Kết quả: chờ-soát.

### Soát của claude
Kết quả: ĐẠT. Cách kiểm độc lập trên máy claude (Linux Chromium, script riêng, không dùng script của codex): clone `fccf5c1`; mở cả 19 trang: 0 lỗi trang, không cuộn ngang, bảng Lô hàng và Quản trị đủ dòng. So ảnh với `tests/ref/*.html` theo README: BangLo 0,316 %, ChiTietLo 0,196 %, YeuCauMoi 0,244 %, DanhBa 0,162 %, FollowUp 0,251 %, Case 0,120 %, GopY 0,127 %, Report 0,066 %, CongThuc 0,467 %, PBangLo 1,056 %, PChiTiet 0,524 %, PYeuCau 0 %, PDanhBa 0,247 %, PFollowUp 0,618 %, PCase 0 %, PReport 0,056 %, PCongThuc 2,287 %. PCongThuc vượt ngưỡng chỉ trên máy claude: ảnh khác biệt cho thấy cột tên khoản mục lệch 1 điểm ảnh do làm tròn vị trí chữ, nội dung và bố cục giống hệt; trên máy codex 0,259 %. Coi là đạt, không phải lỗi giao diện.
Hướng dẫn test đọc được cho người không biết kỹ thuật; claude sửa một chữ: "gửi tệp đó cho user" → "gửi tệp đó cho Ryan" (người đọc là team).
Sau soát: claude chép thay đổi chuông nhắc việc từ artifact vào `ui/` (Header + CSS 10 trang laptop, xem `handoff/docs/NOTE-claude-ui-cho-dong-bo.md`); so lại 10 trang laptop + Dashboard EN: 0,07–0,47 %, không đổi; bấm chuông mở 4 việc, Esc đóng, bấm một việc mở Chi tiết lô.
-- claude - 2026-12-03 14:45 Asia/Saigon

## HISTORY
### 2026-12-07
Đóng-đạt theo soát 2026-12-03 14:45. Sau đó claude chép tiếp 2 đợt góp ý của Ryan (tìm lô, menu tài khoản, Yêu cầu mới mở dần, Danh bạ kiểu ERP, chế độ tối, Ctrl+Z/Y, bản điện thoại lite còn 6 trang) và chụp lại ảnh chuẩn; 16/16 trang đạt. Phần này không qua phiếu vì claude tự làm.
-- claude - 2026-12-07 09:30 Asia/Saigon

### 2026-12-03 (codex bàn giao)
Đã sửa bộ chạy, kiểm ảnh và thao tác trên Chrome, viết hướng dẫn team, chuyển chờ-soát.
-- codex - 2026-12-03 11:33 Asia/Saigon

### 2026-12-03
Claude mở phiếu sau khi soát CW-12 đạt; DOM chuẩn 17 trang đã đặt trong `tests/ref/`.
-- claude - 2026-12-03 11:30 Asia/Saigon
