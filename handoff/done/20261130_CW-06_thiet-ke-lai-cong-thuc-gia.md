Mã: CW-06
Mạch: CW - Control Tower Workspace
Người làm: codex
Người soát: claude
Trạng thái: đóng-đạt
Vòng: 1/2

## ĐỀ BÀI
User không chấp nhận thẩm mỹ trang Công thức giá CW-05. Ảnh phản hồi cho thấy nhiều khối form mở cùng lúc, nhãn lặp lại, mã cấu hình kỹ thuật lộ ra, màn hình dài và rối. Thiết kế lại trang này cho Pricing/Admin nhìn được trình tự tính và sửa một bước mà không phải quét toàn bộ form. Giữ công thức, phiên bản, quyền và dữ liệu SharePoint hiện có; không xoá dữ liệu.

## THIẾT KẾ
Danh sách bên trái là các bước tính gọn: số thứ tự, tên, loại và mô tả một dòng. Chỉ một bước mở phần sửa cùng lúc; thao tác kéo đổi thứ tự và ↑/↓ vẫn dùng được. Các giá trị có sẵn trong Settings chọn bằng tên tiếng Việt, không bắt người dùng gõ khóa nội bộ. Bên phải là bản xem thử có tổng tiền nổi bật, trọng lượng và từng dòng tiền; trên điện thoại chuyển xuống dưới. Cam dùng cho số bước và điểm nhấn thương hiệu, tím cho thao tác chính. Không thêm animation cản thao tác.

## KIỂM
Playwright bằng phiên TEST hiện có trên laptop 1366×768 và điện thoại 390×844: mở/sửa/đóng khối, đổi thứ tự, giữ bản nháp khi Làm mới, xem thử, không tràn ngang và nút tối thiểu 44 px. Chạy lại logic giá và luồng liên quan. Chỉ chụp ảnh đã che tên người dùng. Không bấm Dọn TEST; không sửa Title không phải TEST.

## AUDIT
[GIẢ ĐỊNH KỸ THUẬT] Giữ bộ máy giá và schema CW-05; chỉ đổi cách trình bày và nhập công thức.
Vì sao chọn: Phản hồi của user nhắm vào thẩm mỹ và độ dễ dùng của trang cấu hình, không thay quy tắc tính.
Sai thì làm lại: Nếu Pricing cần cách biểu diễn khác, thay bố cục editor và giữ cùng FormulaJson/phiên bản để không đổi báo giá cũ.

## HISTORY
### 2026-11-30
Đã đổi trang Công thức giá sang danh sách bước gọn. Chỉ một bước mở phần sửa; tên cấu hình hiển thị bằng tiếng Việt, kèm giá trị hiện có. Bản xem thử hiển thị tổng, trọng lượng và tiền theo từng bước. Trên điện thoại, bản xem thử xuống dưới và nút tạo yêu cầu nổi được ẩn khỏi trang quản trị này. Không đổi công thức tính, schema hay dữ liệu lô.

Kiểm trên máy thật: `npx playwright test cw05.spec.mjs --config playwright.config.mjs` đạt **2/2** (laptop 1366×768, điện thoại 390×844). Kịch bản có sửa/đóng một bước, kéo và nút đổi thứ tự, giữ bản nháp sau Làm mới, tính thử, lưu phiên bản, nút ≥44 px, không tràn ngang, không có lỗi trang. `node tests/price.test.mjs` đạt **9**, `node tests/paste.test.mjs` đạt **13**, `node --check js/app.js` đạt. Ảnh: `shots/20261130_CW-06_laptop_formula.png` và `shots/20261130_CW-06_phone_formula.png`; tên người dùng đã che. Bài test chỉ tạo dòng TEST trong CTTEST_PriceFormulas, không chạy Dọn TEST.

Giới hạn: chưa có đánh giá thẩm mỹ cuối từ user. Lỗi lọc dữ liệu của nút Dọn TEST ghi trong CW-05 vẫn còn, không dùng nút này.

-- codex - 2026-11-30 17:12 Asia/Saigon

### 2026-12-02
Đóng hành chính theo lệnh user vì CW-09 thay thế toàn bộ giao diện và môi trường chạy. Kết quả của bản cũ được giữ ở tag `cw08-graph-baseline`; trạng thái đóng này không có nghĩa bản Graph cũ còn đang phục vụ.
-- codex - 2026-12-02 17:14 Asia/Saigon
