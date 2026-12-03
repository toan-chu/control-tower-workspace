# Control Tower Workspace

[English](README.md) · **Tiếng Việt**

Web điều phối lô hàng cho team CX logistics Trustana. Hiện là **bản test giao diện**: toàn bộ lô, cước, chứng từ và tên hiển thị là dữ liệu giả công khai; chưa đăng nhập, chưa kết nối SharePoint, chưa dùng cho lô thật.

## Mở web

- Trên mạng: <https://toan-chu.github.io/control-tower-workspace/>
- Trên máy: tại gốc repo chạy `python -m http.server 8080`, rồi mở `http://localhost:8080/`. Không có bước build.
- Hướng dẫn cho team test: [docs/HUONG-DAN-TEST.md](docs/HUONG-DAN-TEST.md).

## Địa chỉ các trang

Mở web không kèm địa chỉ thì laptop vào Dashboard, điện thoại vào bản điện thoại. Địa chỉ cũ kiểu `#/GopY` vẫn mở được và tự đổi sang địa chỉ mới.

| Trang | Laptop | Điện thoại |
|---|---|---|
| Dashboard | `#/dashboard` | `#/m` |
| Lô hàng | `#/shipments` | `#/m/shipments` |
| Chi tiết lô | `#/shipment` | `#/m/shipment` |
| Yêu cầu mới | `#/new-request` | `#/m/new-request` |
| Follow-up | `#/follow-up` | `#/m/follow-up` |
| Danh bạ | `#/contacts` | `#/m/contacts` |
| Case | `#/cases` | `#/m/cases` |
| Quản trị | `#/admin` | `#/m/admin` |
| Bảng tính giá | `#/price-sheet` | `#/m/price-sheet` |
| Góp ý | `#/feedback` | — |

Dải **Bản test – dữ liệu giả** cuối trang có **Đặt lại dữ liệu mẫu** (xoá thay đổi đã lưu trên máy đó) và **Xuất góp ý** (tải tệp JSON chứa góp ý để gửi lại cho Ryan). Các thao tác nghiệp vụ chỉ minh hoạ luồng làm việc; hộp WIN và nhãn "SharePoint" không tạo lô hay thư mục thật.

## Nguyên lý hoạt động

Giao diện được thiết kế và duyệt trên Claude Design (artifact). Web chạy **chính các file thiết kế đó**, không có bước lập trình viên vẽ lại, nên web luôn giống bản đã duyệt.

```
Claude Design (artifact)  ──chép nguyên văn──►  ui/*.dc.html  ──►  runtime/ đọc và vẽ  ──►  trình duyệt
   nơi duyệt, comment                              file thiết kế       (bộ đọc nhỏ + Preact)
```

Quy trình sửa giao diện:
1. Ryan comment trên artifact.
2. Claude sửa trên artifact; Ryan xem và đồng ý.
3. Claude chép file vào `ui/`, chạy test và so ảnh với artifact (ngưỡng ≤ 1,5 %), rồi mới đưa lên web.

Vì sao chọn cách này: lần CW-09, giao diện được viết lại từ mockup và lệch rất nhiều so với bản đã duyệt. Chạy thẳng file thiết kế bỏ bước viết lại, nên không còn chỗ để lệch.

Tốc độ (đo trên Chrome, mạng có độ trễ 150 ms): trang đầu hiện sau khoảng 1 giây; sau đó web tải sẵn các trang còn lại lúc rảnh, nên chuyển trang mất dưới 0,1 giây. Mỗi file trang 50–80 KB, GitHub Pages nén còn khoảng một phần ba khi gửi đi.

Giới hạn và cách giữ cho bền:
- **Định dạng file do Claude Design quy định.** Nếu sau này Claude Design đổi cách viết file, các file đang có trong `ui/` vẫn chạy bình thường, vì bộ đọc và file nằm sẵn trong repo, không phụ thuộc Claude Design lúc chạy. Chỉ file mới chép về mới có thể cần sửa bộ đọc; test và phép so ảnh báo đỏ ngay lúc chép.
- **Logic nằm trong file thiết kế.** Quy tắc nghiệp vụ được tách dần sang `logic/` và `data/` (có test), để file thiết kế chỉ còn giao diện.
- **Dung lượng.** Mỗi file trang lặp lại khối CSS chung và chứa dữ liệu giả. Trước khi nối SharePoint sẽ gom CSS dùng chung, tách dữ liệu, và thêm kiểm tra dung lượng/tốc độ vào bộ test.

## Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `ui/` | Mỗi trang một file `.dc.html` chép nguyên văn từ artifact (tên file giữ đúng như trên artifact). Không sửa trực tiếp ở đây. |
| `runtime/` | Bộ đọc: `main.js` đọc và vẽ trang, `routes.js` bảng địa chỉ → trang, `store.js` lưu thay đổi của bản test trong trình duyệt, cùng 2 file CSS nền và font. |
| `vendor/` | Preact 10.27.2 (MIT) và htm 3.1.1 (Apache-2.0), lưu sẵn, khoảng 13 KB. Không tải gì từ mạng ngoài. |
| `logic/` | Quy tắc nghiệp vụ viết riêng, không phụ thuộc giao diện (bài học, mẫu mốc, follow-up, danh bạ, bảng giá, góp ý) và chữ VI/EN. |
| `data/` | Dữ liệu giả ban đầu. Không chứa dữ liệu khách hàng. |
| `assets/` | Font Montserrat, Quicksand và dữ liệu bản đồ. |
| `tests/` | Bộ test; `tests/ref/` là ảnh chuẩn chụp từ artifact. Ảnh test sinh ra nằm ở `tests/output/` (không commit). |
| `docs/` | Hướng dẫn cho người dùng. |
| `handoff/` | Phiếu giao việc và luật làm việc giữa Claude và Codex. |

Quy định: không đụng list `AOG_`, không commit dữ liệu khách hàng, token, `.local/` hoặc file Excel. Bản Graph cũ giữ ở tag `cw08-graph-baseline`. Đăng nhập Microsoft và nối SharePoint làm sau khi team duyệt giao diện.

## Kiểm thử

Khi server đang chạy ở cổng 8080:

```text
node --test tests/runtime.test.mjs      # bộ đọc, địa chỉ, 27 file trang
node --test tests/logic.test.mjs        # quy tắc nghiệp vụ
node tests/e2e/interactions.mjs         # 17 nhóm thao tác bấm thử
node tests/e2e/capture.mjs              # chụp web và ảnh chuẩn
python tests/compare.py                 # so ảnh, ngưỡng ≤ 1,5 %
```

Cách so ảnh và ngưỡng: xem [tests/ref/README.md](tests/ref/README.md).
