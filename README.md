# Control Tower Workspace

![License MIT](https://img.shields.io/badge/license-MIT-blue) ![JavaScript ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-yellow) ![Microsoft Graph](https://img.shields.io/badge/data-Microsoft%20Graph-blue) ![GitHub Pages](https://img.shields.io/badge/platform-GitHub%20Pages-black)

> **Không gian điều phối hàng khẩn cấp AOG, NFO và OBC cho Trustana.**
> OPS nhập yêu cầu → hệ thống tính phương án và nhắc đúng việc → lô, bằng chứng và POD lưu trên SharePoint site AOG.

## 🎯 Ai làm gì

| Vai trò | Việc | Cần biết code? |
|---|---|---|
| Sales/Pricing | Tạo yêu cầu, xem cước, copy/chia sẻ báo giá | Không |
| OPS | Làm theo to-do, tải bằng chứng và POD | Không |
| CX | Theo dõi khách, ghi case và góp ý | Không |
| Admin Microsoft 365 | Cấp quyền ứng dụng và site AOG | Không |

## 🔄 Luồng chạy

```text
Đăng nhập → Khởi tạo CT_* → Nạp mẫu nếu cần
Yêu cầu → Báo giá → Chờ khách → Win → Làm hàng → Giao hàng → POD → Delivered
                                    ↘ sự kiện/cảnh báo → Đã đọc
```

## 🚀 Cài đặt

1. Trang phục vụ từ `main` / root trên GitHub Pages. Để chạy máy: `python -m http.server 8080`, mở `http://localhost:8080/`.
2. Ứng dụng SPA trong Microsoft Entra dùng client ID ở `js/config.js`; URI chuyển hướng phải gồm URL trang. `redirectUri` tự lấy `location.origin + location.pathname`. Quyền delegated: `User.Read`, `Sites.ReadWrite.All`, `Sites.Manage.All`. Không có client secret.
3. Để chỉ người được chỉ định đăng nhập, admin đặt **Enterprise applications → Control Tower Workspace → Properties → Assignment required? = Yes**, rồi gán người dùng hoặc nhóm trực tiếp. Đây là cấu hình Entra, không thể áp đặt bằng JavaScript công khai. [Hướng dẫn Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/howto-restrict-your-app-to-a-set-of-users).
4. `lib/msal-browser.min.js` là bản chính thức `@azure/msal-browser` **4.30.0** từ npm, lưu trong repo. Không tải từ CDN lúc chạy.
5. Giao diện lấy bảng màu và font từ SPRING của Trustana: tím `#4d148c`, Quicksand cho tiêu đề, Montserrat cho nội dung và số. Logo và font nằm trong `assets/`, kèm giấy phép; lúc chạy không tải font từ CDN.

## 📋 Dùng thế nào

- Chưa đăng nhập chỉ hiện nút đăng nhập. Sau khi vào, mở **Khởi tạo**, bấm **Kiểm tra và khởi tạo**. Thao tác chỉ thêm list/cột thiếu, không đụng `AOG_`.
- **Nạp dữ liệu mẫu** chỉ nạp vào list trống. Mọi Title mẫu có chữ `MẪU`. Thay giá mẫu bằng mức đã duyệt trước khi gửi khách.
- **Yêu cầu mới**: OBC cần kiện và chuyến OPS đã kiểm tra. Giờ ready/deadline nhập theo giờ Việt Nam; giờ bay/đến nhập theo giờ địa phương sân bay. Chuyến self-transfer, transit dưới 3 giờ, hoặc dưới 6 giờ với hàng nhập Mỹ sẽ bị loại. Chính sách hành lý của hãng/hạng vé phải có trong `CT_BaggagePolicy` bằng USD. AOG/NFO tìm cước theo route ở `CT_AFRates`.
- Dán nguyên văn email/tin nhắn vào **Yêu cầu gốc**. Với OBC, copy vùng ô Excel và dán vào **Dán bảng kiện** theo thứ tự `Kg | Dài | Rộng | Cao`, hoặc **Dán bảng chuyến** theo `Hãng | Số hiệu | Hạng vé | Bay địa phương | Đến địa phương | Transit giờ | Giá vé | Self-transfer`. Dòng tiêu đề có thể có hoặc không; giờ dùng `yyyy-MM-dd HH:mm` hoặc `dd/MM/yyyy HH:mm`; số thập phân dùng dấu chấm hoặc phẩy. Xem trước rồi bấm **Áp dụng bảng**. Nếu một dòng lỗi, form giữ nguyên để sửa và dán lại. Nút **Copy mẫu cột** tạo tiêu đề sẵn để dán vào Excel.
- Chọn phương án, **Copy** hoặc **Chia sẻ** tin nhắn, rồi lưu. **Follow-up** ghi đồng ý, từ chối hoặc hỏi lại. Trong chi tiết lô, **Win** sinh to-do. Việc bắt buộc bằng chứng cần file trong `CT_Documents`; **Delivered** cần mọi việc xong, cảnh báo đã đọc và POD. Ghi chú bàn giao ca nằm trên từng lô và hiện trong chế độ Ca đêm.
- Có thể sửa bản báo giá trước khi lưu. **Copy bảng phương án** cho văn bản phân cột bằng tab để dán ngược vào Excel. Trong chi tiết lô có nút copy yêu cầu gốc, báo giá đã lưu và tóm tắt bàn giao. Tin cập nhật khách và nhắc follow-up có vùng soạn tự do cùng nút Copy/Chia sẻ. Copy/Chia sẻ chỉ chuẩn bị nội dung, không tự ghi nhận đã gửi. Lô Delivered đóng các form sửa nghiệp vụ.
- **Case**: CX ghi tình huống và đề xuất luật. Nút **CX Manager duyệt thành luật** thêm luật vào `CT_Rules`; luật chỉ áp dụng cho lô tạo sau thời điểm duyệt.
- Điện thoại có menu dưới, thẻ lô và form một cột. Nút chụp ảnh mở camera khi trình duyệt hỗ trợ; có thể thêm trang vào màn hình chính.

## 🧭 Các trang

| Trang | Mục đích |
|---|---|
| Bảng lô | Lọc theo sản phẩm/giai đoạn/người phụ trách, chế độ Ca đêm |
| Yêu cầu mới | Báo giá OBC hoặc xem cước AOG/NFO |
| Chi tiết lô | Win, việc, lịch sử, chuyến bay, cảnh báo, bằng chứng, POD |
| Khởi tạo | Tạo/kiểm tra CT_ và nạp mẫu |
| Follow-up | Ghi phản hồi khách |
| Case | Ghi, tìm theo tag và duyệt thành luật mới |
| Nhắc việc | Follow-up quá hạn, task sát hạn, chuyến sắp bay hoặc đáp |
| Góp ý | Ghi Giữ/Bỏ/Sửa và xuất CSV |

## 🗃️ Schema SharePoint

`js/schema.js` là nguồn duy nhất cho tên list và cột. Mỗi list có cột SharePoint `Title`; mọi cột dưới đây dùng tên tiếng Anh. `CT_Documents` là document library, mỗi mã lô có một thư mục. Không xoá list/cột có sẵn.

| List | Cột | Nội dung |
|---|---|---|
| CT_Shipments | Code, Product, Stage, Status, Owner, Origin, Destination, Direction, ReadyAt, Deadline, PackagesJson, FlightsJson, QuoteJson, SelectedOptionJson, NextMilestone, NextDeadline, Warning, Customer, CustomerContact, FlightNumber, DepartureAt, ArrivalAt, FlightTimeZone, PODUrl, DeliveredAt, CreatedAt, HandoffNote, RequestText, QuoteMessage | Lô, yêu cầu gốc, bản báo giá đã soạn và bàn giao ca |
| CT_ShipmentEvents | ShipmentCode, EventType, Details, Actor, OccurredAt, AcknowledgedBy, AcknowledgedAt | Mốc, lịch sử sửa, cảnh báo |
| CT_Tasks | ShipmentCode, RuleKey, Status, Owner, Deadline, EvidenceRequired, EvidenceUrl, CompletedAt | Việc và bằng chứng |
| CT_Rules | RuleKey, Product, Route, MinPackages, Trigger, Severity, Message, TaskTitle, EvidenceRequired, DueHours, Active, EffectiveAt, SourceCaseId | Luật Win, sự kiện và nguồn duyệt |
| CT_Cases | ShipmentCode, Situation, Resolution, Prevention, Tags, ApprovalStatus, Product, Route, MinPackages, Trigger, Severity, RuleMessage, TaskTitle, EvidenceRequired, DueHours, ApprovedBy, ApprovedAt, RuleKey | Case CX và đề xuất luật |
| CT_Settings | SettingKey, SettingValue, Unit | Profit, TicketSafetyFactor, FlyerDailyCharge, FirstMile, LastMile, TransitMinHours, USImportTransitMinHours |
| CT_AFRates | Product, Origin, Destination, Rate, Currency, Unit, Carrier | Cước AOG/NFO |
| CT_BaggagePolicy | Airline, Cabin, IncludedKg, ExcessPerKg, Currency | Hành lý OBC |
| CT_Airports | Code, TimeZone, Country | Múi giờ IANA |
| CT_MessageTemplates | TemplateKey, Product, Body | Mẫu tin nhắn |
| CT_Feedback | Page, Decision, Comment, Actor, CreatedAt | Góp ý |

## ⚡ Tốc độ và dữ liệu

Site/list ID và bản sao dữ liệu nằm trong `sessionStorage`; khi mở lại cùng phiên, bản sao hiện trước khi `$batch` làm mới. Chân trang ghi thời gian tải danh sách qua Graph. Lưu cập nhật giao diện trước và hoàn tác khi Graph báo lỗi. Nguồn gốc dữ liệu là SharePoint. Không đưa dữ liệu khách hàng hoặc secret vào repo.

## ❓ Hỏng thì làm gì

- Báo **chưa có quyền trên site AOG**: nhờ admin cấp quyền site cho tài khoản dùng app. Quyền Graph được duyệt vẫn cần quyền thực tế trên site.
- Báo **chưa được cấp quyền dùng Control Tower Workspace**: nhờ admin gán tài khoản trong Enterprise application. Lỗi đăng nhập khác có nút **Thử lại**.
- Thiếu giá, hãng hoặc sân bay: bổ sung bản ghi trong `CT_Settings`, `CT_BaggagePolicy`, `CT_Airports` hoặc `CT_AFRates`, rồi tải lại.
- Nếu ca kiểm tự động dừng, xem trạng thái mới nhất ở `handoff/STATE.md`. Không coi báo cáo chạy một phần là kết quả đạt toàn bộ.

## 🧪 Kiểm tra

`node tests/logic.test.mjs` — 11 phép kiểm về múi giờ, mã lô, lọc chuyến, excess/giá và luật. `node tests/paste.test.mjs` — 10 phép kiểm nhập bảng Excel và dữ liệu lỗi. `node --check` kiểm tra cú pháp module.

Kiểm giao diện và Graph: chạy server ở gốc repo bằng `python -m http.server 8080`; trong `tests/e2e` chạy `npm ci` rồi `npm run auth` để đăng nhập một lần trong Edge có giao diện, sau đó `npm test`. Playwright lưu phiên trong `.local/auth.json`, đã bị Git bỏ qua. Kịch bản tạo Title chứa `TEST`, dùng ảnh ở `tests/fixtures`, kiểm cả 1366×768 và 390×844. Sau khi kiểm thành công, luật TEST mới tạo được tắt để không áp dụng cho lô thật. Các lô TEST và file bằng chứng/POD vẫn được giữ lại trên SharePoint; bảng lô gắn nhãn TEST.

## Trạng thái CW-04

P1/P2 đã được triển khai, gồm duyệt case thành luật. Lần kiểm cuối qua **4/4** bài Playwright trên Graph thật: hai luồng OBC/AOG đến Delivered và hai bài dán Excel bằng Ctrl+V trên laptop/điện thoại. Bài kiểm xác nhận copy vào clipboard, lưu nguyên văn yêu cầu/báo giá, file bằng chứng/POD đúng thư mục, màn điện thoại không tràn ngang, nút tối thiểu 44 px và console không lỗi. Tải đầu/tải lại: laptop **1420/884 ms**, điện thoại **1626/1070 ms** trên máy phát triển. Các lô TEST và file bằng chứng/POD TEST được giữ trên SharePoint; kịch bản tự tắt luật TEST mới sau mỗi lần đạt. Màn Nhắc việc chỉ hiện nhắc trong ứng dụng khi mở; chưa gửi Teams/email nền và không dựng Power Automate. Chi tiết và ảnh ở `handoff/20261130_CW-04_nhap-nhanh-va-ban-giao.md`.

