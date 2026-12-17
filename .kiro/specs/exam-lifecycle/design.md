# Design Document – Vòng đời đề

## Overview
Trạng thái được lưu trong `Exam.status` nhưng nguồn sự thật là hàm thuần `nextExamStatus(exam, now)`. Hai nơi gọi nó:
1. `ExamsService.syncAll()` (`@Interval(5000)`): quét đề `SCHEDULED`/`OPEN` có mốc giờ đã qua, cập nhật và tự nộp lượt khi đóng.
2. `ExamsService.sync(exam)`: mỗi lần đọc đề (vào thi, xem đề) tính lại và ghi nếu khác, nên trễ của job không làm sai hành vi (Req 2.3).

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SCHEDULED: publish (openAt > now)
  DRAFT --> OPEN: publish (openAt <= now hoặc bài tập QUIZ)
  SCHEDULED --> OPEN: now >= openAt
  OPEN --> CLOSED: now >= closeAt / đóng sớm
  CLOSED --> PUBLISHED: công bố kết quả (results-statistics)
```

## Architecture
Vòng đời đề nằm trong `ExamsModule` (`backend/src/exams/`). Xuất bản đọc nội dung câu qua `QuestionRepository` (Neo4j) rồi ghi snapshot vào Postgres; đóng đề (đúng giờ hoặc đóng sớm) để `GradingService` tự nộp các lượt đang làm (spec submission-grading); lùi giờ đóng phát sự kiện qua `AttemptsGateway` (Socket.IO). Hàm thuần nằm ở `backend/src/domain/exam-status.ts`.

## Components and Interfaces
| Route | Mô tả |
|---|---|
| `POST /exams/:id/publish` | kiểm tra `canPublish` → sinh mã → snapshot từ Neo4j → cập nhật trạng thái trong một transaction Postgres |
| `PATCH /exams/:id` | khi đã xuất bản: `allowedEditsFor(status)` chỉ cho `title`, `closeAt` (lùi) |
| `GET /exams/:id/close-preview` | `{inProgressCount}` cho hộp xác nhận |
| `POST /exams/:id/close` | đóng sớm, tự nộp |
| `POST /exams/:id/duplicate` | tạo Nháp mới |
| `POST /exams/:id/archive` / `DELETE /exams/:id` | lưu trữ / xóa theo BR-24 |

### Hàm thuần
- `nextExamStatus({status, type, openAt, closeAt}, now)`: chỉ đi tiến, không bao giờ lùi.
- `statusAfterPublish(exam, now)`: bài tập (QUIZ) bỏ `openAt` nên luôn mở ngay (BR-34); khi xuất bản service cũng ghi `openAt = null` cho bài tập.
- `canPublish({questionCount, totalPoints, closeAt}, now)` → `{ok, errors}`.
- `generateExamCode(rng)`: 6 ký tự từ `A-Z0-9`; service thử lại tối đa 10 lần khi trùng (ràng buộc `@unique`).
- `allowedEditsFor(status)` → `'ALL' | 'TITLE_AND_EXTEND_CLOSE' | 'NONE'`.
- `canDeleteExam({status, attemptCount})`, `canArchiveExam({status, attemptCount})`.

### Snapshot khi xuất bản
`QuestionRepository.getMany(ids)` → với mỗi `ExamQuestion` ghi `content, type, options[{id, code, content, isCorrect}], levelId, topicId`. Nếu một câu đã bị xóa khỏi Neo4j → chặn xuất bản với `QUESTION_MISSING`.

### Lùi giờ đóng
`AttemptsService.recomputeDeadlines(examId)`: với mỗi lượt `IN_PROGRESS`, `deadlineAt = computeDeadline(startedAt, duration, closeAt)`; phát sự kiện Socket.IO `deadline-changed` tới phòng `attempt:<id>`.

## Data Models
Không thêm bảng. Spec này dùng `Exam.status` (`DRAFT | SCHEDULED | OPEN | CLOSED | PUBLISHED`), `Exam.code`, `publishedAt`, `closedAt` và các cột snapshot của `ExamQuestion` (`content, type, options, levelId, topicId`) đã khai báo trong #[[file:.kiro/specs/exam-authoring/design.md]]. Đề đã có lượt làm không bị xóa mà chỉ đặt `archived = true` (BR-24).

## Error Handling
| Mã | Thông điệp |
|---|---|
| `EXAM_EMPTY` | Đề chưa có câu hỏi |
| `TOTAL_POINTS_NOT_10` | Tổng điểm hiện tại là 9,5. Tổng điểm phải bằng 10. |
| `EXAM_ALREADY_CLOSED` | Đề đã đóng, không thể mở lại |
| `EDIT_NOT_ALLOWED` | Đề đã xuất bản chỉ cho sửa tiêu đề và lùi giờ đóng |
| `EXAM_HAS_ATTEMPTS` | Đề đã có người làm, chỉ có thể lưu trữ |
| `EXAM_STILL_OPEN` | Đóng bài trước khi lưu trữ |

## Testing Strategy
- Unit: `nextExamStatus` cho mọi cạnh và không đi lùi; `canPublish` với tổng 9,99/10/0 câu; `generateExamCode` đúng định dạng; `allowedEditsFor`.
- E2E: xuất bản sinh mã; sửa giờ mở sau khi xuất bản → 400; đóng sớm tự nộp lượt đang làm; xóa đề có lượt làm → 409.
