# Implementation Plan – Ngân hàng câu hỏi

- [x] 1. Nạp dữ liệu đồ thị
- [x] 1.1 Xuất `neo4j.dump` sang `neo4j/seed/question-bank.cypher` (chỉ nhãn chương trình + câu hỏi)
  - _Requirements: 2.3_
- [x] 1.2 Viết `neo4j/seed/normalize.cypher`: đổi kiểu, ghi `topic_id/lesson_id/level_id`, sửa 18 tên bài lỗi dấu, tạo index
  - _Requirements: 1.4, 1.5, 2.1_
- [x] 1.3 Script `npm run seed:neo4j` nạp hai file trên, bỏ qua nếu đã có dữ liệu
  - _Requirements: 2.3_
- [x] 1.4 Sửa chữ dính liền trong dữ liệu gốc ("dữliệu" -> "dữ liệu") bằng `neo4j/tools/fix_glued_words.py` (tách theo âm tiết tiếng Việt), chỗ không chắc ghi ra `neo4j/tools/reports/glued-words-review.md`; CI chạy `--check`
  - _Requirements: 1.2_

- [x] 2. Hàm thuần `validateQuestion` + unit test
  - _Requirements: 1.2, 1.3_

- [x] 3. `Neo4jService` và `QuestionRepository`
- [x] 3.1 Đọc cây chương trình kèm số câu, danh sách mức độ
  - _Requirements: 2.3_
- [x] 3.2 Tìm kiếm, lọc, phân trang, đọc chi tiết chịu được tên thuộc tính tiếng Việt/tiếng Anh
  - _Requirements: 2.1, 2.2_
- [x] 3.3 Tạo, sửa, xóa, nhân bản câu hỏi
  - _Requirements: 1.1, 1.4, 4.3_

- [x] 4. Quy tắc sở hữu và BR-04
- [x] 4.1 Chỉ sửa/xóa câu của mình; ngân hàng chung chỉ nhân bản
  - _Requirements: 1.6_
- [x] 4.2 Chặn sửa/xóa câu trong đề đã xuất bản; xóa câu chỉ ở đề nháp thì gỡ khỏi đề và báo
  - _Requirements: 4.1, 4.2_

- [x] 5. Nhập Excel: file mẫu, đọc từng dòng, báo dòng lỗi
  - _Requirements: 3.1, 3.2_

- [x] 6. Giao diện `QuestionBankPage` (lọc theo cây, tìm kiếm, phân trang), `QuestionFormDialog`, `ImportDialog`
  - _Requirements: 1.1, 2.1, 3.1_

- [x] 7. E2E cho quyền sở hữu và BR-04
  - _Requirements: 1.6, 4.1, 4.2_
