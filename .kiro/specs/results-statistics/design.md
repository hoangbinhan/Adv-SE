# Design Document – Công bố, kết quả và thống kê

## Overview
Mọi quyết định "được thấy gì" tập trung trong một hàm thuần `resultVisibility()`, dùng chung cho API lịch sử, API chi tiết lượt làm và màn hình sau khi nộp, để không có đường nào lộ điểm/đáp án sớm.

## Architecture
`ResultsModule` (`backend/src/results/`): `ResultsController` + `ResultsService` chỉ đọc Postgres (`Exam`, `Attempt`, `Answer`, `AttemptEvent`) và xuất Excel bằng exceljs. Cùng module có `DashboardController` của spec teacher-dashboard. Hàm thuần nằm ở `backend/src/domain/results.ts`. Frontend: `features/student/MyResultsPage.tsx`, `features/student/AttemptResultPage.tsx`, `features/teacher/ExamResultsPage.tsx`.

## Components and Interfaces
| Route | Vai trò | Mô tả |
|---|---|---|
| `POST /exams/:id/publish-results` | TEACHER | BR-23 |
| `GET /me/attempts` | STUDENT | lịch sử, điểm theo `resultVisibility` |
| `GET /attempts/:id/result` | STUDENT | chi tiết lượt; câu trả lời của mình; đáp án đúng nếu `showAnswers` |
| `GET /exams/:id/stats` | TEACHER | thống kê; `{empty: true}` → "Chưa có bài nộp" |
| `GET /exams/:id/attempts` | TEACHER | danh sách lượt (học sinh, lần, nộp lúc, lý do nộp, điểm, rời màn hình) |
| `GET /exams/:id/attempts/:attemptId` | TEACHER | chi tiết bài làm + nhật ký `AttemptEvent` |
| `GET /exams/:id/reports/scores` (cũ: `/exams/:id/export`) | TEACHER | file báo cáo điểm `bao-cao-diem-<mã>.xlsx` (exceljs) |
| `GET /exams/:id/reports/stats` | TEACHER | file thống kê điểm `thong-ke-diem-<mã>.xlsx` |

Không có route xóa `Attempt`/`Answer`; quan hệ Prisma dùng `onDelete: Restrict` (BR-24).

### Hàm thuần
- `resultVisibility({exam: {type, status, showAnswers, showScoreImmediately, maxAttempts}, attempt: {status}, attemptsUsed, now})` → `{showScore, showAnswers}`:
  - `showScore` = `attempt GRADED` và (`exam.status = PUBLISHED` hoặc (`QUIZ` (bài tập) và `showScoreImmediately`)) (BR-22).
  - `showAnswers` = `showAnswers` bật và `attempt GRADED` và: `EXAM` → `PUBLISHED`; `QUIZ` → (`maxAttempts = null` (BR-35) hoặc `attemptsUsed >= maxAttempts` hoặc đề `CLOSED/PUBLISHED`) (BR-22, BR-28).
- `canExportReports({type, status})`: bài kiểm tra chỉ xuất file khi `CLOSED/PUBLISHED`, bài tập luôn được (BR-36). `gradeBand`, `scoreSummary` cho nội dung file. Chi tiết ở #[[file:.kiro/specs/exercise-and-test/design.md]].
- `officialScore(scores[] theo thứ tự lượt, method, step)` → HIGHEST/LATEST/AVERAGE, trung bình làm tròn theo bước (BR-21).
- `canPublishResults({status, ungradedCount})` (BR-23).
- `buildStats(officialScores[], perQuestion[])` → `{submitted, avg, max, min, histogram[10], questionCorrectRate[]}`; bin cuối gồm cả 10.

## Data Models
Không thêm bảng. Spec này đọc `Exam.status`, `resultsPublishedAt`, `Attempt.score/status/submitReason` và `Answer.isCorrect/pointsAwarded` do spec submission-grading ghi. Công bố kết quả chỉ đổi `Exam.status` thành `PUBLISHED` và ghi `resultsPublishedAt`.

## Error Handling
| Mã | Thông điệp |
|---|---|
| `EXAM_NOT_CLOSED` | Chỉ công bố được khi đề đã đóng |
| `TEST_NOT_ENDED` | Bài kiểm tra chưa kết thúc, chưa xuất được báo cáo |
| `UNGRADED_ATTEMPTS` | Còn N lượt làm chưa chấm xong |
| `ALREADY_PUBLISHED` | Kết quả đã được công bố |
| `ATTEMPT_IN_PROGRESS` | Bài làm chưa được nộp |
| `NOT_FOUND` | Lượt làm hoặc đề không thuộc quyền xem (404) |

## Testing Strategy
- Unit: `resultVisibility` đủ nhánh EXAM/QUIZ; `officialScore` 3 cách; `buildStats` rỗng và có dữ liệu; `canPublishResults`; `canExportReports`, `gradeBand`, `scoreSummary`.
- E2E: học sinh không thấy điểm trước công bố; sau công bố thấy; thống kê đúng số liệu; xuất Excel trả file.
