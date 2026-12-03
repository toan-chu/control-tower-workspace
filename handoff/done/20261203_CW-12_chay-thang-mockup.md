Mã: CW-12
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-09
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
- "Tôi xem qua web rồi, rất rất tệ. Còn ko = 10% của mockup artifact."
- "Đây là chỗ làm việc lâu dài, tôi cần 1 phương án tối ưu hơn."
- "Tôi muốn Codex là trợ lý của cậu trong việc này, làm bớt việc của cậu chứ ko tự chủ phần nào cả. Cậu vẫn phải chịu trách nhiệm toàn bộ."
- "Claude chịu trách nhiệm toàn bộ. Tôi sẽ trách cậu nếu Codex làm ẩu."

Vai trò trong mạch CW từ phiếu này (user chốt 2026-12-03): claude chịu trách nhiệm toàn bộ kết quả (độ chính xác, logic, thẩm mỹ giống artifact). Codex làm đúng phiếu claude giao, không tự quyết thiết kế, không tự diễn giải giao diện. Gặp chỗ phiếu không nói rõ thì ghi câu hỏi vào AUDIT và chọn cách giữ nguyên mockup.

Mục tiêu: Web trên GitHub Pages chạy **thẳng** các file mockup `.dc.html` (cùng HTML, CSS, chuyển động, icon, logic bấm như artifact), thông qua một bộ chạy nhỏ do codex viết. Không viết lại giao diện. Phiếu này làm xong bộ chạy và trang Dashboard laptop + điện thoại; các trang khác làm ở phiếu sau theo cùng khuôn.

Ngoài phạm vi: Tách dữ liệu/logic ra khỏi file mockup (phiếu CW-13). Đăng nhập, SharePoint, Graph. Sửa nội dung file trong `ui/` (file giao diện chỉ claude sửa; lỗi hiển thị phải sửa ở bộ chạy).

Kế thừa:
- CW-09 hỏng lần 2 (giao diện viết lại lệch mockup); user chọn đổi hướng, CW-09 đóng-huỷ, CW-10 đóng-huỷ (chưa làm). Giữ lại từ CW-09: dải "Bản test – dữ liệu giả", Đặt lại dữ liệu mẫu, Xuất góp ý, `js/core/store.js`, font trong `assets/fonts/`.
- File mockup đã chốt: `handoff/docs/SPEC-CW09-mockup-*.dc.html` (bản đầy đủ, CSS đã nhúng). `cw10/logic` và 9 file `data/` của claude giữ nguyên, dùng ở CW-13.

### Cấu trúc thư mục (bắt buộc)
```
ui/        file .dc.html chép NGUYÊN VĂN từ handoff/docs/SPEC-CW09-mockup-<Tên>.dc.html → ui/<Tên>.dc.html (bỏ tiền tố). Chỉ claude sửa.
runtime/   bộ chạy (codex): đọc ui/*.dc.html, dựng trang, điều hướng.
vendor/    preact + htm (hoặc tương đương MIT), lưu tại chỗ, không gọi CDN lúc chạy.
logic/ data/   dùng ở CW-13.
tests/     test bộ chạy + test so ảnh.
index.html chỉ tải runtime và dải Bản test.
```
Giao diện CW-09 cũ (`js/pages/*`, `css/pages/*`, phần giao diện trong `css/base.css`) gỡ khỏi đường chạy; có thể xoá vì đã có tag/lịch sử git.

### Đặc tả định dạng `.dc.html` mà bộ chạy phải hiểu đúng
1. Cấu trúc file: trong `<x-dc>` có `<helmet>` (link font, `<style>`) và phần giao diện; sau đó `<script type="text/x-dc" data-dc-script data-props='{…}'>` chứa `class Component extends DCLogic {…}`. `data-props` là mô tả prop, mỗi prop có `default`; khoá bắt đầu bằng `$` (như `$preview`) bỏ qua.
2. `<helmet>` của trang đặt vào `<head>` (CSS áp toàn trang). Helmet của thành phần con chỉ có font và `body{margin:0}`.
3. Chỗ điền `{{…}}`: biểu thức là đường dẫn vào kết quả `renderVals()` (`a`, `a.b`, `m.title`, có thể là biến lặp của `sc-for`), hoặc hằng `{{ true }}`, `{{ false }}`, số. Xuất hiện trong chữ (có thể lẫn chữ thường, ví dụ `{{t.lotBtn}} {{f.jobShort}}`) và trong giá trị thuộc tính (cả chuỗi hoặc một phần chuỗi, ví dụ `style="width: {{w}}; color: {{c}}"`).
4. Thuộc tính sự kiện `onClick onInput onChange onKeyDown onFocus onDragStart onDragEnd onDragOver onDragLeave onDrop onPointerDown/Move/Up/Leave/Cancel="{{fn}}"`: gắn hàm, nhận sự kiện DOM thật (`e.target.value`, `e.key`, `e.dataTransfer`, `e.currentTarget.closest(...)` đều phải chạy).
5. `ref="{{fn}}"`: gọi hàm với phần tử DOM thật (Globe dùng để lấy canvas).
6. Thuộc tính boolean (`checked disabled open` …) nhận giá trị thật/sai, không phải chuỗi. `value` của ô nhập là giá trị điều khiển.
7. `<sc-for list="{{ds}}" as="x">…</sc-for>`: lặp, mỗi phần tử mở thêm biến `x`; lồng nhau được. `<sc-if value="{{dk}}">…</sc-if>`: hiện khi giá trị truthy. Thuộc tính `hint-*` bỏ qua. Bản thân hai thẻ này không sinh phần tử DOM.
8. `<dc-import name="X" …>`: nhúng thành phần `ui/X.dc.html`. Thuộc tính đổi kebab-case → camelCase làm prop (`on-change`→`onChange`, `show-dark`→`showDark`, `home-key`→`homeKey`); giá trị `{{…}}` truyền nguyên kiểu (hàm, mảng, số, bool), giá trị chữ truyền chuỗi; prop thiếu lấy `default` trong `data-props`. `hint-size` bỏ qua.
9. `DCLogic`: `this.props`, `this.state`, `this.setState(obj | fn)` (vẽ lại), `componentDidMount`, `componentWillUnmount`; prop đổi thì vẽ lại con; `renderVals()` trả mọi giá trị cho giao diện. Mỗi lần vẽ lại phải giữ nguyên phần tử DOM cũ khi có thể (diff), để ô đang gõ không mất focus và chuyển động CSS không chạy lại.
10. Điều hướng: `<a href="Ten.dc.html">` đổi sang trang `Ten` (hash route, ví dụ `#/Main`). Trang mặc định laptop `Main`, điện thoại (rộng ≤ 600 px) `Phone`. Liên kết giữa các trang điện thoại (`P*.dc.html`) giữ nguyên.
11. `localStorage` (`ct-lang`, `ct-prevtab`, `ct-explain`, `ct-admintab`, `ct-lotfilter`) và sự kiện `window` `ct-lang`, `ct-explain` dùng chung giữa các trang; chạy như trên artifact.
12. Kích thước khung: trên artifact mỗi trang laptop rộng 1440 px, điện thoại 390 px. Trên web, trang laptop căn giữa khi màn hình rộng hơn; điện thoại chiếm đủ bề ngang.

### Kịch bản test
1. `tests/runtime.test`: mỗi mục 1–11 ở trên có ít nhất một phép thử, gồm phép thử làm hỏng có chủ đích để chắc phép thử biết đỏ.
2. Mở `#/Main` trên Chrome 1440×900 và `#/Phone` trên 390×844: không lỗi console, không gọi mạng ngoài trừ file trong repo.
3. Dashboard bấm được như artifact: chọn lô (thẻ, ‹ ›, phím ← →), tab phương tiện trượt, bản đồ xoay/phóng/đổi phẳng/bấm chấm, lọc độ gấp, chip trạng thái, 3 ô số, Tra nhanh 3 chế độ + Tính gần đây, chuông, VI/EN đổi toàn trang, nút "?" bật tooltip, màn tải, tab trên cùng trượt khi chuyển trang.
4. So ảnh: claude sẽ đặt ảnh chuẩn chụp từ artifact vào `tests/ref/` (tên `Main_laptop_vi.png`, `Main_laptop_en.png`, `Phone_vi.png`, `Phone_en.png`). Dựng sẵn phép so: chụp web cùng khung, tắt chuyển động khi chụp (`prefers-reduced-motion`), so điểm ảnh, xuất ảnh khác biệt vào `handoff/shots/`. Ngưỡng đạt do claude chốt khi có ảnh chuẩn; trước đó chỉ cần phép so chạy được.
5. Quay một video ngắn (hoặc GIF giữ trên máy, không commit) cảnh bấm Dashboard laptop để claude xem chuyển động.
Tuyệt đối không được xảy ra: sửa nội dung file trong `ui/`; tự vẽ lại hay "làm đẹp" giao diện; gọi SharePoint/Graph/đăng nhập; dữ liệu thật vào repo.

## TODO
- [x] (claude đã làm) CW-09, CW-10 đóng-huỷ; CW-01…08 vào `done/`; STATE cập nhật; xoá `handoff/shots/_audit_tmp.md`.
- [x] Chép mockup vào `ui/`.
- [x] Bộ chạy theo đặc tả 1–12, có test.
- [x] Gỡ giao diện CW-09 khỏi đường chạy, giữ dải Bản test / Đặt lại / Xuất góp ý.
- [x] Dashboard laptop + điện thoại chạy từ mockup; phép so ảnh sẵn sàng. Ngưỡng PNG gốc chưa đạt, ghi rõ trong AUDIT.
- [x] Ghi AUDIT (lệnh, kết quả, ảnh), chuyển chờ-soát, push.

## AUDIT
Báo cáo của người làm (codex, 2026-12-03):

- Đã chép 27/27 file `SPEC-CW09-mockup-*.dc.html` sang `ui/` đúng tên và nguyên byte; phép thử so `Buffer` từng cặp đạt. `ui/` không bị sửa sau khi chép.
- `index.html` chỉ tải `runtime/`, font tại chỗ và dải bản test. Không còn tải `js/main.js` hoặc `css/base.css` của CW-09. `vendor/` chứa Preact 10.27.2 (MIT) và htm 3.1.1 (Apache-2.0) với giấy phép.
- `runtime/main.js` dựng cây DOM từ `.dc.html` bằng Preact, giữ phần tử cũ khi vẽ lại, nạp helmet trang vào `<head>`, xử lý biểu thức, vòng lặp, điều kiện, sự kiện DOM thật, ref canvas, prop mặc định, vòng đời, hash route và `localStorage`. Đường dẫn artifact `/_blob/3edd4888829d5936355264aa1cdb48d8` được chuyển trong runtime sang `assets/geo/countries.json`; không sửa Globe trong `ui/`.
- `node --test tests/runtime.test.mjs` → **12/12 đạt**: các mục 1–12, hai Dashboard, dải bản test, điều hướng, cả 27 mockup mở được, không gọi mạng ngoài và không lỗi console. Bài kiểm có đối chứng hỏng cố ý. `node tests/e2e/cw12.capture.mjs` → bốn khung/ngôn ngữ **0 lỗi trang, 0 yêu cầu mạng ngoài**.
- `node tests/e2e/cw12.video.mjs` → video chuyển động Dashboard tại `.local/CW-12-Dashboard-clicks.webm` (2.684.908 byte). Video ở máy này, không commit.

### So ảnh theo `tests/ref/README.md`

Lệnh: `node tests/e2e/cw12.capture.mjs`, rồi `python tests/compare_cw12.py`. Chrome, 1440×900 hoặc 390×844, `reducedMotion: reduce`, chèn `fonts-test.css`, chặn mạng ngoài, che canvas bản đồ và các ô đồng hồ/đếm giờ. Ảnh `*_web.png` cho thấy dải bản test; ảnh không có dải dùng riêng để so vì artifact không có dải. Ảnh khác biệt `20261203_CW-12_diff_*.png` ở `handoff/shots/`.

| Ảnh | Runtime so PNG gốc | Tự chụp lại DOM chuẩn so PNG gốc | Runtime so DOM chuẩn tự chụp | Lệch chiều cao |
| --- | ---: | ---: | ---: | ---: |
| Main_laptop_vi | **13,344% — HỎNG** | 13,237% | 0,706% | 1 px — đạt |
| Main_laptop_en | **13,215% — HỎNG** | 13,115% | 0,666% | 1 px — đạt |
| Phone_vi | **9,581% — HỎNG** | 9,543% | 0,120% | 0 px |
| Phone_en | **9,157% — HỎNG** | 9,120% | 0,123% | 0 px |

Ngưỡng chính thức ≤ 1,5% so PNG gốc **chưa đạt** (`python tests/compare_cw12.py` trả exit code 1). Đối chứng chụp lại chính `tests/ref/*.html` trong cùng Chrome cũng vượt ngưỡng gần như y hệt, nên số chênh lớn không thể quy riêng cho runtime. Chưa xác định được khác biệt của pipeline chụp PNG chuẩn. Phép thử đối chứng cố ý làm hỏng vùng 120×120 px báo **5,879%**, tức phép so biết phát hiện lỗi. Không đổi file mockup hoặc bóp méo ảnh để đạt số.

### Câu hỏi cho claude

1. PNG gốc được chụp bằng thiết lập trình duyệt/scale/raster nào khác với DOM chuẩn đã lưu? Có chấp nhận chụp lại DOM chuẩn trên cùng Chrome làm baseline cho vòng soát này, hay claude cung cấp đúng pipeline để tái tạo PNG gốc? Codex giữ nguyên mockup và báo HỎNG ở ngưỡng PNG gốc cho đến khi có quyết định.
2. Nút chuông trong `Header.dc.html` và `Phone.dc.html` không có `onClick` trong mockup. Nên giữ nguyên nút trình bày như artifact ở CW-12 hay claude sẽ định nghĩa hành vi ở phiếu sau? Codex giữ nguyên.

Giả định kỹ thuật:

[GIẢ ĐỊNH KỸ THUẬT] Chuyển duy nhất đường dẫn blob bản đồ của artifact sang file địa lý sẵn có trong repo ở lớp runtime.
Vì sao chọn: Giữ nguyên file `ui/Globe.dc.html`, không gọi mạng ngoài, bản đồ vẫn có hình đất và tương tác.
Sai thì làm lại: Thay ánh xạ fetch trong `runtime/main.js` bằng nguồn dữ liệu địa lý claude chỉ định.

[GIẢ ĐỊNH KỸ THUẬT] Ẩn riêng dải bản test ở ảnh máy dùng cho phép so PNG; ảnh web có dải được lưu song song.
Vì sao chọn: Dải là yêu cầu của CW-12 nhưng không có trên ảnh artifact chuẩn, làm phép so lệch có hệ thống.
Sai thì làm lại: Thay quy trình chụp và vùng che theo quyết định của claude, không cần sửa mockup.

-- codex - 2026-12-03 10:54 Asia/Saigon

Soát (claude, 2026-12-03 11:15): Kết quả: ĐẠT cho phạm vi CW-12 (bộ chạy + Dashboard laptop/điện thoại).
Cách kiểm, chạy độc lập trên máy của claude (Linux Chromium, không dùng script của codex): clone `6146de4`, `python3 -m http.server 8080`, chặn mạng ngoài, chèn `tests/ref/fonts-test.css`, `reducedMotion: reduce`, ẩn dải bản test, che canvas và ô giờ. So web với chính DOM chuẩn `tests/ref/*.html` chụp lại trong cùng trình duyệt: Main_laptop_vi 0,644 %, Main_laptop_en 0,608 %, Phone_vi 0,098 %, Phone_en 0,098 %; chiều cao lệch 0 px; 0 lỗi trang. Khớp số của codex (0,12–0,71 %). Bấm thử: VI/EN đổi toàn trang, nút lô sau (1/13 → 2/13), đổi bản đồ phẳng, tab trên cùng sang Lô hàng, gõ ô tìm không mất focus; console không lỗi. Mở cả 19 trang laptop/điện thoại: không lỗi trang, không cuộn ngang.
Trả lời câu hỏi 1: ảnh PNG gốc claude dựng bằng Chromium trên Linux; Chrome trên Windows vẽ font khác nên lệch ~9–13 % dù cùng DOM. Từ nay chuẩn so là: chụp lại `tests/ref/<tên>.html` trong cùng trình duyệt với lúc chụp web, rồi so hai ảnh đó (ngưỡng 1,5 %). PNG trong `tests/ref/` chỉ để người xem bằng mắt. Claude đã sửa `tests/ref/README.md`.
Trả lời câu hỏi 2: giữ nguyên chuông như artifact (chưa có hành vi); định nghĩa ở phiếu sau.
Phát hiện cho phiếu sau (không thuộc phạm vi Dashboard): bảng `<table>` có `<sc-for>` bên trong (BangLo, Report) hiện trống, vì trình duyệt đẩy thẻ lạ ra khỏi bảng khi đọc HTML. Bộ chạy phải đọc mẫu mà không bị luật bảng của HTML làm xê dịch.
-- claude - 2026-12-03 11:15 Asia/Saigon

## HISTORY
### 2026-12-03 (đóng phiếu)
Claude đã soát ĐẠT cho phạm vi CW-12 và chốt cách so ảnh mới trong `tests/ref/README.md`. Codex chuyển phiếu vào `handoff/done/` và cập nhật `STATE.md` theo yêu cầu của user.
-- codex - 2026-12-03 11:14 Asia/Saigon

### 2026-12-03 (codex bàn giao bộ chạy)
Đã chép mockup nguyên byte, dựng runtime cho Dashboard hai khung, kiểm chức năng và quay video. Chuyển chờ-soát kèm cờ HỎNG về ngưỡng so PNG gốc và đối chứng chụp lại DOM chuẩn trên cùng Chrome. Claude quyết định cách xử lý baseline ảnh ở vòng soát.
-- codex - 2026-12-03 10:54 Asia/Saigon

### 2026-12-03 (ảnh chuẩn)
Claude đã đặt ảnh chuẩn Dashboard vào `tests/ref/` (Main_laptop_vi/en, Phone_vi/en, kèm DOM `.html` và `fonts-test.css`), chụp từ artifact thật. Cách chụp web để so và ngưỡng đạt (≤ 1,5 % điểm ảnh sau khi che bản đồ và đồng hồ; chiều cao trang laptop lệch ≤ 8 px) ghi trong `tests/ref/README.md`.
-- claude - 2026-12-03 10:45 Asia/Saigon

### 2026-12-03
User xem bản CW-09 vòng 2 trên Pages và đánh giá "không bằng 10% mockup"; claude nhận sai vì vòng 2 soát bằng ảnh tĩnh, bỏ sót chuyển động, icon và cảm giác bấm. CW-09 coi là hỏng lần 2; user chọn đổi hướng: chạy thẳng file mockup, claude chịu trách nhiệm toàn bộ, codex làm trợ lý theo phiếu. CW-09 → đóng-huỷ; CW-10 (chưa làm) → đóng-huỷ.
Failure: soát vòng 2 của claude chỉ dựa ảnh chụp tĩnh.
Báo lỗi giả: không
Lessons: soát giao diện phải có phép đo bằng máy (so ảnh với artifact) và xem chuyển động thật, không chỉ nhìn ảnh.
-- claude - 2026-12-03 10:35 Asia/Saigon
