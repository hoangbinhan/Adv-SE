# Implementation Plan – Vào thi và làm bài

- [x] 1. Mô hình `Attempt`, `Answer`, `AttemptEvent` trong Prisma
  - _Requirements: 1.6, 4.3, 5.3_

- [x] 2. Hàm thuần và unit test
- [x] 2.1 `computeDeadline` (BR-10), `acceptsAnswerAt` (BR-16)
  - _Requirements: 3.1, 3.2_
- [x] 2.2 `buildAttemptOrder` (BR-14), `joinCheck` (BR-09, BR-11, BR-12)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
- [x] 2.3 `blurOutcome` (BR-17)
  - _Requirements: 5.2_

- [x] 3. API vào thi: xem thông tin theo mã, bắt đầu hoặc tiếp tục lượt
  - _Requirements: 1.1–1.7_

- [x] 4. API làm bài
- [x] 4.1 Cấp phiên thiết bị, trả dữ liệu làm bài không có đáp án đúng
  - _Requirements: 2.3, 4.3, 4.4_
- [x] 4.2 Lưu câu trả lời và đánh dấu, kiểm tra token, hạn nộp, trạng thái, tài khoản
  - _Requirements: 4.1, 2.2_
- [x] 4.3 Ghi sự kiện rời màn hình/sao chép, xử lý vượt ngưỡng
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 5. Realtime: `AttemptsGateway` (phòng theo lượt, `time`, `locked`, `deadline-changed`, `submitted`)
  - _Requirements: 3.2, 3.3, 4.4_

- [x] 6. Frontend
- [x] 6.1 `JoinPage` nhập mã, trang thông tin đề và nút Bắt đầu/Tiếp tục
  - _Requirements: 1.1–1.7_
- [x] 6.2 `ServerClock` + `useNow` (lib/server-clock.ts), `answer-queue` có localStorage và gửi lại
  - _Requirements: 3.3, 4.1, 4.2_
- [x] 6.3 `TakeExamPage`: câu hỏi, bảng số câu, đánh dấu, đồng hồ, banner mất kết nối, màn hình khóa thiết bị, chống gian lận
  - _Requirements: 2.1, 2.2, 4.4, 5.1_

- [x] 7. E2E cho vào thi, tiếp tục lượt, khóa thiết bị, lưu trễ
  - _Requirements: 1.7, 2.3, 4.4_
