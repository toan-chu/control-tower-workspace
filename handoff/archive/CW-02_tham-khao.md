# CW-02 — Tham khảo tổ chức việc time-critical

Chỉ chọn mẫu làm OPS thấy việc kế tiếp, bằng chứng và ngoại lệ ngay tại lô. Các nguồn dưới đây là tài liệu của chính nhà cung cấp; quyết định áp dụng là của Control Tower Workspace.

| Hệ thống | Mẫu đã tham khảo | Áp dụng trong Control Tower Workspace |
|---|---|---|
| [CargoWise Forwarding](https://www.cargowise.com/solutions/cargowise-forwarding/) | Mốc và sự kiện gắn với lô; chứng từ gắn với mốc, cảnh báo ngoại lệ để giảm việc làm lại. | Chi tiết lô: một dòng thời gian gồm mốc, lịch sử sửa và sự kiện; bằng chứng/POD nằm trong thư mục mã lô; cảnh báo cần đọc trước khi đi tiếp. |
| [Magaya Digital Freight Portal](https://www.magaya.com/whats-new-with-the-magaya-digital-freight-portal-warehouse-visibility-invoices-and-more/) và [Magaya LiveTrack](https://www.magaya.com/downloads/marketing/brochure/magaya-livetrack.html) | Phân biệt sự kiện vận hành và mốc cập nhật; POD làm thay đổi trạng thái giao hàng. | Chi tiết lô: sự kiện phát sinh không tự coi là hoàn tất mốc; Delivered chỉ mở sau khi có POD và các việc đã xong. |
| [Salesforce Tasks](https://help.salesforce.com/s/articleView?id=sales.creating_tasks.htm&language=en_US) | Việc có hạn, tình trạng quá hạn và nhật ký hoạt động ngay trong bản ghi. | Chi tiết lô và Nhắc việc: task có deadline, bằng chứng, người phụ trách; bảng lô hiện mốc kế tiếp và cảnh báo. |
| [Odoo Activities](https://www.odoo.com/documentation/19.0/applications/essentials/activities.html) và [bộ lọc đã lưu](https://www.odoo.com/documentation/18.0/applications/sales/crm/performance/win_loss.html) | Hoạt động gắn với cơ hội, có loại tải chứng từ, hạn và người làm; bộ lọc dùng lại. | Follow-up: ghi phản hồi theo lô; Bảng lô: giữ bộ lọc trong phiên, có Ca đêm; case duyệt thành luật cho lô tạo sau. |

Không sao chép cả hệ thống: kế toán, kho, nhân sự, hợp đồng, CRM tổng quát và cổng khách hàng không thuộc phạm vi AOG/NFO/OBC. Mẫu trên được thu hẹp thành một hành động rõ ở mỗi bước OPS.
