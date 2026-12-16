# Design Document – Nộp bài và chấm điểm

## Overview
`GradingService.submit(attemptId, reason)` là điểm vào duy nhất cho mọi kiểu nộp (tay, hết giờ, đóng đề, chống gian lận, khóa tài khoản). Trong một transaction Postgres:
1. `UPDATE Attempt SET status='SUBMITTED' ... WHERE id=? AND status='IN_PROGRESS'` (điều kiện trạng thái làm khóa lạc quan; nếu 0 dòng → đã nộp rồi, trả kết quả hiện có — idempotent).
2. Đọc snapshot câu hỏi + câu trả lời, `gradeAttempt()` → ghi `Answer.isCorrect/pointsAwarded`, `Attempt.rawScore/score`, `status='GRADED'`.
3. Ghi `AttemptEvent SUBMIT`, phát Socket.IO `submitted`.

Vì đáp án đã được chụp vào Postgres khi xuất bản, chấm điểm không gọi Neo4j.

## Architecture
`GradingModule` (`backend/src/grading/`) gồm `GradingService` và `AutoSubmitScheduler`. Route nộp nằm ở `AttemptsController` (spec exam-taking) và gọi `GradingService.submit()`; `ExamsService` gọi cùng hàm khi đề đóng. Hàm thuần nằm ở `backend/src/domain/grading.ts`.

### Auto-submit
`AutoSubmitScheduler` (`@Interval(5000)`, cũng chạy một lần ở `onApplicationBootstrap` cho NFR-02):
- lượt `IN_PROGRESS` có `deadlineAt + 30s < now` → `submit(TIMEOUT)` (để lọt các câu đến trễ trong thời gian ân hạn BR-16);
- lượt thuộc đề đã `CLOSED` → `submit(EXAM_CLOSED)`.
Một cờ `running` ngăn hai lần quét chồng nhau. Với 100 học sinh, mỗi lần quét là một truy vấn có index `(status, deadlineAt)`.

## Components and Interfaces
| Route | Mô tả |
|---|---|
| `POST /attempts/:id/submit` | chỉ chủ lượt; trả `{status, submittedAt}` và điểm nếu được phép xem (results-statistics) |
| `GET /attempts/:id/submit-preview` | `{unanswered}` cho hộp xác nhận (client tự tính được, API dùng để đối chiếu) |

### Hàm thuần
- `gradeAttempt(questions: {id, points, correctOptionId}[], answers: Map<eqId, optionId|null>)` → `{perQuestion: {id, isCorrect, points}[], rawScore}` (BR-18, BR-26). Tính bằng phần trăm điểm (số nguyên).
- `roundToStep(raw, step)`: làm tròn tới bội gần nhất của bước (nửa làm tròn lên), kẹp 0–10 (BR-19). Ví dụ `7.13 @0.25 → 7.25`, `7.12 @0.25 → 7.0`, `7.05 @0.1 → 7.1`.

## Data Models
Không thêm bảng. Spec này ghi các cột chấm của `Attempt` (`status`, `submittedAt`, `gradedAt`, `submitReason`, `rawScore`, `score`) và `Answer` (`isCorrect`, `pointsAwarded`) đã khai báo trong #[[file:.kiro/specs/exam-taking/design.md]], và thêm một dòng `AttemptEvent` loại `SUBMIT`.

## Error Handling
| Mã | Thông điệp |
|---|---|
| `ATTEMPT_CLOSED` | Lượt làm đã kết thúc (khi lưu sau khi nộp) |
| `ANSWER_TOO_LATE` | Đã quá hạn nộp, câu trả lời không được ghi nhận |

## Testing Strategy
- Unit: `gradeAttempt` (đúng/sai/trống, tổng), `roundToStep` các bước và biên 0/10.
- E2E: nộp tay → GRADED với điểm đúng; nộp hai lần → cùng kết quả; lượt quá hạn được scheduler tự nộp; khóa tài khoản → lượt `ACCOUNT_LOCKED`.
