# Control Tower Workspace v0.1

![License MIT](https://img.shields.io/badge/license-MIT-blue) ![JavaScript ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-yellow) ![Microsoft Graph](https://img.shields.io/badge/data-Microsoft%20Graph-blue) ![GitHub Pages](https://img.shields.io/badge/platform-GitHub%20Pages-black) ![7 checks](https://img.shields.io/badge/logic%20checks-7%20passed-green)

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

## 📋 Dùng thế nào

- Chưa đăng nhập chỉ hiện nút đăng nhập. Sau khi vào, mở **Khởi tạo**, bấm **Kiểm tra và khởi tạo**. Thao tác chỉ thêm list/cột thiếu, không đụng `AOG_`.
- **Nạp dữ liệu mẫu** chỉ nạp vào list trống. Mọi Title mẫu có chữ `MẪU`. Thay giá mẫu bằng mức đã duyệt trước khi gửi khách.
- **Yêu cầu mới**: OBC cần kiện và chuyến OPS đã kiểm tra. Giờ ready/deadline nhập theo giờ Việt Nam; giờ bay/đến nhập theo giờ địa phương sân bay. Chuyến self-transfer, transit dưới 3 giờ, hoặc dưới 6 giờ với hàng nhập Mỹ sẽ bị loại. Chính sách hành lý của hãng/hạng vé phải có trong `CT_BaggagePolicy` bằng USD. AOG/NFO tìm cước theo route ở `CT_AFRates`.
- Chọn phương án, **Copy** hoặc **Chia sẻ** tin nhắn, rồi lưu. Trong chi tiết lô, **Win** sinh to-do. Việc bắt buộc bằng chứng cần file trong `CT_Documents`; **Delivered** cần mọi việc xong, cảnh báo đã đọc và POD.
- Điện thoại có menu dưới, thẻ lô và form một cột. Nút chụp ảnh mở camera khi trình duyệt hỗ trợ; có thể thêm trang vào màn hình chính.

## 🧭 Các trang

| Trang | Mục đích |
|---|---|
| Bảng lô | Lọc theo sản phẩm/giai đoạn/người phụ trách, chế độ Ca đêm |
| Yêu cầu mới | Báo giá OBC hoặc xem cước AOG/NFO |
| Chi tiết lô | Win, việc, lịch sử, chuyến bay, cảnh báo, bằng chứng, POD |
| Khởi tạo | Tạo/kiểm tra CT_ và nạp mẫu |
| Follow-up | Ghi phản hồi khách |
| Case | Ghi và tìm case theo tag |
| Nhắc việc | Follow-up quá hạn, task sát hạn, chuyến sắp bay |
| Góp ý | Ghi Giữ/Bỏ/Sửa và xuất CSV |

## 🗃️ Schema SharePoint

`js/schema.js` là nguồn duy nhất cho tên list và cột. Mỗi list có cột SharePoint `Title`; mọi cột dưới đây dùng tên tiếng Anh. `CT_Documents` là document library, mỗi mã lô có một thư mục. Không xoá list/cột có sẵn.

| List | Cột | Nội dung |
|---|---|---|
| CT_Shipments | Code, Product, Stage, Status, Owner, Origin, Destination, Direction, ReadyAt, Deadline, PackagesJson, FlightsJson, QuoteJson, SelectedOptionJson, NextMilestone, NextDeadline, Warning, Customer, CustomerContact, FlightNumber, DepartureAt, ArrivalAt, FlightTimeZone, PODUrl, DeliveredAt | Lô và báo giá |
| CT_ShipmentEvents | ShipmentCode, EventType, Details, Actor, OccurredAt, AcknowledgedBy, AcknowledgedAt | Mốc, lịch sử sửa, cảnh báo |
| CT_Tasks | ShipmentCode, RuleKey, Status, Owner, Deadline, EvidenceRequired, EvidenceUrl, CompletedAt | Việc và bằng chứng |
| CT_Rules | RuleKey, Product, Route, MinPackages, Trigger, Severity, Message, TaskTitle, EvidenceRequired, DueHours, Active | Luật Win và sự kiện |
| CT_Cases | ShipmentCode, Situation, Resolution, Prevention, Tags, ApprovalStatus | Case CX |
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
- Phiên này chưa đo được thời gian Graph hoặc chạy hai lô thật nếu chưa đăng nhập tài khoản Trustana.

## 🧪 Kiểm tra

`node tests/logic.test.mjs` — 7 phép kiểm về múi giờ, mã lô, lọc chuyến, excess/giá và luật. `node --check` kiểm tra cú pháp module. Kiểm thử Graph và hai lô thật cần tài khoản được cấp quyền.

## ⏳ P2 còn lại

Follow-up, ghi/tìm case, nhắc việc, góp ý và CSV có giao diện cơ bản. Chưa có luồng CX Manager duyệt case → tạo luật mới; không dựng Power Automate theo yêu cầu. Chưa xác minh P2 trên SharePoint thật.

