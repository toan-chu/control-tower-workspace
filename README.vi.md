<h1><img src="icons/icon.svg" width="44" align="top" alt=""> Control Tower Workspace</h1>

[English](README.md) · **Tiếng Việt**

Không gian làm việc điều phối lô hàng cho team CX logistics Trustana.

> 🧪 **Bản test.** Toàn bộ lô, cước, chứng từ và tên đều là dữ liệu giả. Chưa đăng nhập, chưa nối SharePoint, chưa dùng cho lô thật.

- [👤 Phần 1 — Dành cho người dùng](#-phần-1--dành-cho-người-dùng)
- [🛠️ Phần 2 — Dành cho người làm kỹ thuật](#️-phần-2--dành-cho-người-làm-kỹ-thuật)

---

## 👤 Phần 1 — Dành cho người dùng

### 🌐 Mở web

👉 **<https://toan-chu.github.io/control-tower-workspace/>**

Dùng Chrome hoặc Edge, trên laptop hay điện thoại đều được. Laptop mở vào trang Điều hành; điện thoại mở bản lite (Điều hành, Lô hàng, Follow-up, Danh bạ, Yêu cầu mới). Hướng dẫn test chi tiết: [docs/HUONG-DAN-TEST.md](docs/HUONG-DAN-TEST.md).

### 🧭 Các trang

| | Trang | Dùng để | Laptop | Điện thoại |
|---|---|---|---|---|
| 📊 | Điều hành | Tình hình trong ngày: lô hàng, việc sắp đến hạn, bản đồ | `#/dashboard` | `#/m` |
| 📦 | Lô hàng | Danh sách lô, bộ lọc | `#/shipments` | `#/m/shipments` |
| 🔎 | Chi tiết lô | Mốc công việc, chứng từ, bài học của một lô | `#/shipment` | `#/m/shipment` |
| ➕ | Yêu cầu mới | Tạo yêu cầu, báo giá, kiểm WIN | `#/new-request` | `#/m/new-request` |
| 📌 | Follow-up | Bảng việc đang mở, kéo thả, Hoàn tác | `#/follow-up` | `#/m/follow-up` |
| 📇 | Danh bạ | Hãng bay, đại lý, file | `#/contacts` | `#/m/contacts` |
| 📚 | Case | Bài học từ các lô đã làm | `#/cases` | — |
| ⚙️ | Quản trị | Mẫu mốc, người dùng | `#/admin` | — |
| 🧮 | Bảng tính giá | Tính giá OBC | `#/price-sheet` | — |
| 💬 | Góp ý | Gửi nhận xét về web | `#/feedback` | — |

### ✨ Mẹo

- 🌏 Nút **VI / EN** trên đầu trang đổi ngôn ngữ; đổi trang vẫn giữ.
- 🌙 Nút sáng/tối trên đầu trang (trên điện thoại nằm cạnh VI/EN) đổi giao diện cho mọi trang.
- ↩️ **Ctrl+Z** hoàn tác thao tác vừa làm trên trang, **Ctrl+Y** làm lại.
- ❓ Bật **?** rồi rê chuột vào một khối để đọc khối đó dùng làm gì.
- ↩️ Ở Follow-up, thẻ kéo nhầm có thể kéo lại hoặc bấm Hoàn tác.

### 💬 Gửi góp ý

1. Viết nhận xét ở trang **Góp ý** (được lưu trong trình duyệt của bạn).
2. Bấm **Xuất góp ý** ở dải cuối trang.
3. Gửi tệp vừa tải về cho Ryan.

**Đặt lại dữ liệu mẫu** xoá mọi thay đổi bạn đã làm trên máy đó.

---

## 🛠️ Phần 2 — Dành cho người làm kỹ thuật

### 🧩 Cách hoạt động

```
Claude Design (artifact)  ──chép nguyên văn──►  ui/*.dc.html  ──►  runtime/  ──►  HTML trong trình duyệt
   thiết kế, duyệt, comment                       file thiết kế      bộ đọc        (vẽ ra lúc mở trang)
                                                ╰──────────── tất cả nằm trong repo này ────────────╯
```

Giao diện được thiết kế và duyệt trên Claude Design. Mỗi trang lưu thành một file `.dc.html`, chép nguyên văn vào `ui/`. Bộ đọc nhỏ trong `runtime/` (khoảng 200 dòng, cùng thư viện Preact) đọc các file đó ngay trong trình duyệt và vẽ ra trang. Không ai gõ lại thiết kế thành code, nên web luôn giống bản đã duyệt.

File `.dc.html` là HTML có thêm vài thẻ riêng. Trình duyệt không tự hiển thị được (sẽ thấy nguyên chữ `{{...}}`); bộ đọc điền dữ liệu vào:

```html
<x-dc>
  <sc-for list="{{rows}}" as="r">          <!-- lặp -->
    <tr><td>{{r.job}}</td></tr>            <!-- điền giá trị -->
  </sc-for>
  <sc-if value="{{open}}">…</sc-if>        <!-- ẩn / hiện -->
  <dc-import name="Header"></dc-import>    <!-- dùng lại file khác -->
</x-dc>
<script data-dc-script>
  class Component extends DCLogic { renderVals(){ return {rows:…, open:…}; } }
</script>
```

**Sao không viết HTML thường?** Đã thử ở phiếu CW-09: viết tay lại 27 màn hình đã thiết kế làm rơi hàng trăm chi tiết nhỏ (khoảng cách, chuyển động, trạng thái) và lệch xa bản duyệt. Chạy thẳng file thiết kế bỏ hẳn bước đó.

### 📁 Thư mục

| Thư mục | Nội dung |
|---|---|
| `ui/` | Mỗi trang một file `.dc.html` chép từ artifact, tên giữ đúng như trên artifact. Sửa trên Claude Design, không sửa ở đây. |
| `runtime/` | `main.js` bộ đọc, `routes.js` bảng địa chỉ → trang, `store.js` lưu thay đổi bản test trong trình duyệt, CSS nền và font. |
| `vendor/` | Preact 10.27.2 (MIT) và htm 3.1.1 (Apache-2.0), lưu sẵn (~13 KB). |
| `logic/` | Quy tắc nghiệp vụ tách khỏi giao diện, có test, và chữ VI/EN. |
| `data/` | Dữ liệu giả. Không có dữ liệu khách hàng. |
| `assets/` | Font và dữ liệu bản đồ. |
| `tests/` | Bộ test. `tests/ref/` là ảnh chuẩn chụp từ artifact; `tests/output/` là ảnh test sinh ra (không commit). |
| `tools/` | `design-build/`: nguồn Claude dùng để sửa artifact Claude Design; `checks/`: chụp ảnh chuẩn và rà soát. Web không dùng thư mục này. |
| `handoff/` | Phiếu giao việc và luật làm việc giữa Claude và Codex; `handoff/MAP.md` là bản đồ code. |

### ▶️ Chạy và kiểm thử

```text
python -m http.server 8080              # rồi mở http://localhost:8080/
node --test tests/runtime.test.mjs      # bộ đọc, địa chỉ, 24 file trang
node --test tests/logic.test.mjs        # quy tắc nghiệp vụ
node tests/e2e/interactions.mjs         # 20 nhóm thao tác bấm thử
node tests/e2e/capture.mjs              # chụp web và ảnh chuẩn
python tests/compare.py                 # so ảnh, mỗi trang lệch ≤ 1,5 %
```

Sửa giao diện: comment trên artifact → sửa trên Claude Design → chép file vào `ui/` → toàn bộ test và so ảnh đạt → push. Thêm trang mới: thêm một dòng vào `runtime/routes.js`. Địa chỉ cũ (`#/GopY`) vẫn mở được và tự đổi sang địa chỉ mới.

### 📈 Tốc độ và số người dùng

- Trang đầu hiện sau khoảng 1 giây trên mạng có độ trễ 150 ms; các trang khác tải sẵn lúc rảnh, chuyển trang dưới 0,1 giây.
- Web là file tĩnh trên GitHub Pages, máy của từng người tự vẽ trang, nên 10–15 người dùng nội bộ còn rất xa giới hạn ([giới hạn GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): web tối đa 1 GB, băng thông mềm 100 GB/tháng; một lượt mở đủ các trang khoảng 1 MB).

### 🔒 Rủi ro lâu dài

- **Claude Design đổi định dạng file.** Web không sập: file và bộ đọc trong repo là bản cố định, lúc chạy không gọi tới Claude Design. Chỉ file mới chép về mới có thể dùng cú pháp mới; test báo đỏ ngay lúc chép, khi đó sửa bộ đọc (thường là sửa nhỏ).
- **Logic nằm trong file thiết kế.** Đang tách dần sang `logic/` và `data/`, có test.
- **Dung lượng.** CSS chung và dữ liệu giả đang lặp lại ở từng trang; sẽ tách ra trước khi nối SharePoint.
- **Repo công khai.** Code được để công khai có chủ đích: không bao giờ commit bí mật, dữ liệu khách hàng hay token. Dữ liệu thật sẽ nằm sau lớp đăng nhập Microsoft.

### 🤝 Người khác làm tiếp

Ai biết HTML và JavaScript đều bảo trì được: file `ui/` là HTML đọc được, bộ đọc ngắn (khoảng 200 dòng), Preact là thư viện phổ biến. Không có quyền vào Claude Design thì vẫn sửa thẳng file trong `ui/` được; cái giá duy nhất là trang đó không còn lấy artifact làm bản gốc. Quy định: không đụng list `AOG_`; không commit dữ liệu khách hàng, token, `.local/` hoặc file Excel. Bản Graph cũ giữ ở tag `cw08-graph-baseline`.
