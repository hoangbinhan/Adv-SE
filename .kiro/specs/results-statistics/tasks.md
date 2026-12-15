# Implementation Plan – Công bố, kết quả và thống kê

- [x] 1. Hàm thuần + unit test: `resultVisibility`, `officialScore`, `canPublishResults`, `buildStats`
  - _Requirements: 1.1, 2.1, 2.2, 2.4, 2.5, 2.6, 3.1, 3.2_

- [x] 2. Công bố kết quả (BR-23)
  - _Requirements: 1.1, 1.2_

- [x] 3. API học sinh: lịch sử lượt làm, chi tiết kết quả theo quyền xem
  - _Requirements: 2.1–2.6_

- [x] 4. API giáo viên: thống kê, danh sách và chi tiết bài làm kèm nhật ký, xuất Excel
  - _Requirements: 3.1–3.4_

- [x] 5. Đảm bảo không có đường xóa lượt làm/câu trả lời (`onDelete: Restrict`)
  - _Requirements: 3.5_

- [ ] 6. Giao diện: `MyResultsPage`, `AttemptResultPage`, `ExamResultsPage` (thẻ số liệu, biểu đồ phổ điểm, tỉ lệ đúng từng câu, bảng bài làm, nút xuất Excel, nút công bố)
  - _Requirements: 1.1, 2.3, 3.1, 3.3, 3.4_
