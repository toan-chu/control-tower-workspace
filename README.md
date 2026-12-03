# Control Tower Workspace — bản test CW-12

Đây là bản test giao diện cho Trustana với dữ liệu giả công khai. Web không yêu cầu đăng nhập, không kết nối SharePoint hoặc Microsoft Graph, và không dùng để xử lý lô hàng thật. Dải “Bản test – dữ liệu giả” luôn hiện trên trang, có nút **Đặt lại dữ liệu mẫu** và **Xuất góp ý**.

## Mở web

- [GitHub Pages](https://toan-chu.github.io/control-tower-workspace/).
- Trên máy: chạy `python -m http.server 8080` ở gốc repo, rồi mở `http://localhost:8080/`.
- Trang mặc định là `#/Main` trên laptop và `#/Phone` trên điện thoại rộng tối đa 600 px. Có thể gõ trực tiếp hai đường dẫn này. Web chỉ cần HTML, CSS và JavaScript, không có bước build.

## Phạm vi hiện tại

CW-12 đọc trực tiếp 27 file mockup từ `ui/*.dc.html`. Các file này là bản sao nguyên byte của `handoff/docs/SPEC-CW09-mockup-*.dc.html`; bộ chạy `runtime/` dựng giao diện và chuyển các liên kết `.dc.html` thành hash route. Mọi lỗi bộ chạy phải sửa trong `runtime/`, không sửa file `ui/`.

Dashboard laptop và điện thoại đã được kiểm tương tác: chọn lô, bàn phím, tab phương tiện, bản đồ, bộ lọc, Tra nhanh, đổi VI/EN và chú thích. Các trang còn lại có thể mở qua liên kết, nhưng chưa được nghiệm thu giao diện hoặc nghiệp vụ ở CW-12. Phần tách dữ liệu và logic mockup sẽ thực hiện ở CW-13.

Font Montserrat và Quicksand dùng file trong `assets/fonts/`. Bộ chạy dùng Preact 10.27.2 (MIT) và htm 3.1.1 (Apache-2.0) tại `vendor/`, không tải thư viện hoặc font từ CDN lúc chạy. Bản đồ dùng `assets/geo/countries.json` khi mockup yêu cầu đường dẫn riêng của artifact.

## Kiểm thử

Khi server ở cổng 8080, chạy:

```text
node --test tests/runtime.test.mjs
node tests/e2e/cw12.capture.mjs
python tests/compare_cw12.py
node tests/e2e/cw12.video.mjs
```

Hai lệnh đầu kiểm chức năng và chụp ảnh Chrome 1440×900, 390×844. Lệnh so ảnh tạo ảnh khác biệt ở `handoff/shots/`. Ảnh chuẩn, font chụp và cách che vùng động nằm trong `tests/ref/README.md`. Video được giữ ở `.local/CW-12-Dashboard-clicks.webm`, không đưa lên Git.

**Giới hạn đang chờ soát:** So ảnh với PNG chuẩn gốc hiện vượt ngưỡng 1,5%. Chụp lại chính DOM chuẩn của Claude bằng cùng Chrome cũng vượt ngưỡng tương tự; runtime so với DOM chuẩn chụp lại lệch dưới 1%. Số đo và câu hỏi cho Claude nằm trong phiếu `handoff/20261203_CW-12_chay-thang-mockup.md`.

Không commit dữ liệu khách hàng thật, token, `.local/` hoặc file Excel. Bản Graph cũ được giữ bằng tag `cw08-graph-baseline`; không đụng các list `AOG_`.
