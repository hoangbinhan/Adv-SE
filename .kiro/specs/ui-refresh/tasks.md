# Implementation Plan – Làm mới giao diện

- [x] 1. Font và bảng màu
- [x] 1.1 Thêm `@fontsource/be-vietnam-pro`, nạp 4 độ đậm trong `main.tsx`
  - _Requirements: 1.1_
- [x] 1.2 Khai báo token màu, bo góc, nền trang trong `index.css`
  - _Requirements: 1.2, 1.3_

- [x] 2. Thành phần nền: `Button`, `Input`, `Card`, `Badge`, `Dialog`, `Alert`, `Table`, `PageHeader`, `Empty`, `LevelBadge`, `StatCard`, `Avatar`
  - _Requirements: 1.2, 2.3, 4.2, 4.3_

- [x] 3. `Layout` mới: logo, nav dạng pill, ô tài khoản; menu di động giữ nguyên hành vi
  - _Requirements: 2.1, 2.2_

- [x] 4. `AuthShell` cho đăng nhập và đăng ký
  - _Requirements: 3.1, 3.2_

- [x] 5. Trang giáo viên: danh sách đề dạng lưới có dải màu, nhãn mức độ trong ngân hàng và trong đề, ô số liệu ở trang kết quả
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 6. Trang học sinh: vào thi, làm bài (đồng hồ đổi màu, thanh tiến độ, phương án dạng thẻ), kết quả
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 7. Chạy lại Playwright, so sánh ảnh trước/sau, nhãn nút giữ nguyên
  - _Requirements: 6.1_
