# SPEC-CW09 — Thiết kế Control Tower Workspace bản test (chốt 2026-12-02)

Tài liệu này mô tả giao diện đã được user chốt trên canvas Claude Design, để Codex dựng lại thành web tĩnh chạy trên GitHub Pages. Nguồn gốc là các file `SPEC-CW09-mockup-*.dc.html` nằm cùng thư mục. Chỗ nào tài liệu này và file mockup nói khác nhau thì làm theo file mockup, vì đó là thứ user đã bấm thử và đồng ý.

## 1. Bản test này là gì

- Web cho team CX, Pricing, Sales và Manager bấm thử toàn bộ giao diện và luồng làm việc trước khi dựng hạ tầng thật.
- Không đăng nhập, không gọi SharePoint, không gọi Microsoft Graph. Dữ liệu đọc từ một file mẫu trong repo; mọi thay đổi người test làm chỉ lưu trong trình duyệt của chính họ.
- Dữ liệu mẫu chỉ dùng tên giả. Repo là công khai, nên tuyệt đối không đưa tên khách, số lô, email hay số điện thoại thật vào repo.
- Trên cùng mọi trang có một dải mỏng "Bản test – dữ liệu giả" / "Test build – sample data", kèm hai nút: "Đặt lại dữ liệu mẫu" (xoá dữ liệu đã lưu trong trình duyệt) và "Xuất góp ý" (tải về một file JSON gồm những gì người test đã sửa, để gửi lại cho user).
- Sau khi team đồng ý giao diện, bước sau mới bật đăng nhập Microsoft và nối SharePoint. Vì vậy mọi chỗ đọc/ghi dữ liệu phải đi qua một lớp trung gian duy nhất, để sau này chỉ thay lớp đó mà không sửa giao diện.

## 2. Cách đọc file mockup `.dc.html`

Mỗi file là một trang hoặc một thành phần, gồm ba phần:

- `<helmet>`: CSS dùng chung (giống nhau ở mọi trang laptop và điện thoại). Bản gốc riêng nằm ở `SPEC-CW09-src-helmet.html`.
- Phần HTML sau `</helmet>`: bố cục. `{{ten}}` là chỗ điền giá trị từ logic; `<sc-for list="{{ds}}" as="x">` là vòng lặp; `<sc-if value="{{dk}}">` là hiện/ẩn theo điều kiện; `<dc-import name="Header" ...>` là nhúng thành phần con (file `SPEC-CW09-mockup-Header.dc.html`), thuộc tính kiểu `on-change="{{fn}}"` là truyền hàm cho con.
- `<script type="text/x-dc">`: lớp `Component` với `renderVals()` trả về mọi giá trị và hàm cho bố cục; `this.setState()` đổi trạng thái rồi vẽ lại. Đây là logic tương tác thật đã được bấm thử, có thể chép hoặc viết lại.
- Đoạn mixin chung (đổi ngôn ngữ, thông báo, thanh tab, tooltip) nằm ở `SPEC-CW09-src-mix.js`. Dữ liệu mẫu và các bảng tra (loại hình, trạng thái, bước, bài học) nằm ở `SPEC-CW09-src-data.js`. Nội dung tooltip giải thích hai ngôn ngữ nằm ở `SPEC-CW09-src-tooltips.js`.
- `SPEC-CW09-mockup-canvas.json` cho biết vị trí và kích thước từng khung trên canvas (laptop 1440 px, điện thoại 390 × 844 px).

Công nghệ dựng lại là quyền của Codex. Yêu cầu duy nhất: kết quả trông và chuyển động như mockup, chạy được dưới dạng web tĩnh trên GitHub Pages.

## 3. Danh sách trang

| File mockup | Trang trên web | Ghi chú |
|---|---|---|
| Main | Dashboard | Tiến trình lô, Việc sắp hạn, Sắp đi / sắp đến (lô nhiều chặng hiện từng chặng), bản đồ địa cầu và phẳng, Theo loại hình (3 ô số + top khách), Hoạt động, Tra nhanh kg tính cước |
| BangLo | Lô hàng | 8 loại hình, lọc, bảng, menu ⋯, Xuất Excel, Nhập từ Excel |
| ChiTietLo | Chi tiết lô | 5 tab: Tổng quan · Mốc & hành trình · Chứng từ & giao hàng · Chi phí & Debit Note · Nhật ký |
| YeuCauMoi | Yêu cầu mới | Thanh bước dính trên cùng, bấm là cuộn tới phần đó; hộp WIN kiểm số JOB |
| DanhBa | Danh bạ | 7 loại đầu mối; khách có 3 tab: Thông tin · File của khách · Lô liên quan; hãng vận chuyển có link tra cứu |
| FollowUp | Follow-up | Kéo thả thẻ giữa cột, nút ←, Hoàn tác trong 6 giây |
| Case | Case · Bài học | Thư viện bài học, thẻ ngữ cảnh, 3 tab: Nội dung · Gắn vào lô · Duyệt |
| GopY | Góp ý | Form có hashtag, ảnh chụp màn hình |
| Report | Quản trị | 3 tab: Báo cáo · Mẫu mốc · Người dùng & quyền, kèm nút sang Công thức giá |
| CongThuc | Công thức giá | Bảng tính kiểu Excel, gán ô cho web, Lịch sử phiên bản |
| Phone, PBangLo, PChiTiet, PYeuCau, PDanhBa, PFollowUp, PCase, PReport, PCongThuc | Bản điện thoại | Cùng chức năng, rút gọn, thanh điều hướng dưới đáy (PhoneNav) |
| Header, Globe, Dropdown, ActionMenu, PhoneField, Upload, PhoneNav | Thành phần dùng chung | Dùng lại ở mọi trang |
| Components | Trang bộ thành phần | Không cần đưa lên web; dùng làm bảng tra màu, chữ, chuyển động |

Ở bản điện thoại, `PChiTiet` còn dùng ảnh tuyến bay tĩnh; khi dựng lại thì thay bằng thành phần bản đồ như trang laptop.

## 4. Quy tắc giao diện bắt buộc

1. **Song ngữ VI/EN cho mọi chữ của hệ thống**: trang, thành phần, thông báo, tooltip, nút, placeholder, aria-label. Không trộn hai ngôn ngữ trên cùng màn hình. Nội dung người dùng gõ (việc kế tiếp, ghi chú, tên khách, nội dung case, giá trị trong danh bạ) không bao giờ dịch. Nút VI/EN nằm trên thanh trên cùng; lựa chọn được nhớ và đồng bộ giữa các trang.
2. **Tab nằm sát nội dung nó đổi**, không đặt xa ở góc phải màn hình, để người dùng không phải kéo chuột xa. Thanh tab có khối tím trượt theo tab đang chọn, đổi được bằng phím ← →, có số đếm trên tab khi cần. Thanh tab ở trang dài thì dính trên cùng khi cuộn. Chuyển tab trên cùng (giữa các trang) cũng trượt từ vị trí tab cũ sang tab mới.
3. **Chuyển động**: khối hiện lên nhẹ khi mở trang (nối tiếp nhau); thanh trượt dùng đường cong có nảy nhẹ; chuông rung 3 lần rồi dừng, không rung mãi; việc gấp có nhịp đỏ; icon phương tiện đứng yên, chỉ toả màu đỏ / cam / xanh / xám theo độ gấp. Mọi chuyển động tắt khi máy bật chế độ giảm chuyển động.
4. **Màn hình tải**: loader 4 thanh nhảy (mẫu uiverse trong mockup) kèm logo TRUSTANA và chữ "Đang tải…" / "Loading…". Ở bản test hiện tới khi dữ liệu mẫu đọc xong.
5. **Chế độ trình bày**: nút tròn "?" cạnh VI/EN. Bật lên thì mỗi khối có chấm "?" và rê chuột hiện giải thích khối đó (nội dung ở `SPEC-CW09-src-tooltips.js`); tắt thì trang sạch. Mặc định tắt. Nội dung giải thích để trong cùng chỗ với từ điển EN/VI để sau này sửa không cần sửa mã.
6. **Không có chữ tràn**: chữ dài phải xuống dòng hoặc cắt bằng dấu "…", không đè lên nhau, không tràn ra ngoài khung, ở cả tiếng Việt lẫn tiếng Anh.
7. **Danh sách xổ xuống và menu ⋯ luôn nổi trên các khối khác** khi đang mở.
8. **Thanh cuộn mảnh**, tím mờ, nền trong, không có mũi tên, hợp cả nền sáng lẫn nền tối.
9. **Danh sách dài cuộn bên trong khối**, khối kéo dài tới đáy hàng; trang không bị kéo dài vô tận.
10. **Giao diện tối** trên Dashboard bật bằng công tắc trên thanh trên cùng.
11. **Điện thoại**: vùng bấm tối thiểu 44 px, không cuộn ngang, thao tác chính dùng được bằng một tay.

## 5. Dữ liệu mẫu `data/sample.json`

Một file, đọc một lần khi mở web. Gợi ý các nhóm dữ liệu (lấy từ `SPEC-CW09-src-data.js` và phần dữ liệu trong từng trang mockup):

- `shipments`: số JOB, WO, loại hình, khách, tuyến (mảng sân bay/cảng), trạng thái, bước hiện tại, việc kế tiếp, thời gian còn lại, độ gấp, CX phụ trách, ETD, tình hình hiện tại, phạm vi dịch vụ, các chặng (phương tiện, số chuyến hoặc biển số, hãng, số chứng từ).
- `milestoneTemplates`: mốc mẫu theo loại hình, có bước, hạn tính theo ETD/ETA, cần bằng chứng hay không, nguồn (Excel gốc, Admin thêm, mã case), số phiên bản.
- `lessons`: bài học từ case, gồm thẻ ngữ cảnh (loại hình, bước, khách, hãng, nơi), mức độ (Lưu ý / Bắt buộc đọc), trạng thái duyệt, mốc đề xuất.
- `contacts`: 7 loại đầu mối; hãng vận chuyển có mẫu link tra cứu với chỗ trống `{AWB}`, `{BL}`, `{CONT}`, `{PLATE}`.
- `feed`, `cases`, `feedback`, `users`, `roles`, `priceSheet` (ô, công thức, phiên bản), `airports` (toạ độ cho bản đồ).
- Từ điển chữ VI/EN và tooltip có thể để trong file riêng (`i18n`), không bắt buộc nằm trong `sample.json`.

Thay đổi của người test lưu trong trình duyệt theo từng nhóm; "Đặt lại dữ liệu mẫu" xoá hết và đọc lại file.

Quy tắc nghiệp vụ đã chốt, phải giữ đúng:
- Lô đang chạy phải có việc kế tiếp; lô thiếu thì tô đỏ và đếm ở mọi nơi.
- Sửa Mẫu mốc tạo phiên bản mới, chỉ áp cho lô tạo sau đó; lô đang chạy giữ bộ mốc cũ. Từng lô được bỏ qua mốc mẫu và tự thêm mốc riêng; mọi thay đổi ghi vào Nhật ký thay đổi.
- Bài học hiện ở lô khi lô khớp mọi loại thẻ đã chọn (trong một loại, khớp một giá trị là đủ; thẻ Bước không dùng để khớp lô mà để đặt 💡 cạnh mốc của bước đó). Tối đa 3 bài mỗi lô, bài Bắt buộc đọc xếp trước và cần bấm "Đã đọc".
- Chỉ mốc quá hạn chưa tick mới được phép thành nhắc việc gửi ra ngoài (ở bản test chỉ hiện trong web).
- Định dạng số JOB: `^((EX|IM|LO)(HAN|SAN)A|TRAANA)\d{8}$`.
- Kg tính cước: Air chia 6000, Express chia 5000, Sea LCL theo CBM (1 CBM = 1000 kg), lấy số lớn hơn.

## 6. Bản đồ

- File `assets/geo/countries.json`: 177 nước, mỗi phần tử `{n: tên nước, p: [đa giác…]}`, sinh từ `world-atlas` countries-110m (Natural Earth, miền công cộng). Có thể dùng file này hoặc tự sinh lại từ cùng nguồn.
- Hai chế độ: quả cầu kéo xoay và bản đồ phẳng; phóng to bằng con lăn chuột hoặc nút +/−; nút "VN" quay về Việt Nam.
- Việt Nam luôn màu cam; nước có lô màu tím đậm nhạt theo số lô; đường đi màu theo độ gấp; mặc định chỉ hiện đường của lô đang chọn, có nút hiện tất cả; chấm gần nhau gộp lại kèm số; rê chuột hiện lô, bấm để chọn lô.
- Hiệu năng: lớp nước vẽ sẵn vào bộ nhớ đệm, giới hạn 30 khung hình/giây, dừng vẽ khi bản đồ không nằm trên màn hình. Trang Dashboard không được giật khi cuộn.

## 7. Sau bản test (ngoài phạm vi CW-09, chỉ để chừa chỗ)

Đăng nhập Microsoft bằng app "Control Tower Workspace" đã đăng ký; đọc/ghi SharePoint site AOG cho lô, danh bạ, mốc, bài học, công thức; gửi tin WhatsApp; tạo thư mục lô; nối số JOB với SMS. Không làm ở CW-09.
