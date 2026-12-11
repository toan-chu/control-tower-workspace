Mã: CW-14
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-13
Người làm: claude
Người soát: codex
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user: "Review đầy đủ đi, chúng ta cần ready để chờ feedback từ team. Hiện tại tôi đang chưa dựng hạ tầng database (sharepoint), vì cần chốt giao diện làm việc." (user, 2026-12-09)
Mục tiêu: Biết chắc bản test trên GitHub Pages đúng với artifact, chạy được, không lỗi trước khi gửi team; làm rõ lỗi bản đồ Globe user báo ngày 2026-12-07.
Ngoài phạm vi: Không sửa `ui/`, artifact hay mã runtime trong phiếu này; mọi sửa đổi giao diện đi theo quy trình artifact và cần user duyệt.
Kế thừa:
- CW-13 đóng-đạt: 19 trang chạy như artifact, 16/16 trang so ảnh đạt.
- `ui/` phải giống từng byte artifact; kiểm bằng sha256.
Kịch bản test:
- 24 file `ui/*.dc.html` trùng sha256 với `list_files` của artifact; bản trên GitHub Pages trùng bản trong repo.
- Unit test, 20 phép bấm thử và so ảnh 16 trang đều đạt; không lỗi console, không gọi ra ngoài.
- Bật EN: không còn chữ của nền tảng bằng tiếng Việt; chữ tiếng Việt còn lại chỉ là nội dung người dùng nhập.
- Bản đồ Globe, lô EXHANA26120004: chỉ ra được khối tím chứa ORD là nước nào và vì sao trông lệch.

## TODO
- [x] So sha256 `ui/` với artifact và với GitHub Pages.
- [x] Chạy `node --test`, `interactions.mjs`, `capture.mjs`, `compare.py`.
- [x] Quét bản EN trên 10 trang laptop và 6 trang điện thoại.
- [x] Soi Globe: mã, dữ liệu hình nước, bấm thử trên web.

## AUDIT
Báo cáo của người làm:
Lệnh và kết quả (máy Windows của user, 2026-12-09, máy chủ `python -B -m http.server 8080`):

```
sha256 ui/*.dc.html so với list_files artifact (version 1796785773-f831): khớp=24 lệch=0
sha256 ui/*.dc.html, runtime/*.js, index.html so với https://toan-chu.github.io/control-tower-workspace/: lệch=0
curl -sI .../ui/Main.dc.html: Cache-Control: max-age=600
node --test tests/logic.test.mjs tests/runtime.test.mjs: tests 26, pass 26, fail 0
node tests/e2e/interactions.mjs: 20/20 ĐẠT; Console errors: 0; external requests: 0
node tests/e2e/capture.mjs + python -B tests/compare.py: 16/16 PASS (lệch lớn nhất PChiTiet_vi 0.259%, ngưỡng 1.5%)
Quét EN (script tạm, đã xoá): 0 chữ nền tảng tiếng Việt; dòng tiếng Việt còn lại đều là nội dung nhập (ghi chú lô, việc kế tiếp, bài học, case, góp ý, địa chỉ); tràn ngang 0px ở cả 16 trang.
```

Globe (lô EXHANA26120004, HAN → NRT → ORD):
- Không phải lỗi lệch lớp. Rê chuột vào khối tím chứa ORD thì hiện "Hoa Kỳ · 2 lô đi qua" (ảnh `handoff/shots/20261209_CW-14_01_globe-khoi-tim-la-hoa-ky.png`). Khối đó là Alaska cộng phần đất Mỹ nhìn nghiêng sát mép quả cầu; chấm cam ở mép dưới là lô EXHANA26110126 đã tới SEA (Seattle), nằm đúng biên giới Mỹ – Canada. Mảng xám phía sau là Canada (chưa có lô nên tô xám).
- Nguyên nhân trông lệch: khi chọn lô, bản đồ quay tâm về điểm giữa của ba sân bay (vĩ độ 56, kinh độ 142, gần biển Okhotsk). Ba điểm trải hơn nửa vòng Trái Đất nên ORD nằm cách tâm khoảng 73 độ, sát mép; ở mức phóng to mặc định ORD còn ra ngoài khung.
- Đã loại trừ bằng phép thử: (1) dữ liệu hình nước trên web và trên artifact là cùng một file (sha256 `880c00dd…` cả hai bên); (2) cách vẽ phần đất khuất sau quả cầu: vẽ lại bằng cách cắt đúng theo đường chân trời, so 168 góc xoay cho Mỹ, Canada, Nga, chênh nhiều nhất 67 điểm ảnh trên 90.000; (3) bản Phẳng đặt ORD đúng trong nước Mỹ.
- `[RUNTIME UNVERIFIED]` Chưa xem được artifact trên claude.ai (trang bắt đăng nhập; Claude in Chrome không kết nối), nên chưa so trực tiếp với bộ đọc mới của Claude Design. Mã và dữ liệu hai bên giống từng byte.

Phát hiện khác:
- Artifact đang ở chế độ "ai có link cũng xem được" (`read: public`), trong khi `tools/design-build/README.md` ghi "riêng của Ryan". Nội dung là dữ liệu giả.
- `tools/design-build/canvas.json` lệch sha256 với `project/canvas.json` trên artifact (chỉ ảnh hưởng vị trí khi chụp ảnh chuẩn).
- `STATE.md` ghi máy user không có trình duyệt cho Playwright: không còn đúng. Các phép thử dùng Chrome của máy (`channel: 'chrome'`) và chạy được thẳng trên máy user.
- Dữ liệu giả nằm sẵn bên trong 18 file giao diện (số JOB EXHANA26120004 xuất hiện trong 18 file); `logic/` và `data/` chưa nối vào giao diện. Đây là phần việc chính trước khi nối SharePoint.
- Ảnh so sánh chỉ phủ bản VI, chế độ sáng, trạng thái mặc định; EN, tối và trạng thái sau khi bấm chỉ được bấm thử, không so ảnh.

File đổi: thêm file này và ảnh `handoff/shots/20261209_CW-14_01_globe-khoi-tim-la-hoa-ky.png` (thư mục `handoff/shots/` mới tạo theo chuẩn mục 7); `handoff/STATE.md`. Ảnh test sinh ra trong `tests/output/` (git bỏ qua). Lệch so với đề bài: không.
Câu hỏi còn treo cho user: cách sửa Globe (xem STATE); có làm việc `cache: 'no-cache'` không.

-- claude - 2026-12-09 10:40 +0700

Soát:
Kết quả:

## HISTORY
### 2026-12-09
Failure: phiên trước ghi nghi "lớp tô màu nước dùng phép chiếu khác lớp nền"; giả thuyết sai, phép thử so 168 góc xoay bác bỏ.
Báo lỗi giả: không (phiên trước ghi rõ là nghi, chưa kiểm)
Lessons: trước khi sửa lỗi hình, rê chuột hoặc hỏi chính trang xem khối đó là gì; đừng suy ra nguyên nhân từ ảnh tĩnh.
-- claude - 2026-12-09 10:40 +0700
