# Control Tower Workspace — bản test CW-09

Control Tower Workspace là giao diện thử nghiệm cho công việc giao nhận khẩn AOG, NFO và OBC của Trustana. Bản hiện tại dùng **dữ liệu giả công khai**: mở được ngay, không cần tài khoản Microsoft, không kết nối SharePoint/Graph. Dải cam **“Bản test – dữ liệu giả”** luôn cho biết bạn đang ở bản thử.

## Mở bản test

- Trên GitHub Pages: [Control Tower Workspace](https://toan-chu.github.io/control-tower-workspace/).
- Trên máy: trong thư mục repo chạy `python -m http.server 8080`, rồi mở `http://localhost:8080/`.
- Không cần cài gói hoặc build web. `index.html`, CSS và JavaScript ES modules chạy trực tiếp. Đường dẫn trang dùng hash, ví dụ `#/dashboard`, `#/lots`, `#/detail/EXHANA26120004`, `#/request`.

Nút **VI/EN** đổi ngôn ngữ; nút `?` bật chú thích ngắn trên các khu vực; nút hình trăng đổi nền sáng/tối. Thay đổi thao tác trong bản thử được giữ ở trình duyệt đang dùng. **Đặt lại dữ liệu mẫu** đưa mọi nhóm về đúng bản đầu; **Xuất góp ý** tải một file JSON từ góp ý đã nhập. Hai thao tác này không ghi dữ liệu lên SharePoint.

## Bốn trang CW-09

| Trang | Việc làm được trong bản thử |
| --- | --- |
| Dashboard | Xem sáu bước của lô đang chạy, việc sắp hạn, từng chặng bay/tàu/xe, bản đồ cao 600 px, hoạt động gần đây và Top 5 khách; chọn lô bằng thẻ/nút/mũi tên, xoay hoặc đổi bản đồ phẳng, tra kg tính cước theo ba chế độ. |
| Lô hàng | Lọc theo sản phẩm, trạng thái, người phụ trách, tìm nhanh, tìm lô thiếu việc kế tiếp; mở chi tiết, copy tóm tắt, xuất bảng CSV. |
| Chi tiết lô | Năm tab trên laptop, bốn tab trên điện thoại; OBC có 14 mốc mẫu, bằng chứng bắt buộc trước khi tick, cảnh báo luồng đỏ, bài học khớp lô, bản đồ hành trình và Nhật ký. Upload POD rồi mới đóng lô. |
| Yêu cầu mới | Sáu phần trên laptop, ba bước trên điện thoại; chọn phạm vi để đổi chứng từ, số mốc và dòng giá; dán bảng kiện Excel theo bốn cột `kg`, `dài`, `rộng`, `cao`; tính ba phương án OBC, copy tin và mở lô qua hộp WIN kiểm số JOB. |

Các màn hình CW-10 dùng cùng nền và các file dữ liệu riêng trong `data/`. Trạng thái từng phiếu ở `handoff/STATE.md`.

## Dữ liệu và giới hạn

Các file `data/*.json` là mẫu công khai, không chứa khách thật. Lớp `js/core/store.js` đọc nhóm JSON và giữ chỉnh sửa trong `localStorage` của trình duyệt. Tên file bằng chứng/POD chỉ là **mô phỏng giao diện**, chưa lưu nội dung file; không dùng bản này làm hồ sơ giao hàng thật. Giá trong Yêu cầu mới cũng là số minh họa, không dùng gửi báo giá thật.

Mã cũ dùng Microsoft Graph được giữ bằng tag Git `cw08-graph-baseline`; phiên bản đang phục vụ từ `main` là bản test CW-09. Không dùng các chỉ dẫn Graph/CTTEST của bản cũ cho bản này. Các list `AOG_` không bị tác động.

## Kiểm thử và phát triển

Trong thư mục `tests/e2e`, chạy `npm ci` rồi `npx playwright test --config cw09.config.mjs` khi server ở cổng 8080. Bài kiểm dùng Chrome 1440×900 và 390×844, ghi ảnh vào `handoff/shots/`. Phần nối trang mới và dùng module CW-10 được ghi tại [NOTE-CW09-cach-them-trang.md](handoff/docs/NOTE-CW09-cach-them-trang.md). Thiết kế gốc ở `handoff/docs/SPEC-CW09-thiet-ke.md` và các mockup `SPEC-CW09-mockup-*.dc.html`.

Đợt sửa CW-09 vòng 2 đã so lại 17 mục trong phiếu bàn giao. Font Montserrat và Quicksand được lưu trong `assets/fonts/` với cả bộ Latin và tiếng Việt; web không tải font từ bên ngoài. Ảnh đối chiếu mới có tiền tố `20261203_CW-09_v2_` trong `handoff/shots/`.

`handoff/docs/current-workspace/` là tài liệu nội bộ có thể chứa Excel thật và phải nằm ngoài commit. Không thêm khách hàng thật, token hoặc `.local/` vào repo công khai.
