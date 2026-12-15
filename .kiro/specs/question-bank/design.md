# Design Document – Ngân hàng câu hỏi

## Overview
Câu hỏi là dữ liệu đồ thị: mỗi câu gắn với mức độ (`HAS_LEVEL`), kiến thức (`TESTS`), kỹ năng (`ASSESSES`) và qua đó với bài, chương, môn. Neo4j phục vụ duyệt cây chương trình và lọc theo nhiều chiều. Để lọc nhanh, `normalize.cypher` (và service khi tạo câu) ghi kèm thuộc tính `subject_id, topic_id, lesson_id, level_id` lên node `Question`.

Việc "câu đã dùng trong đề đã xuất bản" thuộc Postgres (`ExamQuestion.questionId` + `Exam.status`), nên service câu hỏi hỏi `ExamsUsageService` trước khi sửa/xóa (BR-04). Không có transaction xuyên CSDL: chỉ đọc Postgres để kiểm tra, rồi ghi Neo4j.

## Architecture
```mermaid
flowchart LR
  UI[QuestionBankPage] -->|REST| C[QuestionsController]
  C --> S[QuestionBankService]
  S --> R[QuestionRepository\nneo4j-driver]
  S --> U[ExamUsageService\nPrisma]
  R --> N[(Neo4j)]
  U --> P[(Postgres)]
```

## Components and Interfaces
| Route | Vai trò | Mô tả |
|---|---|---|
| `GET /curriculum` | TEACHER | cây Subject → Topic → Lesson kèm `questionCount`, danh sách mức độ |
| `GET /questions?q=&subjectId=&topicId=&lessonId=&levelId=&scope=mine|shared|all&page=` | TEACHER | danh sách phân trang |
| `GET /questions/:id` | TEACHER | chi tiết kèm phương án (giáo viên được thấy đáp án) và `usage` (đề nháp/đã xuất bản dùng câu này) |
| `POST /questions` | TEACHER | tạo câu, `owner_id = user.id` |
| `PUT /questions/:id` | TEACHER | sửa câu của mình, chặn nếu đã xuất bản |
| `DELETE /questions/:id` | TEACHER | xóa câu của mình; gỡ khỏi đề nháp, trả `{removedFromExams: [...]}` |
| `POST /questions/:id/clone` | TEACHER | nhân bản thành câu của mình |
| `GET /questions/import/template` | TEACHER | file `mau-nhap-cau-hoi.xlsx` |
| `POST /questions/import` | TEACHER | multipart `.xlsx` → `{imported, errors: [{row, message}]}` |

`QuestionRepository` (Cypher):
- Đọc nội dung `coalesce(q.noi_dung, q.content)`, đáp án `coalesce(o.is_correct, o.legacy_is_correct)`; so sánh boolean an toàn với dữ liệu string cũ (`toString(x) = 'true'`).
- Tạo câu: `CREATE (q:Question {...})`, `MERGE` quan hệ `HAS_LEVEL` tới `CognitiveLevel {id}`; nếu có bài thì gắn `IN_LESSON` (quan hệ mới cho câu do app tạo, vì câu app không có `Knowledge`).
- `TRUE_FALSE` lưu 2 phương án cố định `T` "Đúng", `F` "Sai" để làm bài và chấm thống nhất với `SINGLE_CHOICE`.

Hàm thuần `domain/question.ts`: `validateQuestion(input) → string[]` (BR-01, câu Đúng/Sai).

Nhập Excel (exceljs), cột: `Loại (SC/TF) | Nội dung | A | B | C | D | Đáp án (A-D hoặc Đúng/Sai) | Mã chương | Mã bài | Mã mức độ`. Mỗi dòng chạy `validateQuestion` + kiểm tra mã tồn tại trong cây.

## Data Models
```
(:Question {id: uuid|"Q0001", noi_dung, type: "SINGLE_CHOICE"|"TRUE_FALSE", subject_id, topic_id, lesson_id?, level_id,
            owner_id?: string, source: "dump"|"app"|"excel", created_at, updated_at})
(:AnswerOption {id, question_id, code: "A".."D"|"T"|"F", content, is_correct: boolean, thu_tu})
```

## Error Handling
| Mã | Thông điệp |
|---|---|
| `QUESTION_INVALID` | Câu hỏi chưa hợp lệ (kèm danh sách lỗi BR-01) |
| `QUESTION_NOT_OWNED` | Đây là câu của ngân hàng chung hoặc của giáo viên khác. Hãy nhân bản để chỉnh sửa. |
| `QUESTION_LOCKED` | Câu hỏi đã nằm trong đề đã xuất bản, không thể sửa hoặc xóa. Hãy nhân bản. |
| `CURRICULUM_NOT_FOUND` | Không tìm thấy môn/chương/bài/mức độ |

## Testing Strategy
- Unit: `validateQuestion` (4 phương án, đúng 1 đáp án; Đúng/Sai bắt buộc chọn).
- E2E: tạo/sửa/xóa câu; sửa câu ngân hàng chung → 403 `QUESTION_NOT_OWNED`; câu trong đề đã xuất bản → 409 `QUESTION_LOCKED`; xóa câu ở đề nháp → đề nháp mất câu đó.
