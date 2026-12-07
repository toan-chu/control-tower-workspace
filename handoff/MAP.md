# Bản đồ Control Tower Workspace

Cập nhật 2026-12-07 bởi claude, sau khi dọn repo. Bản Graph cũ (MSAL, `js/app.js`, list `CT_*`) đã bỏ; xem lại ở tag `cw08-graph-baseline`.

`index.html` tải `runtime/main.js`. Bộ đọc lấy địa chỉ sau `#/`, tra `runtime/routes.js` ra tên file trang, đọc `ui/<Tên>.dc.html` (file chép nguyên văn từ artifact Claude Design) và vẽ bằng Preact + htm trong `vendor/`. Sau trang đầu, bộ đọc tải sẵn các trang cùng khổ (laptop hoặc điện thoại) lúc trình duyệt rảnh.

```text
Trình duyệt → index.html → runtime/main.js ─┬─ runtime/routes.js   (#/shipments → BangLo)
                                            ├─ ui/*.dc.html         (giao diện + logic bấm của trang)
                                            ├─ vendor/              (Preact, htm)
                                            └─ runtime/store.js     (thay đổi bản test trong localStorage, khoá "cw09:")
logic/*.mjs + data/*.json: quy tắc nghiệp vụ và dữ liệu giả, có test; chưa nối vào giao diện.
tools/design-build/: nguồn để claude sửa artifact (không chạy trên web). tools/checks/: chụp ảnh chuẩn, rà tooltip, so chế độ sáng.
```

GitHub Pages phục vụ trực tiếp từ `main` / root, không có bước build. Chưa đăng nhập, chưa gọi Graph/SharePoint.

Quy ước:
- Không sửa `ui/` trực tiếp. Claude sửa trên artifact rồi chép vào; tên file giữ đúng tên trên artifact.
- Địa chỉ trang là tiếng Anh và khai trong `runtime/routes.js`. Thêm trang mới thì thêm một dòng ở đó.
- Ảnh test sinh ra ở `tests/output/` (không commit). Ảnh chuẩn từ artifact ở `tests/ref/`.
- Chế độ tối: màu viết dạng `var(--x, mã-sáng)`; giá trị tối khai ở `.th.dk` (trong CSS dùng chung của mỗi trang). Khoá `localStorage`: `ct-lang`, `ct-dark`, `ct-explain`, `ct-user`, `ct-contact-edits`, `cw09:*` (dữ liệu bản test).
