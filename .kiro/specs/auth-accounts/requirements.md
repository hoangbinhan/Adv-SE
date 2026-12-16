# Requirements Document – Tài khoản và phân quyền

## Introduction
Spec này hiện thực **Spec 1 – Tài khoản** trong `requirements.md` gốc: đăng nhập theo vai trò, học sinh tự đăng ký, ADMIN quản trị tài khoản, hồ sơ cá nhân và kiểm tra quyền ở mọi yêu cầu. Nguồn: #[[file:requirements.md]]

## Glossary
- **Hệ thống**: backend NestJS + frontend React.
- **Tài khoản bị khóa**: `User.locked = true`.
- **Vai trò**: `ADMIN`, `TEACHER`, `STUDENT`.

## Requirements

### Requirement 1: Đăng nhập và đăng xuất
**User Story:** Là người dùng, tôi muốn đăng nhập bằng tên đăng nhập và mật khẩu, để dùng đúng chức năng của vai trò mình.

#### Acceptance Criteria
1. WHEN người dùng nhập đúng tên đăng nhập và mật khẩu THEN THE Hệ thống SHALL cấp JWT, trả thông tin vai trò và điều hướng tới trang chủ của vai trò đó. (FR-01)
2. WHEN người dùng nhập sai tên đăng nhập hoặc mật khẩu THEN THE Hệ thống SHALL báo "Tên đăng nhập hoặc mật khẩu không đúng" mà không tiết lộ trường nào sai.
3. WHEN người dùng bấm "Đăng xuất" THEN THE Hệ thống SHALL xóa phiên ở trình duyệt và quay về trang đăng nhập. (FR-01)
4. IF tài khoản bị khóa THEN THE Hệ thống SHALL từ chối đăng nhập với thông báo "Tài khoản đã bị khóa" và giữ nguyên dữ liệu. (BR-30)

### Requirement 2: Học sinh đăng ký
**User Story:** Là học sinh, tôi muốn tự tạo tài khoản, để vào thi bằng mã giáo viên gửi mà không phải chờ ai cấp.

#### Acceptance Criteria
1. WHEN học sinh gửi tên đăng nhập (có thể là mã học sinh), họ tên và mật khẩu hợp lệ THEN THE Hệ thống SHALL tạo tài khoản vai trò STUDENT và đăng nhập luôn. (FR-02)
2. IF tên đăng nhập đã tồn tại (không phân biệt hoa thường) THEN THE Hệ thống SHALL báo "Tên đăng nhập đã được sử dụng". (BR-30)
3. IF mật khẩu ngắn hơn 6 ký tự hoặc tên đăng nhập không thuộc `[A-Za-z0-9_.]{3,32}` THEN THE Hệ thống SHALL từ chối và chỉ rõ trường lỗi.

### Requirement 3: ADMIN quản trị tài khoản
**User Story:** Là ADMIN, tôi muốn tạo, khóa, đặt lại mật khẩu và đổi vai trò tài khoản, để nhà trường kiểm soát được ai dùng hệ thống.

#### Acceptance Criteria
1. THE Hệ thống SHALL chỉ cho ADMIN tạo tài khoản, khóa, mở khóa, đặt lại mật khẩu và đổi vai trò. (FR-03)
2. WHEN ADMIN khóa một tài khoản đang có lượt làm `IN_PROGRESS` THEN THE Hệ thống SHALL tự nộp các lượt đó và ngừng nhận câu trả lời. (BR-27)
3. IF ADMIN tự khóa hoặc tự hạ vai trò của chính mình THEN THE Hệ thống SHALL từ chối để luôn còn ít nhất một ADMIN.
4. THE Hệ thống SHALL cho ADMIN tìm tài khoản theo tên đăng nhập, họ tên và lọc theo vai trò.
5. WHEN ADMIN tạo tài khoản THE Hệ thống SHALL cho chọn vai trò Giáo viên, Học sinh hoặc Quản trị; mặc định là Giáo viên. Tài khoản học sinh do ADMIN tạo giống hệt tài khoản tự đăng ký. (FR-03)

### Requirement 4: Hồ sơ cá nhân (nên có)
**User Story:** Là người dùng, tôi muốn đổi họ tên và mật khẩu của mình, để thông tin đúng và tài khoản an toàn.

#### Acceptance Criteria
1. WHERE có trang hồ sơ THE Hệ thống SHALL cho đổi họ tên và đổi mật khẩu sau khi nhập đúng mật khẩu hiện tại. (FR-04)

### Requirement 5: Kiểm tra quyền
**User Story:** Là nhà trường, tôi muốn mọi yêu cầu đều được kiểm tra quyền, để dữ liệu chỉ đến đúng người được phép.

#### Acceptance Criteria
1. THE Hệ thống SHALL băm mật khẩu bằng bcrypt và không bao giờ trả mật khẩu băm qua API. (NFR-04)
2. THE Hệ thống SHALL xác thực JWT và kiểm tra tài khoản còn hoạt động ở mọi yêu cầu. (NFR-04)
3. IF người dùng truy cập chức năng hoặc dữ liệu không thuộc quyền THEN THE Hệ thống SHALL từ chối (403 với chức năng, 404 với dữ liệu của người khác). (NFR-04)
4. THE Hệ thống SHALL không cho ADMIN sửa điểm hay câu hỏi, và không cho giáo viên xem đề hoặc bài làm của giáo viên khác. (NFR-04)
