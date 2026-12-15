# Implementation Plan – Nộp bài và chấm điểm

- [ ] 1. Hàm thuần `gradeAttempt`, `roundToStep` + unit test (BR-18, BR-19, BR-26)
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 2. `GradingService.submit` idempotent trong transaction, chấm ngay, ghi sự kiện, phát realtime
  - _Requirements: 1.1, 2.5, 3.1, 3.2, 3.3_

- [ ] 3. `AutoSubmitScheduler`: hết giờ (+30s ân hạn), đề đã đóng, chạy cả khi khởi động
  - _Requirements: 2.1, 2.2, 2.3, 2.6_

- [ ] 4. Tự nộp khi khóa tài khoản (gọi từ `UsersService`)
  - _Requirements: 2.4_

- [ ] 5. Frontend: hộp xác nhận nộp có số câu chưa làm, xả hàng đợi trước khi nộp, màn hình "Đã nộp bài"
  - _Requirements: 1.1, 1.2_

- [ ] 6. E2E nộp tay, nộp lặp, tự nộp quá hạn, khóa tài khoản
  - _Requirements: 2.1, 2.4, 2.5_
