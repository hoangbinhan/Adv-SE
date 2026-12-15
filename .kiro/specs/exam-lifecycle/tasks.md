# Implementation Plan – Vòng đời đề

- [ ] 1. Hàm thuần và unit test
- [ ] 1.1 `nextExamStatus`, `statusAfterPublish` (BR-09)
  - _Requirements: 1.4, 2.1_
- [ ] 1.2 `canPublish` (BR-05), `generateExamCode` (BR-07)
  - _Requirements: 1.1, 1.2, 1.5_
- [ ] 1.3 `allowedEditsFor`, `canDeleteExam`, `canArchiveExam` (BR-06, BR-24)
  - _Requirements: 3.1, 3.3, 5.2, 5.3_

- [ ] 2. Xuất bản: kiểm tra, sinh mã không trùng, snapshot câu hỏi từ Neo4j, đặt trạng thái
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 3. Chuyển trạng thái tự động
- [ ] 3.1 `ExamStatusScheduler` chạy mỗi 5 giây; đóng thì tự nộp
  - _Requirements: 2.1, 2.2_
- [ ] 3.2 Đồng bộ trạng thái khi đọc đề
  - _Requirements: 2.3_

- [ ] 4. Sửa sau xuất bản: tiêu đề, lùi giờ đóng, tính lại hạn nộp và báo realtime
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 5. Đóng sớm có xác nhận số người đang làm
  - _Requirements: 4.1, 4.2_

- [ ] 6. Nhân bản, lưu trữ, xóa theo BR-24
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 7. Giao diện: thanh hành động theo trạng thái trên `ExamEditorPage`, hộp xác nhận đóng sớm, hiển thị mã vào thi để sao chép, huy hiệu trạng thái
  - _Requirements: 1.2, 4.1, 5.1_
