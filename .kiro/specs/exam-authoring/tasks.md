# Implementation Plan – Tạo đề

- [x] 1. Mô hình `Exam`, `ExamQuestion` và các enum trong Prisma
  - _Requirements: 1.1_

- [x] 2. Hàm thuần và unit test
- [x] 2.1 `normalizeExamSettings` (BR-11, kiểm tra giờ, thời lượng, số lần)
  - _Requirements: 1.2, 1.3_
- [x] 2.2 `splitPoints`, `sumPoints` theo phần trăm điểm (BR-05)
  - _Requirements: 3.1, 3.2, 3.3_
- [x] 2.3 `pickRandomByLevel` với `rng` tiêm vào (BR-08)
  - _Requirements: 2.2, 2.3_

- [x] 3. API đề
- [x] 3.1 Tạo, liệt kê, xem, sửa cài đặt đề Nháp; chỉ chủ đề được truy cập
  - _Requirements: 1.1, 1.4_
- [x] 3.2 Chọn câu bằng tay, không trùng, giữ thứ tự
  - _Requirements: 2.1, 2.4_
- [x] 3.3 Bốc ngẫu nhiên theo mức độ, chương, bài; báo thiếu câu
  - _Requirements: 2.2, 2.3_
- [x] 3.4 Chia đều điểm, đặt điểm từng câu, trả tổng điểm
  - _Requirements: 3.1, 3.2, 3.3_
- [x] 3.5 Xem trước dạng học sinh, không lộ đáp án
  - _Requirements: 4.1_
- [x] 3.6 `GET /exams/:id/random-pool` + `availableByLevel`; hộp bốc ngẫu nhiên chỉ hiện mức còn câu, ghi số câu còn lại, chặn nhập quá (bỏ ô Vận dụng cao khi ngân hàng chưa có câu)
  - _Requirements: 2.3, 2.5_

- [x] 4. Giao diện `ExamEditorPage`: form cài đặt (ẩn/khóa trường theo BR-11), bảng câu hỏi có điểm, `QuestionPickerDialog`, `RandomPickDialog`, nút "Chia đều 10 điểm", trang xem trước
  - _Requirements: 1.1, 2.1, 2.2, 3.2, 4.1_
