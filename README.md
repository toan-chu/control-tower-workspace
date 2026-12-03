# Control Tower Workspace — bản test CW-13

Đây là bản test giao diện cho team Trustana xem và góp ý. Toàn bộ lô, cước, chứng từ và tên hiển thị đều là dữ liệu giả công khai. Bản này không đăng nhập và không kết nối SharePoint hoặc Microsoft Graph; chưa dùng để xử lý lô thật.

## Mở web

- [Trang test trên GitHub Pages](https://toan-chu.github.io/control-tower-workspace/)
- Trên máy: tại gốc repo chạy `python -m http.server 8080`, rồi mở `http://localhost:8080/`.
- Laptop mở `#/Main`, điện thoại mở `#/Phone`. Các trang khác đi theo liên kết hoặc đường dẫn hash. Không có bước build.

Hướng dẫn cho team không làm kỹ thuật: [docs/HUONG-DAN-TEST.md](docs/HUONG-DAN-TEST.md).

## Các trang và việc có thể thử

Laptop có Dashboard, Lô hàng, Chi tiết lô, Yêu cầu mới, Follow-up, Danh bạ, Case, Góp ý, Quản trị và Công thức giá. Điện thoại có chín màn hình tương ứng trong mockup: Dashboard, Lô hàng, Chi tiết lô, Yêu cầu mới, Follow-up, Danh bạ, Case, Quản trị và Công thức giá. Dải **Bản test – dữ liệu giả** nằm sau nội dung trang, có **Đặt lại dữ liệu mẫu** và **Xuất góp ý**.

Trên laptop, bảy tab đầu trang đi giữa Dashboard, Lô hàng, Follow-up, Danh bạ, Case, Góp ý và Quản trị. Bật dấu **?** để rê chuột vào một khối và đọc giải thích; VI/EN được giữ khi đổi trang. Dashboard có ba ô số mở danh sách lô với bộ lọc sẵn. Lô hàng mở Chi tiết lô; ở đó có năm tab, mốc công việc và chứng từ. Yêu cầu mới có sáu nút dẫn tới từng phần, báo giá và hộp WIN kiểm số JOB. Follow-up có kéo thả và Hoàn tác. Quản trị có Mẫu mốc, người dùng và liên kết sang Công thức giá. Trên điện thoại dùng thanh điều hướng cuối màn hình.

Các thao tác nghiệp vụ trên mockup chỉ minh hoạ luồng làm việc. Đặc biệt, hộp WIN và nhãn “SharePoint” không tạo lô hay thư mục thật. **Góp ý đã gửi** được lưu trong trình duyệt trên máy đó; nút **Xuất góp ý** tải tệp JSON chứa góp ý để gửi lại cho user. Nút **Đặt lại dữ liệu mẫu** xoá góp ý đã lưu trên máy đó.

## Cấu trúc và giới hạn

`ui/*.dc.html` là bản sao nguyên văn của mockup trong `handoff/docs/SPEC-CW09-mockup-*.dc.html`; không sửa giao diện ở đây. `runtime/` dùng Preact 10.27.2 (MIT) và htm 3.1.1 (Apache-2.0) lưu tại `vendor/` để dựng trực tiếp mockup, điều hướng bằng hash và nối các thao tác bản test. Font Montserrat và Quicksand nằm tại `assets/fonts/`; không tải thư viện hay font từ CDN. Bản đồ đọc dữ liệu địa lý tại chỗ. Dữ liệu giả ban đầu nằm trong `data/`.

Bản Graph cũ được giữ bằng tag `cw08-graph-baseline`. Không đụng list `AOG_`, không commit dữ liệu khách hàng, token, `.local/` hoặc file Excel. Việc nối SharePoint và đăng nhập thuộc phiếu sau, sau khi team duyệt giao diện.

## Kiểm thử

Khi server đang chạy tại cổng 8080:

```text
node --test tests/runtime.test.mjs
node tests/e2e/cw13.interactions.mjs
node tests/e2e/cw13.capture.mjs
python tests/compare_cw13.py
```

Phép so ảnh mở web và DOM chuẩn `tests/ref/<tên>.html` trong cùng Chrome, cùng `tests/ref/fonts-test.css`, chặn mạng ngoài và che bản đồ/đồng hồ. Ngưỡng là ≤1,5% điểm ảnh mỗi trang và chiều cao laptop lệch ≤8px. Tệp PNG gốc trong `tests/ref/` chỉ dùng để xem bằng mắt vì khác nền tảng vẽ font. Ảnh web, ảnh sau bấm thử và ảnh khác biệt nằm trong `handoff/shots/`; số đo từng trang nằm trong AUDIT của phiếu CW-13.
