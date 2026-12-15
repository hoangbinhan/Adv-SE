# Implementation Plan – Tài khoản và phân quyền

- [ ] 1. Mô hình dữ liệu User và seed tài khoản mẫu
  - Thêm `User`, enum `Role` vào `schema.prisma`, migration đầu tiên
  - Seed `admin`, `gv01`, `hs01` với mật khẩu băm bcrypt
  - _Requirements: 1.1, 5.1_

- [ ] 2. Xác thực JWT
- [ ] 2.1 `AuthService` đăng nhập/đăng ký, chuẩn hóa username chữ thường
  - _Requirements: 1.1, 1.2, 1.4, 2.1, 2.2, 2.3_
- [ ] 2.2 `JwtStrategy` nạp lại user mỗi request, chặn tài khoản khóa; `JwtAuthGuard` toàn cục với `@Public()`
  - _Requirements: 5.2, 1.4_
- [ ] 2.3 `RolesGuard` + `@Roles()`; bộ lọc lỗi trả `{code, message}` tiếng Việt
  - _Requirements: 5.3, 5.4_

- [ ] 3. Quản trị tài khoản (ADMIN)
- [ ] 3.1 Liệt kê, tìm, lọc; tạo giáo viên; đổi vai trò; đặt lại mật khẩu
  - _Requirements: 3.1, 3.4_
- [ ] 3.2 Khóa/mở khóa; chặn tự khóa; khóa thì tự nộp lượt đang làm
  - _Requirements: 3.2, 3.3_

- [ ] 4. Hồ sơ cá nhân: đổi họ tên, đổi mật khẩu có xác nhận mật khẩu cũ
  - _Requirements: 4.1_

- [ ] 5. Giao diện
  - `LoginPage`, `RegisterPage`, `ProfilePage`, `AdminUsersPage`, `AuthProvider`, `RequireRole`, menu theo vai trò
  - _Requirements: 1.1, 1.3, 2.1, 3.1, 4.1_

- [ ] 6. Kiểm thử e2e cho đăng ký trùng, tài khoản khóa, phân quyền
  - _Requirements: 1.4, 2.2, 5.3_
