# CW-05 — Những quyết định cần CX và Pricing chốt

Giao diện có nhãn **Chờ CX/Pricing chốt** ở trang công thức giá. Các cấu hình hiện tại dùng để thử quy trình; OPS phải xác nhận báo giá trước khi gửi khách. Không tự hiểu công thức mẫu là biểu giá chính thức.

1. **Luật mới có áp cho lô đang chạy không?** Hiện chỉ áp cho lô tạo sau khi CX duyệt, để không đổi to-do giữa chừng. CX cần chốt có cho cập nhật thủ công lô đang chạy hay không.
2. **Ai được duyệt case thành luật?** Hiện nút trong trang Case chưa ràng buộc vai CX Manager bằng danh sách email. Cần danh sách người duyệt hoặc nhóm Entra trước khi dùng với khách thật.
3. **Lưu giờ chuyến bay trước hay sau khi xong task?** Hiện OPS có thể nhập chuyến sau Win, nhưng Delivered vẫn chặn nếu còn task. CX/OPS cần chốt thứ tự bắt buộc.
4. **Excess baggage tính theo tổng kg hay từng kiện?** Công thức mẫu dùng tổng kg thực trừ kg gồm trong vé. Pricing cần xác nhận cách tính theo hãng, hạng vé và số flyer.
5. **Số flyer của một lô là bao nhiêu?** Công thức mẫu dùng một flyer. Nếu có nhiều flyer, cần trường số lượng và khối nhân riêng.
6. **Ngày tính Flyer Charges gồm cuối tuần không?** Khối Theo ngày có công tắc tính cuối tuần; bản mẫu tắt. Pricing cần chốt cách tính khi bay qua múi giờ/ngày nghỉ.
7. **Cước AOG/NFO tối thiểu và đơn vị**: `CT_AFRates.MinimumCharge` có thể để trống; công thức mẫu dùng kg tính cước = lớn hơn giữa kg thực và thể tích/6000. Pricing cần xác nhận cước theo kg, mức tối thiểu, tiền tệ và cách làm tròn của từng tuyến.
8. **Ai là admin của môi trường THẬT?** Cần nhập `AdminEmails` trong `CT_Settings` của môi trường thật trước khi trang Quản trị hiện. Môi trường TEST cho phép người đầu tiên được quyền site khởi tạo và nạp mẫu, rồi tự ghi email đó vào `CTTEST_Settings`.
9. **Canvas kéo nối tự do có cần không?** CW-05 chỉ dùng danh sách khối kéo đổi thứ tự và nút ↑/↓ trên điện thoại. Chỉ nâng cấp thành canvas nếu Pricing cần nhánh lồng nhau khó diễn đạt bằng khối Nếu… thì… hiện tại.

Các câu trên cần người có trách nhiệm nghiệp vụ quyết. Codex không tự thay giá mẫu hay điều kiện duyệt thành luật chính thức.

## Bổ sung từ CW-07

10. **Ngưỡng việc sắp hạn:** Bản TEST đặt `DeadlineYellowMinutes = 120` và `DeadlineRedMinutes = 30` trong Settings; xanh là còn trên ngưỡng vàng, vàng là từ ngưỡng đỏ đến vàng, đỏ là thấp hơn ngưỡng đỏ hoặc đã trễ. OPS cần chốt ngưỡng và liệu ca đêm có ngưỡng riêng.
11. **Hoạt động gần đây:** Bản TEST đặt `ActivityDays = 14` trong Settings. CX cần chốt thời hạn tra hoạt động và yêu cầu lưu trữ lâu hơn trong chi tiết lô.
12. **Tỷ lệ thắng báo giá:** Dashboard tạm tính Win / (Win + Từ chối); báo giá còn chờ không vào mẫu số. Sales cần chốt cách tính khi khách hỏi lại, báo giá nhiều lần hoặc bỏ lỡ cơ hội.
13. **Thời gian báo giá:** Bản mới đo từ khi OPS mở form Yêu cầu mới đến khi lưu lô; lô cũ chưa có mốc bắt đầu thì hiển thị “chưa có dữ liệu”. Sales cần chốt mốc bắt đầu thực tế (khách gửi yêu cầu, OPS nhập, hay nhận email).
14. **Giá trị lô Win:** Dashboard cộng giá đã báo của lô Win theo ngày tạo lô, nhóm theo tuần bắt đầu thứ Hai hoặc tháng. Đây không phải doanh thu kế toán. Sales/Pricing cần chốt dùng ngày Win hay ngày tạo và có quy đổi tiền tệ hay không.
15. **Preset và hãng bay:** Preset mặc định chọn theo sản phẩm, OPS có thể đổi khi báo giá. Pricing cần chốt điều kiện áp preset theo khách, tuyến, số flyer và người được sửa.
