# Bản đồ Control Tower Workspace

`index.html` tải MSAL lưu tại `lib/`, stylesheet và `js/app.js`. Người dùng đăng nhập Microsoft trước khi ứng dụng render. `js/config.js` giữ ID ứng dụng và site công khai; không có secret. `js/schema.js` định nghĩa toàn bộ list, cột và dữ liệu mẫu. `js/data/store.js` là cổng duy nhất tới Microsoft Graph, chứa cache phiên, `$batch`, khởi tạo schema, đọc, ghi, upload. `js/logic.js` chứa phép tính báo giá và luật. `js/app.js` dựng giao diện tiếng Việt, điều hướng hash và xử lý thao tác.

```text
Trình duyệt → MSAL → token delegated → store.js → Graph → site /sites/aog
              app.js ↔ store.js                  ├─ CT_* lists
              app.js → logic.js                  └─ CT_Documents
```

GitHub Pages phục vụ trực tiếp từ `main` / root, không có bước build. `sessionStorage` giữ ID và bản sao dữ liệu trong phiên, không phải nguồn dữ liệu gốc.
