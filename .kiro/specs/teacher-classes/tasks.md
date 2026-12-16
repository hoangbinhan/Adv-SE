# Implementation Plan – Lớp và học sinh của giáo viên

- [x] 1. Bảng `Classroom`, `ClassMember` và migration chỉ thêm bảng
  - _Requirements: 1.1, 1.4, 2.3_
- [x] 2. Hàm thuần `validateClassName`, `splitUsernames`, `planAddMembers`, `studentExamRows`, `summarizeStudents` + unit test
  - _Requirements: 1.1, 2.1, 2.2, 3.2, 3.3, 4.1_
- [x] 3. Module `classes`: CRUD lớp, thêm/gỡ thành viên, danh sách và chi tiết học sinh, kiểm tra sở hữu
  - _Requirements: 1.2, 1.3, 1.4, 2.4, 3.1, 4.2, 4.3_
- [x] 4. E2E cho lớp, thành viên, phân quyền giữa hai giáo viên và học sinh
  - _Requirements: 1.2, 1.3, 2.2, 3.3, 4.2_
- [x] 5. Trang `Học sinh`: lớp, bảng học sinh, thêm học sinh, chi tiết học sinh; mục nav
  - _Requirements: 2.1, 3.1, 3.2, 4.1_
- [x] 6. Ghi BR-32, BR-33 vào steering business-rules và route vào api-conventions
  - _Requirements: 2.2, 3.3_
