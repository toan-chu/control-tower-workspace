Mã: CW-04
Mạch: CW - Control Tower Workspace
Nối tiếp: CW-02, CW-03
Người làm: codex
Người soát: codex theo chỉ đạo user không chờ claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
User đưa sơ đồ ý tưởng của Manager về ba giai đoạn Báo giá → Làm hàng → Giao/đóng lô, yêu cầu tự nghiên cứu sâu, chủ động phát triển và kiểm. User nhấn mạnh thao tác copy nhanh, vùng ghi tự do và dán bảng trực tiếp từ Excel. Sơ đồ là nguồn ý tưởng; dữ liệu và quy tắc đang chạy trong repo vẫn là nguồn thực thi.

Mục tiêu: OPS nhận yêu cầu từ email/WhatsApp và bảng tính có thể dán nguyên văn để lưu cùng lô; dán nhiều kiện và chuyến OBC cùng lúc; nhận lỗi trước khi thay các dòng form; copy giá/nhắn khách/bàn giao ca trong một thao tác. Giá và cảnh báo vẫn lấy từ CT_Settings/CT_Rules, không thêm con số kinh doanh viết cứng. Giao diện tiếng Việt, form dùng được ở 390 px. Không tạo dịch vụ nền hoặc Power Automate.

## THIẾT KẾ VÀ KẾ HOẠCH
1. Thêm cột `RequestText`, `QuoteMessage` vào CT_Shipments bằng schema bổ sung; trang Khởi tạo chỉ thêm cột thiếu. Lưu nguyên văn yêu cầu và bản tin báo giá mà OPS đã soạn; cho sửa trong chi tiết và ghi lịch sử sửa.
2. Tạo parser thuần JavaScript cho bảng tab từ Excel, có dòng tiêu đề tùy chọn, giờ địa phương `yyyy-MM-dd HH:mm` hoặc `dd/MM/yyyy HH:mm`, số thập phân dấu chấm/phẩy; báo chính xác dòng lỗi; không áp dụng một phần khi có lỗi. Bảng kiện và chuyến dùng cùng vùng dán xem trước và nút áp dụng.
3. Bổ sung copy bảng phương án dạng tab để dán ngược vào Excel, copy yêu cầu gốc, báo giá đã lưu và tóm tắt bàn giao; tin cập nhật khách là textarea sửa được trước khi copy/chia sẻ. Copy/chia sẻ không được ghi là đã gửi.
4. Kiểm parser bằng dữ liệu lỗi và dữ liệu hợp lệ; Playwright qua Graph thật trên 1366×768 và 390×844: dán bảng, lưu yêu cầu/báo giá, copy, đi hết OBC/AOG đến Delivered, xem dữ liệu đã lưu và không tràn ngang. Chỉ tạo Title TEST. Cập nhật README, ảnh, STATE; commit/push nếu đạt.

## QUYẾT ĐỊNH THAM KHẢO
- [CargoWise Forwarding](https://www.cargowise.com/solutions/cargowise-forwarding/) nối báo giá, mốc, chứng từ và cảnh báo trong một luồng. Áp dụng bằng việc copy tóm tắt trực tiếp từ lô, không buộc OPS chuyển màn để ghép thông tin.
- [Magaya Digital Freight Portal](https://www.magaya.com/whats-new-with-the-magaya-digital-freight-portal-warehouse-visibility-invoices-and-more/) phân biệt mốc vận hành và tin hiển thị cho khách. Vì vậy tin nhắn chỉ là bản soạn/copy, không tự ghi nhận là khách đã nhận.
- [MDN paste event](https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event) xác nhận textarea nhận dữ liệu paste và có thể đọc `text/plain` ngay trong sự kiện. Chọn dán vào textarea rồi xem trước, tránh xin quyền đọc clipboard và tránh chạy mã HTML từ Excel.
- [Microsoft Graph batching](https://learn.microsoft.com/en-us/graph/json-batching) giới hạn 20 request/batch và phải kiểm trạng thái từng request. Bảng dán trong CW-04 chỉ đi vào form, không tự ghi hàng loạt lên SharePoint; lô vẫn được lưu qua store hiện có.
- [Salesforce Activity Timeline](https://help.salesforce.com/s/articleView?id=xcloud.customize_records_record_activities_view.htm&language=en_US&type=5) gom task, sự kiện và liên lạc theo bản ghi. Áp dụng ở chi tiết lô: lịch sử sửa có nhãn trường dễ đọc, thông tin gốc và báo giá ở ngay lô, copy tóm tắt bàn giao không cần ghép từ nhiều màn.
- [Odoo CRM Activities](https://www.odoo.com/documentation/20.0/applications/sales/crm/optimize/utilize_activities.html) gắn follow-up và hạn việc vào từng cơ hội, gợi ý việc kế tiếp. Áp dụng ở Follow-up và chi tiết lô: tin nhắc soạn sẵn từ dữ liệu lô, có thể sửa trước khi copy/chia sẻ; việc Win và mốc kế tiếp vẫn theo CT_Rules.
- [Odoo quotation flow](https://www.odoo.com/documentation/18.0/applications/sales/crm/acquire_leads/send_quotes.html) đặt báo giá cạnh cơ hội. Áp dụng ở Yêu cầu mới và chi tiết lô: lưu chính bản tin báo giá OPS chọn và đã sửa, không chỉ lưu con số.

Nhắc tự động khi trình duyệt đã đóng là ý tưởng trong sơ đồ, không thể đảm bảo bằng trang tĩnh hiện tại. Màn Nhắc việc hiện có tiếp tục là nơi OPS xem việc quá hạn; không mô tả nó như Teams/email tự gửi.

## TODO
- [x] Parser bảng và kiểm logic.
- [x] Schema, form, lưu và copy trong giao diện.
- [x] Playwright Graph thật trên hai khung; ảnh kiểm.
- [x] README, STATE, commit/push.

## AUDIT
Báo cáo của người làm: Đã thêm hai cột `RequestText`, `QuoteMessage` vào schema và khởi tạo bổ sung trên SharePoint qua giao diện. Form OBC dán bảng kiện/chuyến, xem trước và chặn áp dụng một phần khi có lỗi; báo giá loại chuyến trái giờ ready/deadline. Yêu cầu gốc, báo giá đã sửa và tin cập nhật có vùng soạn/copy; bảng phương án copy dạng tab; Follow-up và bàn giao có copy nhanh. Lô đã Delivered không mở lại form sửa nghiệp vụ.
[GIẢ ĐỊNH KỸ THUẬT] Excel được copy ra văn bản phân cột bằng tab, mỗi hàng bằng xuống dòng; không đọc file `.xlsx` trong trình duyệt.
Vì sao chọn: Người dùng có thể copy một vùng ô rồi dán vào textarea trên laptop hoặc điện thoại, không cần thư viện và không yêu cầu quyền đọc clipboard.
Sai thì làm lại: Thêm bước đọc file hoặc xử lý định dạng clipboard khác nếu dữ liệu OPS thực tế không ra tab.
Soát: User đã giao codex toàn quyền, không chờ claude. `node tests/paste.test.mjs` 10/10, `node tests/logic.test.mjs` 11/11. Playwright trên Graph thật 4/4: laptop và điện thoại đều đi hết OBC/AOG, duyệt case thành luật, kiểm file bằng chứng/POD đúng thư mục mã lô, dán Ctrl+V, clipboard, 44 px, không tràn ngang, không lỗi console. Tải đầu/tải lại laptop 1420/884 ms; điện thoại 1626/1070 ms. Ảnh: `shots/20261130_CW-04_laptop_paste.png`, `shots/20261130_CW-04_phone_paste.png`, bốn ảnh Delivered CW-02 cùng ngày được chụp lại sau thay đổi.
Kết quả: Đạt. Không gửi nhắc Teams/email khi đóng trình duyệt; đó là phần cần hạ tầng tự động riêng. Bản sao sơ đồ Manager: `docs/CW-04_manager-flow.png`.

## HISTORY
### 2026-11-30
Failure: Lần khởi chạy sau khi sửa form có lỗi cú pháp JavaScript do thiếu dấu `}`; đã sửa, chạy lại toàn bộ. Locator Playwright trùng sau khi thêm nút Copy; đã chỉ rõ vùng nút và chạy lại.
Báo lỗi giả: không.
Lessons: Dán vùng ô dạng tab phù hợp form HTML/JS thuần; xem trước và áp dụng toàn bộ giúp OPS phát hiện dòng sai trước khi thay dữ liệu. Copy/chia sẻ không đồng nghĩa đã gửi cho khách.
-- codex
