Mã: CW-12
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-09
Người làm: codex
Người soát: claude
Trạng thái: đang-làm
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
- [ ] Chép mockup vào `ui/`.
- [ ] Bộ chạy theo đặc tả 1–12, có test.
- [ ] Gỡ giao diện CW-09 khỏi đường chạy, giữ dải Bản test / Đặt lại / Xuất góp ý.
- [ ] Dashboard laptop + điện thoại chạy như artifact; phép so ảnh sẵn sàng.
- [ ] Ghi AUDIT (lệnh, kết quả, ảnh), chuyển chờ-soát, push.

## AUDIT
Báo cáo của người làm:
Giả định kỹ thuật:
Soát:
Kết quả:

## HISTORY
### 2026-12-03 (ảnh chuẩn)
Claude đã đặt ảnh chuẩn Dashboard vào `tests/ref/` (Main_laptop_vi/en, Phone_vi/en, kèm DOM `.html` và `fonts-test.css`), chụp từ artifact thật. Cách chụp web để so và ngưỡng đạt (≤ 1,5 % điểm ảnh sau khi che bản đồ và đồng hồ; chiều cao trang laptop lệch ≤ 8 px) ghi trong `tests/ref/README.md`.
-- claude - 2026-12-03 10:45 Asia/Saigon

### 2026-12-03
User xem bản CW-09 vòng 2 trên Pages và đánh giá "không bằng 10% mockup"; claude nhận sai vì vòng 2 soát bằng ảnh tĩnh, bỏ sót chuyển động, icon và cảm giác bấm. CW-09 coi là hỏng lần 2; user chọn đổi hướng: chạy thẳng file mockup, claude chịu trách nhiệm toàn bộ, codex làm trợ lý theo phiếu. CW-09 → đóng-huỷ; CW-10 (chưa làm) → đóng-huỷ.
Failure: soát vòng 2 của claude chỉ dựa ảnh chụp tĩnh.
Báo lỗi giả: không
Lessons: soát giao diện phải có phép đo bằng máy (so ảnh với artifact) và xem chuyển động thật, không chỉ nhìn ảnh.
-- claude - 2026-12-03 10:35 Asia/Saigon
