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
6. Mở `?env=test` để dùng list `CTTEST_` và thư viện `CTTEST_Documents`; mở `?env=live` để dùng `CT_` và `CT_Documents`. Nếu không có tham số, ứng dụng chọn TEST. Dải cam cố định báo đang ở TEST. Cache của hai môi trường tách riêng. Đường dẫn ban đầu được giữ qua quá trình đăng nhập chuyển hướng.

## 📋 Dùng thế nào

- Chưa đăng nhập chỉ hiện nút đăng nhập. Sau khi vào TEST lần đầu, mở **Quản trị**, bấm **Kiểm tra và khởi tạo**. Thao tác chỉ thêm list/cột thiếu, không đụng `AOG_`.
- **Nạp dữ liệu mẫu** chỉ nạp vào list trống. Mọi Title mẫu có chữ `MẪU`. Thay giá mẫu bằng mức đã duyệt trước khi gửi khách.
- Trong TEST, trang **Quản trị** hiện cho người đầu tiên có quyền site khi chưa có Settings; người đó bấm **Kiểm tra và khởi tạo**, rồi **Nạp dữ liệu mẫu**. App ghi email của người khởi tạo vào `CTTEST_Settings.AdminEmails`; Title dòng thử có cả `TEST` và `MẪU`. Trong THẬT, admin Microsoft 365 cần tạo dòng `AdminEmails` trong `CT_Settings` và liệt kê các email quản trị, cách nhau bằng dấu phẩy hoặc chấm phẩy, trước khi trang Quản trị hiện. Không tự cấp quyền quản trị cho người mở trang THẬT đầu tiên.
- **Yêu cầu mới**: OBC cần kiện và chuyến OPS đã kiểm tra. Giờ ready/deadline nhập theo giờ Việt Nam; giờ bay/đến nhập theo giờ địa phương sân bay. Chuyến self-transfer, transit dưới 3 giờ, hoặc dưới 6 giờ với hàng nhập Mỹ sẽ bị loại. Chính sách hành lý của hãng/hạng vé phải có trong `CT_BaggagePolicy` bằng USD. AOG/NFO tìm cước theo route ở `CT_AFRates`.
- Dán nguyên văn email/tin nhắn vào **Yêu cầu gốc**. Với OBC, copy vùng ô Excel và dán vào **Dán bảng kiện** theo thứ tự `Kg | Dài | Rộng | Cao`, hoặc **Dán bảng chuyến** theo `Hãng | Số hiệu | Hạng vé | Bay địa phương | Đến địa phương | Transit giờ | Giá vé | Self-transfer`. Dòng tiêu đề có thể có hoặc không; giờ dùng `yyyy-MM-dd HH:mm` hoặc `dd/MM/yyyy HH:mm`; số thập phân dùng dấu chấm hoặc phẩy. Xem trước rồi bấm **Áp dụng bảng**. Nếu một dòng lỗi, form giữ nguyên để sửa và dán lại. Nút **Copy mẫu cột** tạo tiêu đề sẵn để dán vào Excel.
- Chọn phương án, **Copy** hoặc **Chia sẻ** tin nhắn, rồi lưu. **Follow-up** ghi đồng ý, từ chối hoặc hỏi lại. Trong chi tiết lô, **Win** sinh to-do. Việc bắt buộc bằng chứng cần file trong `CT_Documents`; **Delivered** cần mọi việc xong, cảnh báo đã đọc và POD. Ghi chú bàn giao ca nằm trên từng lô và hiện trong chế độ Ca đêm.
- Có thể sửa bản báo giá trước khi lưu. **Copy bảng phương án** cho văn bản phân cột bằng tab để dán ngược vào Excel. Trong chi tiết lô có nút copy yêu cầu gốc, báo giá đã lưu và tóm tắt bàn giao. Tin cập nhật khách và nhắc follow-up có vùng soạn tự do cùng nút Copy/Chia sẻ. Copy/Chia sẻ chỉ chuẩn bị nội dung, không tự ghi nhận đã gửi. Lô Delivered đóng các form sửa nghiệp vụ.
- **Case**: CX ghi tình huống và đề xuất luật. Nút **CX Manager duyệt thành luật** thêm luật vào `CT_Rules`; luật chỉ áp dụng cho lô tạo sau thời điểm duyệt.
- Điện thoại có menu dưới, thẻ lô và form một cột. Nút chụp ảnh mở camera khi trình duyệt hỗ trợ; có thể thêm trang vào màn hình chính.
- Tab ngang chuyển trang trên laptop; điện thoại dùng thanh dưới. Nút cam **Yêu cầu mới** mở form tạo lô. **Làm mới** lấy dữ liệu SharePoint; cockpit cũng tự làm mới khoảng 30 giây khi tab đang hiển thị. Ô đang soạn trong chi tiết lô được giữ khi làm mới.
- Báo giá dùng công thức khối đang Active của từng sản phẩm trong `CT_PriceFormulas` hoặc `CTTEST_PriceFormulas`. Mỗi báo giá lưu phiên bản và các dòng giải thích. AOG/NFO tính kg tính cước bằng `max(kg thực, thể tích/6000)`, nhân đơn giá tuyến và áp mức tối thiểu nếu có. OBC hiển thị cả chuyến bị loại cùng lý do. Tiền trong tin gửi khách dùng dạng `1,464.00 USD`.
- **Cockpit** tập hợp lô đang chạy, chuyến sắp bay/đáp, việc sắp hạn, hoạt động gần đây và tra nhanh. Bấm lô để chọn đồng hồ đối chiếu giờ VN/nơi đến; bấm đúp để mở chi tiết. Chuông ở thanh trên mở danh sách nhắc việc. `Ctrl+K` tìm mã lô, khách, chuyến bay và bình luận mới. Chế độ tối được nhớ trên máy.
- Trong **Chi tiết lô**, nhập bình luận rồi Enter để gửi; Shift+Enter xuống dòng. Bình luận gắn với lô và hiện ở Hoạt động. Mẫu tin có công tắc VI/EN trước khi Copy hoặc Chia sẻ.
- **Công thức giá** cho Pricing xếp các ô dữ liệu, Settings, số, phép tính, ngoặc và kết quả dòng trước. Chọn lô mẫu để thấy giá trị từng ô và kết quả mỗi dòng; lỗi ngoặc hiện tại dòng. Trên điện thoại, mỗi dòng đóng thành tóm tắt, bấm dòng để sửa rồi mở kho ô trượt từ dưới; nút ✕ riêng xoá từng ô. Lưu thành preset có tên sẽ tạo phiên bản mới. Khi báo giá chọn preset theo sản phẩm; báo giá đã lưu giữ phiên bản và các dòng giải thích lúc đó.
- **Bảng lô** có nút xuất các dòng đang lọc thành CSV UTF-8 có BOM để mở bằng Excel. **Quản trị** có dashboard theo khoảng thời gian và nút xem trước dọn TEST. Xem trước không xoá; lựa chọn dòng giá mẫu tách riêng và mặc định tắt.

## 🧭 Các trang

| Trang | Mục đích |
|---|---|
| Cockpit | Lô đang chạy, chuyến bay, việc sắp hạn, hoạt động 14 ngày và tra nhanh |
| Bảng lô | Lọc theo sản phẩm/giai đoạn/người phụ trách, chế độ Ca đêm |
| Yêu cầu mới | Báo giá OBC hoặc xem cước AOG/NFO |
| Chi tiết lô | Win, việc, lịch sử, chuyến bay, cảnh báo, bằng chứng, POD |
| Quản trị | Dashboard, khởi tạo, nạp mẫu, công thức giá và xem trước dọn TEST; chỉ email trong AdminEmails |
| Công thức giá | Xếp ô theo dòng, xem kết quả từng dòng và lưu preset/phiên bản mới |
| Follow-up | Ghi phản hồi khách |
| Case | Ghi, tìm theo tag và duyệt thành luật mới |
| Chuông nhắc việc | Follow-up quá hạn, task sát hạn, chuyến sắp bay hoặc đáp |
| Góp ý | Ghi Giữ/Bỏ/Sửa và xuất CSV |

## 🗃️ Schema SharePoint

`js/schema.js` là nguồn duy nhất cho tên list và cột. Bảng dưới là tên logic `CT_`; trong TEST, store dùng list cùng cấu trúc với tiền tố `CTTEST_`. Mỗi list có cột SharePoint `Title`; mọi cột dưới đây dùng tên tiếng Anh. `CT_Documents`/`CTTEST_Documents` là document library, mỗi mã lô có một thư mục. Khởi tạo không xoá list/cột có sẵn.

| List | Cột | Nội dung |
|---|---|---|
| CT_Shipments | Code, Product, Stage, Status, Owner, Origin, Destination, Direction, ReadyAt, Deadline, PackagesJson, FlightsJson, QuoteJson, SelectedOptionJson, NextMilestone, NextDeadline, Warning, Customer, CustomerContact, FlightNumber, DepartureAt, ArrivalAt, FlightTimeZone, PODUrl, DeliveredAt, CreatedAt, HandoffNote, RequestText, QuoteMessage, FormulaVersion, PriceExplanationJson, PricePreset, RequestStartedAt | Lô, báo giá kèm preset, phiên bản và từng bước tính |
| CT_ShipmentEvents | ShipmentCode, EventType, Details, Actor, OccurredAt, AcknowledgedBy, AcknowledgedAt | Mốc, lịch sử sửa, cảnh báo |
| CT_Comments | ShipmentCode, Body, CommentAuthor, CreatedAt | Bình luận theo lô; ShipmentCode và CreatedAt có index. `CommentAuthor` tránh trùng cột hệ thống `Author` của SharePoint. |
| CT_Tasks | ShipmentCode, RuleKey, Status, Owner, Deadline, EvidenceRequired, EvidenceUrl, CompletedAt | Việc và bằng chứng |
| CT_Rules | RuleKey, Product, Route, MinPackages, Trigger, Severity, Message, TaskTitle, EvidenceRequired, DueHours, Active, EffectiveAt, SourceCaseId | Luật Win, sự kiện và nguồn duyệt |
| CT_Cases | ShipmentCode, Situation, Resolution, Prevention, Tags, ApprovalStatus, Product, Route, MinPackages, Trigger, Severity, RuleMessage, TaskTitle, EvidenceRequired, DueHours, ApprovedBy, ApprovedAt, RuleKey | Case CX và đề xuất luật |
| CT_Settings | SettingKey, SettingValue, Unit | Profit, TicketSafetyFactor, FlyerDailyCharge, FirstMile, LastMile, TransitMinHours, USImportTransitMinHours, AdminEmails, DeadlineYellowMinutes, DeadlineRedMinutes, ActivityDays |
| CT_AFRates | Product, Origin, Destination, Rate, MinimumCharge, Currency, Unit, Carrier | Đơn giá và mức cước tối thiểu AOG/NFO |
| CT_BaggagePolicy | Airline, Cabin, IncludedKg, ExcessPerKg, Currency | Hành lý OBC |
| CT_Airports | Code, TimeZone, Country | Múi giờ IANA |
| CT_MessageTemplates | TemplateKey, Product, Body, Language | Mẫu tin nhắn VI/EN |
| CT_PriceFormulas | Product, Version, FormulaJson, EditedBy, EditedAt, Active, PresetName, IsDefault | Preset giá xếp ô hoặc công thức khối cũ, theo sản phẩm và phiên bản |
| CT_Feedback | Page, Decision, Comment, Actor, CreatedAt | Góp ý |

## ⚡ Tốc độ và dữ liệu

Site/list ID và bản sao dữ liệu nằm trong `sessionStorage`; khi mở lại cùng phiên, bản sao hiện trước khi `$batch` làm mới. Chân trang ghi thời gian tải danh sách qua Graph. Lưu cập nhật giao diện trước và hoàn tác khi Graph báo lỗi. Nguồn gốc dữ liệu là SharePoint. Không đưa dữ liệu khách hàng hoặc secret vào repo.

## ❓ Hỏng thì làm gì

- Báo **chưa có quyền trên site AOG**: nhờ admin cấp quyền site cho tài khoản dùng app. Quyền Graph được duyệt vẫn cần quyền thực tế trên site.
- Báo **chưa được cấp quyền dùng Control Tower Workspace**: nhờ admin gán tài khoản trong Enterprise application. Lỗi đăng nhập khác có nút **Thử lại**.
- Thiếu giá, hãng hoặc sân bay: bổ sung bản ghi trong `CT_Settings`, `CT_BaggagePolicy`, `CT_Airports` hoặc `CT_AFRates`, rồi tải lại.
- Nếu ca kiểm tự động dừng, xem trạng thái mới nhất ở `handoff/STATE.md`. Không coi báo cáo chạy một phần là kết quả đạt toàn bộ.

## 🧪 Kiểm tra

`node tests/logic.test.mjs` — 12 phép kiểm về múi giờ, mã lô, lọc chuyến và luật. `node tests/paste.test.mjs` — 13 phép kiểm dán Excel. `node tests/price.test.mjs` — 9 phép kiểm khối giá. `node tests/formulaTiles.test.mjs` kiểm công thức xếp ô, ngoặc và so khớp giá cũ; `node tests/cleanup.test.mjs` kiểm lọc TEST an toàn. `node --check` kiểm tra cú pháp module.

Kiểm giao diện và Graph: chạy server ở gốc repo bằng `python -m http.server 8080`; trong `tests/e2e` chạy `npm ci` rồi `npm run auth` để đăng nhập một lần trong Edge có giao diện, sau đó `npm test`. Playwright lưu phiên trong `.local/auth.json`, đã bị Git bỏ qua. Kịch bản dùng `?env=test`, tạo Title chứa `TEST`, dùng ảnh ở `tests/fixtures`, kiểm cả 1366×768 và 390×844. Sau khi kiểm thành công, luật TEST mới tạo được tắt; lô TEST và file bằng chứng/POD vẫn ở SharePoint cho tới khi admin chủ động chạy dọn. Bài kiểm **không bấm Dọn môi trường test**.

## Hướng dẫn test cho Ethan

1. Mở [Control Tower môi trường thử](https://toan-chu.github.io/control-tower-workspace/?env=test), đăng nhập tài khoản Trustana. Chỉ bắt đầu thử khi thấy dải cam **“MÔI TRƯỜNG THỬ – dữ liệu sẽ bị xoá”** trên đầu trang. Nếu chưa có dữ liệu, nhờ admin vào **Quản trị → Kiểm tra và khởi tạo → Nạp dữ liệu mẫu**. Không dùng `?env=live` cho bài thử.
2. Có thể tạo lô, thử báo giá, Win, tải ảnh bằng chứng/POD, Delivered và ghi case. Dữ liệu ở CTTEST_ sẽ bị xoá khi admin chạy bước dọn sau đợt test; nút dọn hiện chỉ xem trước và **chưa được bấm** trong giai đoạn kiểm này. Đặt tên khách và Title case bắt đầu bằng `TEST`.
3. **Nhiệm vụ 1 — Báo giá OBC:** Bấm nút cam **Yêu cầu mới**, chọn OBC, nhập route SGN–LAX, giờ ready/deadline, dán hai kiện bằng bảng Excel. Bấm **Tính phương án**; thấy giá và cách tính theo từng khối.
4. **Nhiệm vụ 2 — Chuyến bị loại:** Thêm một chuyến self-transfer hoặc transit ngắn. Bấm **Tính phương án**; chuyến này nằm trong phần **Chuyến không phù hợp** với lý do cụ thể, không được chọn làm báo giá.
5. **Nhiệm vụ 3 — Tin khách:** Chọn phương án, sửa vài chữ trong tin báo giá, bấm **Copy** rồi dán vào ứng dụng nhắn tin. Số tiền phải có dạng `1,464.00 USD`; bấm **Lưu lô**, xem lại đúng tin đã sửa trong chi tiết.
6. **Nhiệm vụ 4 — AOG:** Tạo yêu cầu AOG SGN–HAN với kiện có kích thước. Bấm **Tính phương án**; mở **Xem cách tính**, thấy kg thực, kg thể tích, kg tính cước, đơn giá và mức tối thiểu nếu tuyến có.
7. **Nhiệm vụ 5 — Làm hàng:** Trong chi tiết lô, bấm **Win**, tải ảnh cho việc yêu cầu bằng chứng rồi bấm **Hoàn thành**. Không có ảnh thì nút hoàn thành phải bị chặn.
8. **Nhiệm vụ 6 — Sự kiện:** Chọn **Tờ khai luồng đỏ** từ danh sách và ghi chi tiết. Cảnh báo hiện ngay; bấm **Đã đọc** rồi mới làm tiếp. Thử **Khác** và ghi chú riêng.
9. **Nhiệm vụ 7 — Giao ca:** Nhập ghi chú bàn giao, bấm **Copy bàn giao ca**. Bấm **Làm mới** khi đang gõ dở; chữ chưa lưu vẫn phải còn. Bật **Ca đêm** ở Bảng lô để xem lô đang chạy.
10. **Nhiệm vụ 8 — Giao hàng:** Nhập chuyến bay, kiểm giờ Việt Nam và nơi đến, tải POD, bấm **Delivered**. Nếu thiếu task, cảnh báo chưa đọc hoặc POD, ứng dụng phải chặn.
11. **Nhiệm vụ 9 — Case:** Ghi case có Title `TEST`, nhờ người quản lý duyệt thành luật, tạo lô mới khớp điều kiện; luật mới xuất hiện ở task hoặc cảnh báo của lô mới.
12. **Nhiệm vụ 10 — Điện thoại:** Mở cùng link trên điện thoại, đi lại nhiệm vụ 1, 5 và 8. Kiểm menu dưới, nút cam tạo lô, chụp ảnh trực tiếp và không phải kéo ngang trang.

### Thử Cockpit và Công thức giá CW-07

1. Mở **Cockpit**, chọn một lô trong ô Lô đang chạy; đồng hồ trên đầu phải hiện giờ VN và giờ nơi đến của lô. Xem việc sắp hạn, chuyến sắp bay/đáp, hoạt động gần đây. Dùng chuông để mở nhắc việc, thử tra kg thể tích và múi giờ sân bay. Tab đang mở tự làm mới khoảng 30 giây; tab ẩn thì dừng.
2. Vào chi tiết lô TEST, nhập bình luận rồi Enter. Trở lại Cockpit: bình luận nằm trong Hoạt động. Nhấn `Ctrl+K`, gõ một từ trong bình luận và chọn kết quả để mở lô. Trên điện thoại bấm ô tìm thay cho phím tắt.
3. Trong **Quản trị → Công thức giá**, chọn lô mẫu, xếp ô vào một dòng giá, thử thêm ngoặc thiếu để thấy báo lỗi, sửa lại và lưu thành preset TEST. Trên điện thoại bấm dòng để mở, chạm ô trong kho trượt, bấm **Đóng kho ô** để xem và xoá ô bằng ✕. Mở **Yêu cầu mới** cùng sản phẩm, chọn preset vừa lưu, tính giá và kiểm tên preset cùng từng dòng tính. Đừng dùng giá thử để gửi khách thật.
4. Trong tin gửi khách, đổi VI/EN rồi thử Copy. Ở Bảng lô, lọc và xuất CSV; mở bằng Excel để kiểm dấu tiếng Việt và đúng các dòng đang lọc. Bật giao diện tối, tải lại trang và kiểm lựa chọn được giữ.
5. Admin mở dashboard, đổi khoảng thời gian; ở **Xem trước dọn TEST**, kiểm dòng `Latest cargo` và `Testco Ltd` không bị chọn. Dòng giá `MẪU` nằm ở ô tick riêng, mặc định tắt. **Không bấm Dọn.**

Khi thấy điều lạ, bấm **Góp ý** trên menu, chọn Giữ/Bỏ/Sửa, ghi **số nhiệm vụ**, thao tác vừa bấm và kết quả thấy được; chụp màn hình gửi kèm cho nhóm triển khai. Copy/Chia sẻ chỉ chuẩn bị tin, chưa ghi nhận khách đã nhận.

**Những gì chưa phải nghiệp vụ thật:** Giá trong dữ liệu mẫu, công thức excess và số flyer, cách tính ngày cuối tuần, quyền CX Manager duyệt luật, thứ tự bắt buộc giữa task và chuyến bay đều chờ CX/Pricing chốt. Danh sách câu hỏi ở `handoff/docs/CW-05_cau-hoi-nghiep-vu.md`. Nhắc việc chưa tự gửi Teams/email khi đóng trình duyệt.

## Trạng thái CW-05

CW-05 đã tách TEST/THẬT, thêm công thức giá theo phiên bản, sửa lỗi review và làm gọn điều hướng. Lần kiểm đầy đủ đạt **8/8** Playwright trên Graph thật: ở cả laptop/điện thoại có hai tab tạo lô cùng lúc không trùng mã, xem/sửa/lưu công thức, xem trước dọn TEST mà không chạy dọn, dán Excel, OBC/AOG đến Delivered, case thành luật, file đúng thư mục, nút ≥44 px và không tràn ngang. Tải đầu/tải lại: laptop **1246/1229 ms**, điện thoại **726/779 ms** trên máy phát triển. Phiếu CW-05 đã được Claude soát đạt; giá mẫu và quyền CX Manager vẫn cần CX/Pricing chốt. Chi tiết, ảnh và giới hạn ở `handoff/20261130_CW-05_moi-truong-gia-va-soat-san-pham.md`.

## Lịch sử giao diện công thức CW-06

CW-06 từng dùng danh sách khối giá mở từng bước để sửa. CW-07 đã thay phần chỉnh sửa bằng dòng giá xếp ô và preset; phần tính giá cũ vẫn được đọc để giữ báo giá đã lưu. Xem hướng dẫn hiện hành ở mục **Công thức giá** phía trên.

