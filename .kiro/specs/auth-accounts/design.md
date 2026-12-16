# Design Document – Tài khoản và phân quyền

## Overview
Xác thực bằng JWT không trạng thái; mỗi request đi qua `JwtAuthGuard` (toàn cục) → `RolesGuard`. `JwtStrategy.validate()` đọc lại user từ Postgres để chặn ngay tài khoản bị khóa hoặc đổi vai trò (BR-30, BR-27), thay vì tin payload.

## Architecture
```mermaid
sequenceDiagram
  participant B as Browser
  participant A as AuthController
  participant S as AuthService
  participant DB as Postgres
  B->>A: POST /api/auth/login {username, password}
  A->>S: validate
  S->>DB: findUnique(username lowercased)
  S-->>A: user (locked? -> 401 ACCOUNT_LOCKED)
  A-->>B: {accessToken, user}
  B->>A: GET /api/... (Bearer)
  Note over A: JwtAuthGuard -> JwtStrategy.validate() reloads user\nRolesGuard checks @Roles()
```

## Components and Interfaces
| Thành phần | Trách nhiệm |
|---|---|
| `AuthController` | `POST /auth/login`, `POST /auth/register` (`@Public`), `GET /auth/me` |
| `AuthService` | so khớp bcrypt, ký JWT `{sub, role}` hạn 12h |
| `JwtStrategy` | nạp user, ném `UnauthorizedException` nếu không tồn tại/bị khóa |
| `RolesGuard` + `@Roles()` | chặn theo vai trò (403) |
| `AdminUsersController` | `GET /admin/users`, `POST /admin/users` (tạo TEACHER, STUDENT hoặc ADMIN; mặc định TEACHER), `PATCH /admin/users/:id` với `{locked?, role?, password?, fullName?}` |
| `ProfileController` | `PATCH /me` `{fullName?, currentPassword?, newPassword?}` |
| `UsersService.lock()` | khóa user rồi gọi `GradingService.autoSubmitForUser()` (BR-27) |
| Frontend | `AuthProvider` (context + localStorage), `RequireRole` route guard, trang `LoginPage`, `RegisterPage`, `ProfilePage`, `AdminUsersPage` |

## Data Models
```prisma
model User {
  id           String   @id @default(uuid())
  username     String   @unique   // lưu chữ thường
  passwordHash String
  fullName     String
  role         Role     @default(STUDENT)
  locked       Boolean  @default(false)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}
enum Role { ADMIN TEACHER STUDENT }
```

## Error Handling
| Mã | HTTP | Thông điệp |
|---|---|---|
| `INVALID_CREDENTIALS` | 401 | Tên đăng nhập hoặc mật khẩu không đúng |
| `ACCOUNT_LOCKED` | 401 | Tài khoản đã bị khóa |
| `USERNAME_TAKEN` | 409 | Tên đăng nhập đã được sử dụng |
| `FORBIDDEN` | 403 | Bạn không có quyền thực hiện thao tác này |
| `LAST_ADMIN` | 400 | Không thể khóa hoặc hạ quyền ADMIN của chính bạn |

## Testing Strategy
- E2E: đăng ký trùng tên → 409; đăng nhập tài khoản khóa → 401; học sinh gọi `/admin/users` → 403; khóa học sinh đang làm bài → lượt bị tự nộp.
- Seed tạo sẵn `admin/admin123`, `gv01/gv123456`, `hs01/hs123456` để demo (đổi mật khẩu khi deploy).
