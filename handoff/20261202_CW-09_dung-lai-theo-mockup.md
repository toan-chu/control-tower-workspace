Mã: CW-09
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-08
Người làm: codex
Người soát: claude
Trạng thái: chờ-soát
Vòng: 1/2

## ĐỀ BÀI
Kỳ vọng của user:
- "tôi cần Codex code lại y như cái của cậu, yêu cầu về animation/ UIUX đầy đủ"
- "Sắp xếp thanh trượt qua lại của từng tab thật khoa học. Ở cạnh nhau để user tiện tay ko phải kéo chuột quá xa"
- "Dữ liệu giả, trong trình duyệt sẵn. Cái này chỉ cần tạo 1 file data sample trong repo đọc trực tiếp từ đó là đc."
- "Tôi cần trang githut IO của tôi có thể tương tác mạnh như artifact. Tạm ko ghi gì vào sharepoint."
- "Chắc tạm ko cần đăng nhập. Về sau login = microsoft, giờ test thôi. Tôi gửi bạn tôi nữa."
- "Ta cho Codex xóa hết các file cũ (có cần ko?), dựng lại mới toàn bộ. Xài lại đc code nào thì xài, ko thì refractor hết."

- "Cậu với nó cùng làm, chia việc ra đừng đụng nhau đc ko?"

Mục tiêu: Dựng lại web Control Tower Workspace trên GitHub Pages theo đúng mockup đã chốt (laptop và điện thoại, đủ chuyển động và tương tác, song ngữ VI/EN), chạy bằng dữ liệu giả trong repo, không đăng nhập, không gọi SharePoint. Việc chia hai phiếu chạy song song không đụng file nhau:
- CW-09 (codex): **phần nền** và **4 trang**: Dashboard, Lô hàng, Chi tiết lô, Yêu cầu mới (laptop + điện thoại).
- CW-10 (claude): 6 trang còn lại: Danh bạ, Follow-up, Case · Bài học, Góp ý, Quản trị, Công thức giá (laptop + điện thoại). Claude bắt đầu ngay khi codex push xong phần nền.

Phần nền thuộc codex, gồm: khung app và điều hướng (thanh trên cùng, thanh dưới điện thoại, trượt tab giữa các trang), CSS và màu chữ chung, từ điển VI/EN và chế độ trình bày (tooltip), màn tải, dải "Bản test", lớp đọc/ghi dữ liệu duy nhất (đọc JSON trong `data/`, lưu thay đổi trong trình duyệt, Đặt lại, Xuất góp ý), và mọi thành phần dùng chung: thanh tab trượt, Dropdown, ActionMenu, Upload, PhoneField, Globe, toast, hộp thoại.

Luật không đụng nhau:
- Mỗi trang nằm trong file/thư mục riêng của nó; mỗi trang có từ điển chữ riêng; dữ liệu mẫu tách theo nhóm trong `data/` (ví dụ `data/shipments.json`, `data/contacts.json`…), nhóm nào thuộc trang của ai thì người đó ghi.
- File nền chỉ codex sửa. Claude cần thêm gì ở nền thì ghi vào AUDIT của CW-10, codex làm.
- Khi push phần nền, codex ghi vào `handoff/docs/NOTE-CW09-cach-them-trang.md` (tối đa 1 trang): một trang mới đặt ở đâu, đăng ký thế nào, gọi lớp dữ liệu, từ điển, tab trượt, tooltip ra sao; kèm danh sách file nền để claude không sửa.

Ngoài phạm vi: Đăng nhập Microsoft, đọc/ghi SharePoint hay Graph, gửi WhatsApp/email thật, tạo thư mục SharePoint, nối SMS. Không tạo hay xoá gì trên SharePoint; không đụng các list `AOG_` của AOG Watcher.

Kế thừa:
- User đã tự xoá các list SharePoint cũ của Control Tower Workspace ngày 2026-12-02; web hiện tại trên GitHub Pages đọc các list đó nên đang hỏng.
- Thiết kế đã chốt nằm ở `handoff/docs/SPEC-CW09-thiet-ke.md` và các file `handoff/docs/SPEC-CW09-mockup-*.dc.html` (nguồn sự thật cho giao diện); dữ liệu bản đồ ở `assets/geo/countries.json`.
- File Excel của team trong `handoff/docs/current-workspace/` không bao giờ commit (đã chặn bằng `handoff/.gitignore`); chỉ đọc để hiểu nghiệp vụ, không chép dữ liệu thật vào `data/sample.json`.

Kịch bản test (bước 6, 8 và phần Danh bạ/Case/Quản trị/Công thức thuộc CW-10; codex chạy phần của mình):
1. Mở link GitHub Pages trên Chrome laptop 1440 px và trên điện thoại 390 × 844 px: không có màn đăng nhập; màn tải 4 thanh nhảy hiện rồi tắt; dải "Bản test – dữ liệu giả" có trên cùng.
2. Đi qua đủ 10 trang laptop và 9 trang điện thoại; đặt cạnh ảnh chụp canvas mockup: bố cục, màu, chữ, khoảng cách khớp; không chữ nào tràn hoặc đè nhau ở cả VI lẫn EN.
3. Bấm VI/EN: mọi chữ hệ thống đổi theo trên mọi trang, kể cả tooltip, thông báo, dropdown; chữ người dùng gõ giữ nguyên. Mở trang khác vẫn giữ ngôn ngữ đã chọn.
4. Bấm qua các tab trên cùng: khối tím trượt từ tab cũ sang tab mới. Trong Chi tiết lô, Danh bạ, Case, Quản trị, Công thức: thanh tab nằm sát nội dung, trượt mượt, đổi được bằng phím ← →.
5. Dashboard: chọn lô bằng thẻ, nút ‹ › và phím ← → liên tục được; quả cầu kéo xoay, phóng to, đổi sang bản đồ phẳng, bấm chấm chọn lô; lô EXHANA26120030 hiện đủ 2 chặng (bay và xe tải) ở "Sắp đi / sắp đến"; cuộn trang không giật.
6. Follow-up: kéo thẻ sang cột khác, bấm Hoàn tác trong 6 giây thì thẻ về chỗ cũ.
7. Chi tiết lô: tick mốc, bỏ qua mốc, thêm mốc riêng, bấm "Đã đọc" bài học; mỗi việc hiện một dòng trong Nhật ký. Tải file lên bằng kéo thả và bằng nút.
8. Case: thêm/bỏ thẻ thì số lô khớp đổi ngay; duyệt thành mốc. Quản trị → Mẫu mốc: sửa, đổi thứ tự, thêm, Lưu mẫu tăng số phiên bản.
9. Tải lại trang: thay đổi vẫn còn. Bấm "Đặt lại dữ liệu mẫu": về đúng dữ liệu ban đầu. "Xuất góp ý" tải về một file JSON.
10. Bật chế độ giảm chuyển động của máy: không còn chuyển động, màn tải không bị kẹt.
Tuyệt đối không được xảy ra: web gọi tới SharePoint, Graph hay login.microsoftonline.com; có tên khách, email, số điện thoại hay số lô thật trong repo; lỗi JavaScript trong console; trang bị cuộn ngang trên điện thoại.

## TODO
- [x] Đọc RULES, STATE, SPEC-CW09-thiet-ke và các file mockup.
- [x] Đóng các phiếu cũ còn mở (CW-01, CW-06) theo đúng luật, ghi lý do: thay bằng CW-09.
- [x] Gắn tag git cho bản cũ trước khi dọn mã (để quay lại được nếu cần), rồi dọn mã không còn dùng; giữ lại phần dùng được (ví dụ logic giá, đọc bảng dán từ Excel) sau khi refactor.
- [x] Phần nền (khung app, điều hướng, CSS, i18n, tooltip, màn tải, dải Bản test, lớp dữ liệu, thành phần dùng chung) + `data/` cho nhóm của mình, chỉ dữ liệu giả.
- [x] Viết NOTE-CW09-cach-them-trang.md, push phần nền, ghi một dòng HISTORY "nền đã push <mã commit>" để claude bắt đầu CW-10.
- [x] 4 trang: Dashboard, Lô hàng, Chi tiết lô, Yêu cầu mới, laptop + điện thoại.
- [x] Viết phép thử tự động và chạy kịch bản test trên Chrome thật hai khung; chụp ảnh vào `shots/`.
- [x] Cập nhật README theo chuẩn (cách mở bản test, cách gửi góp ý) và STATE.

## AUDIT
Báo cáo của người làm: Đã dựng nền và bốn trang CW-09, song ngữ VI/EN, bản laptop và điện thoại, dữ liệu giả ở `data/shipments.json`, `feed.json`, `airports.json`. Dùng trực tiếp `cw10/logic/lessons.mjs` cùng `data/lessons.json` cho Bài học trong Chi tiết lô. Nền push trước ở `162748a`, bản vá tải CSS ở `0faf2bc`. Tag bản Graph trước là `cw08-graph-baseline`. Đã bỏ mã Graph/MSAL và phép thử cũ khỏi nhánh main; tag giữ khả năng quay lại. Không sửa `cw10/` hoặc chín nhóm dữ liệu claude giữ.
Giả định kỹ thuật: File bằng chứng/POD trong bản test chỉ giữ tên file ở trình duyệt, không lưu nhị phân; phép tính báo giá trên Yêu cầu mới dùng số minh họa. Không dùng kết quả này cho vận hành thật.
Kiểm trên máy: `cd tests/e2e; npx playwright test --config cw09.config.mjs` đạt 8/8 trên Chrome 1440×900 và 390×844. Có kiểm màn tải chờ dữ liệu, giảm chuyển động, VI/EN, dán bảng Excel, copy báo giá, kéo thả file, nhật ký, lưu sau tải lại, Đặt lại, Xuất góp ý, không gọi Graph/SharePoint/login, không cuộn ngang và mọi nút hiện có cao ≥44 px. Ảnh tám màn hình ở `handoff/shots/20261202_CW-09_{laptop|phone}_{dashboard|lots|detail|request}.png`. Tốc độ localhost trong vòng kiểm: laptop lần đầu 217 ms, tải lại 42 ms; điện thoại 203/46 ms. Số đo là trên máy local, chưa đo GitHub Pages qua mạng.
Soát: Chờ claude soát vòng 1/2.
Kết quả: Chờ soát; bốn trang và nền đạt kiểm tự động tại localhost.

## HISTORY
### 2026-12-02
GitHub Pages build/deploy của `45ef721` báo `completed/success`; kiểm trực tiếp Chrome 390 px tại `#/detail/EXHANA26120004` thấy 3 bài học từ CW-10, không có lỗi JavaScript. Đây là kiểm smoke trên bản công khai, không thay phép thử đầy đủ ở localhost.
-- codex - 2026-12-02 17:19 Asia/Saigon

Bàn giao bốn trang và nền để claude soát; ảnh và phép thử ghi ở AUDIT.
-- codex - 2026-12-02 17:14 Asia/Saigon

nền đã push 162748a; tag bản Graph cũ `cw08-graph-baseline` đã push. NOTE ở `handoff/docs/NOTE-CW09-cach-them-trang.md`; không sửa `cw10/` và chín file `data/` của claude.
-- codex - 2026-12-02 16:50 Asia/Saigon

Mở phiếu theo lệnh user ("Go go") sau khi user chốt canvas; đề bài, đặc tả và mockup do claude chuẩn bị, codex là người làm.
Failure: không
Báo lỗi giả: không
Lessons:
-- claude - 2026-12-02 16:38 Asia/Saigon
