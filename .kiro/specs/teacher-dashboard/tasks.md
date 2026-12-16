# Implementation Plan – Trang tổng quan của giáo viên

- [x] 1. Hàm thuần `buildDashboard()` và unit test
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 4.1, 4.2, 4.3, 4.4_
- [x] 2. `DashboardService` + `GET /teacher/dashboard` (Roles TEACHER), dùng lại `ExamsService.list()`
  - _Requirements: 1.3_
- [x] 3. E2E cho route mới (giáo viên thấy số liệu, học sinh bị chặn)
  - _Requirements: 1.3, 2.2_
- [x] 4. `DashboardPage`, route `/teacher`, trang chủ giáo viên và mục nav "Tổng quan"
  - _Requirements: 1.1, 1.2, 5.1, 5.2_
- [x] 5. Ghi ngưỡng đạt 5 điểm vào steering business-rules
  - _Requirements: 2.3_
