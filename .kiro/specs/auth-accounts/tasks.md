# Implementation Plan – Tài khoản và phân quyền

- [x] 1. Mô hình dữ liệu User và seed tài khoản mẫu
  - Thêm `User`, enum `Role` vào `schema.prisma`, migration đầu tiên
  - Seed `admin`, `gv01`, `hs01` với mật khẩu băm bcrypt
  - _Requirements: 1.1, 5.1_

- [x] 2. Xác thực JWT
- [x] 2.1 `AuthService` đăng nhập/đăng ký, chuẩn hóa username chữ thường
  - _Requirements: 1.1, 1.2, 1.4, 2.1, 2.2, 2.3_
- [x] 2.2 `JwtStrategy` nạp lại user mỗi request, chặn tài khoản khóa; `JwtAuthGuard` toàn cục với `@Public()`
  - _Requirements: 5.2, 1.4_
- [x] 2.3 `RolesGuard` + `@Roles()`; bộ lọc lỗi trả `{code, message}` tiếng Việt
  - _Requirements: 5.3, 5.4_

- [x] 3. Quản trị tài khoản (ADMIN)
- [x] 3.1 Liệt kê, tìm, lọc; tạo giáo viên; đổi vai trò; đặt lại mật khẩu
  - _Requirements: 3.1, 3.4_
- [x] 3.2 Khóa/mở khóa; chặn tự khóa; khóa thì tự nộp lượt đang làm
  - _Requirements: 3.2, 3.3_

- [x] 4. Hồ sơ cá nhân: đổi họ tên, đổi mật khẩu có xác nhận mật khẩu cũ
  - _Requirements: 4.1_

- [x] 5. Giao diện
  - `LoginPage`, `RegisterPage`, `ProfilePage`, `AdminUsersPage`, `AuthProvider`, `RequireRole`, menu theo vai trò
  - _Requirements: 1.1, 1.3, 2.1, 3.1, 4.1_

- [x] 6. Kiểm thử e2e cho đăng ký trùng, tài khoản khóa, phân quyền
  - _Requirements: 1.4, 2.2, 5.3_

- [x] 7. ADMIN tạo được tài khoản học sinh: thêm lựa chọn "Học sinh" trong hộp Tạo tài khoản, e2e tạo và đăng nhập
  - _Requirements: 3.5_
