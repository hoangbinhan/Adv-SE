# Requirements Document – Nền tảng, chất lượng và triển khai

## Introduction
Gom các **yêu cầu phi chức năng** (NFR-01 … NFR-07) và việc đóng gói, kiểm thử tự động, triển khai lên AWS. Nguồn: #[[file:requirements.md]]

## Requirements

### Requirement 1: Hiệu năng và độ bền
#### Acceptance Criteria
1. THE Hệ thống SHALL chịu 100 học sinh làm bài đồng thời và lưu một câu trả lời dưới 1 giây. (NFR-01)
2. THE Hệ thống SHALL không mất câu đã lưu khi mất mạng, tải lại trang hoặc khởi động lại máy chủ (dữ liệu Postgres trên volume, tự nộp chạy lại khi khởi động). (NFR-02)
3. THE Hệ thống SHALL giữ sai lệch đồng hồ tối đa 2 giây. (NFR-03)

### Requirement 2: Bảo mật
#### Acceptance Criteria
1. THE Hệ thống SHALL băm mật khẩu và kiểm tra quyền ở mọi yêu cầu. (NFR-04)
2. THE Hệ thống SHALL đọc bí mật (JWT secret, mật khẩu CSDL) từ biến môi trường, không ghi vào mã nguồn.

### Requirement 3: Giao diện
#### Acceptance Criteria
1. THE Hệ thống SHALL chạy trên Chrome, Edge, Firefox, Safari và màn hình từ 360 px. (NFR-05)
2. THE Hệ thống SHALL có giao diện tiếng Việt, học sinh dùng được không cần hướng dẫn. (NFR-06)

### Requirement 4: Nhật ký
#### Acceptance Criteria
1. THE Hệ thống SHALL ghi thời điểm bắt đầu, nộp và mỗi lần rời màn hình. (NFR-07)

### Requirement 5: Đóng gói và triển khai
#### Acceptance Criteria
1. THE Hệ thống SHALL khởi chạy toàn bộ bằng một lệnh `docker compose up -d` (Nginx + API + Postgres + Neo4j).
2. WHEN container API khởi động THEN THE Hệ thống SHALL chạy migration Postgres và nạp ngân hàng câu hỏi vào Neo4j nếu Neo4j còn trống.
3. THE Hệ thống SHALL cho phép dùng Neo4j ngoài (AuraDB) bằng cách đổi biến môi trường và tắt service Neo4j trong Compose.
4. THE Hệ thống SHALL có hướng dẫn triển khai trên một EC2 thuộc AWS Free plan (c7i-flex.large 4 GB) và phương án máy 2 GB.
5. WHEN có commit mới THEN THE Hệ thống SHALL chạy kiểm tra kiểu, unit test, e2e và build frontend trên GitHub Actions.
