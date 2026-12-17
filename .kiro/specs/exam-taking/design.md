# Design Document – Vào thi và làm bài

## Overview
Lượt làm (`Attempt`) lưu thứ tự câu và phương án đã trộn ngay khi tạo (BR-14), nên tải lại trang hay đổi máy đều thấy giống nhau. Mọi mốc thời gian là giờ máy chủ: API trả `serverNow` và `deadlineAt`; client tính `offset = serverNow - Date.now()` (lấy mẫu RTT nhỏ nhất qua `GET /time` và Socket.IO `time`) và đếm ngược bằng `Date.now() + offset` (NFR-03).

Khóa thiết bị (BR-15): mỗi lần mở trang làm bài, client gọi `POST /attempts/:id/session` để nhận `sessionToken` mới; server ghi `Attempt.activeSession`, phát `locked` tới các socket cũ. Mọi lần lưu gửi header `X-Attempt-Session`; sai token → 409 `DEVICE_LOCKED`.

```mermaid
sequenceDiagram
  participant S as Student UI
  participant API as AttemptsController
  participant WS as AttemptsGateway
  S->>API: POST /join/:code/start
  API-->>S: {attemptId}
  S->>API: POST /attempts/:id/session
  API->>WS: emit locked → old sockets
  API-->>S: {sessionToken, attempt, questions(no isCorrect), answers, deadlineAt, serverNow}
  S->>WS: join {attemptId, token}
  WS-->>S: time {serverNow, deadlineAt} mỗi 15s
  S->>API: PUT /attempts/:id/answers/:eqId (X-Attempt-Session)
  API-->>S: {savedAt, serverNow}
```

## Architecture
`AttemptsModule` (`backend/src/attempts/`): `AttemptsController` + `AttemptsService` đọc ghi Postgres (`Attempt`, `Answer`, `AttemptEvent`). `AttemptsGateway` (`backend/src/realtime/`) giữ phòng Socket.IO `attempt:<id>` để gửi giờ, khóa thiết bị và báo đã nộp. Nộp bài chuyển cho `GradingService` (spec submission-grading). Khi làm bài không gọi Neo4j vì câu hỏi đã nằm trong snapshot lúc xuất bản. Frontend xem mục Components and Interfaces.

## Components and Interfaces
| Route | Mô tả |
|---|---|
| `GET /time` | `{serverNow}` (công khai) |
| `GET /join/:code` | thông tin vào thi hoặc lỗi BR-09/BR-11 |
| `POST /join/:code/start` | tạo hoặc tiếp tục lượt (BR-12) |
| `POST /attempts/:id/session` | cấp `sessionToken`, trả dữ liệu làm bài |
| `PUT /attempts/:id/answers/:eqId` | `{optionId \| null, flagged?}`; upsert; kiểm tra `acceptsAnswerAt` (BR-16), token, trạng thái, tài khoản |
| `POST /attempts/:id/events` | `{type: BLUR \| COPY}`; BLUR tăng `blurCount`, vượt 3 → theo `antiCheatAction` |
| `POST /attempts/:id/submit` | xem spec submission-grading |
| Socket `/attempts` | `join {attemptId, token}`; server phát `time`, `locked`, `deadline-changed`, `submitted` |

### Hàm thuần
- `computeDeadline(startedAt, durationMinutes, closeAt)` = min (BR-10).
- `buildAttemptOrder(examQuestions, {shuffleQuestions, shuffleOptions}, rng)`; câu `TRUE_FALSE` không trộn phương án.
- `joinCheck(exam, now, {attemptsUsed, hasInProgress})` → `{ok, info}` (`attemptsLeft = null` khi bài tập không giới hạn số lần, BR-34) hoặc mã lỗi `INVALID_CODE | NOT_OPEN_YET | EXAM_ENDED | NO_ATTEMPTS_LEFT`.
- `acceptsAnswerAt(deadlineAt, now, graceSeconds = 30)` (BR-16).
- `blurOutcome(blurCount, antiCheatAction)` → `'WARN' | 'AUTO_SUBMIT' | 'LOG'` (BR-17, ngưỡng 3).

### Frontend
- `lib/server-clock.ts`: đồng bộ offset, hook `useServerClock()`.
- `lib/answer-queue.ts`: hàng đợi theo `examQuestionId` (chỉ giữ giá trị mới nhất), lưu `localStorage`, gửi lại khi `online`/socket kết nối lại, dừng khi nhận `DEVICE_LOCKED`/`ATTEMPT_CLOSED`.
- `TakeExamPage`: một câu mỗi màn hình trên mobile, bảng số câu dạng lưới, banner "Mất kết nối", hộp cảnh báo rời màn hình, chặn `copy/cut/contextmenu` khi bật chống gian lận.

## Data Models
```prisma
model Attempt {
  id            String        @id @default(uuid())
  examId        String
  studentId     String
  attemptNo     Int
  status        AttemptStatus @default(IN_PROGRESS) // IN_PROGRESS | SUBMITTED | GRADED
  startedAt     DateTime      @default(now())
  deadlineAt    DateTime
  submittedAt   DateTime?
  gradedAt      DateTime?
  submitReason  SubmitReason?  // MANUAL | TIMEOUT | EXAM_CLOSED | ANTI_CHEAT | ACCOUNT_LOCKED
  questionOrder String[]       // ExamQuestion.id theo thứ tự đã trộn
  optionOrder   Json           // { [examQuestionId]: optionId[] }
  activeSession String?
  blurCount     Int           @default(0)
  score         Decimal?      @db.Decimal(4, 2)
  rawScore      Decimal?      @db.Decimal(5, 2)
  @@unique([examId, studentId, attemptNo])
}
model Answer {
  id              String   @id @default(uuid())
  attemptId       String
  examQuestionId  String
  optionId        String?  // null = bỏ trống
  flagged         Boolean  @default(false)
  savedAt         DateTime @default(now())
  isCorrect       Boolean?           // điền khi chấm
  pointsAwarded   Decimal? @db.Decimal(5, 2)
  @@unique([attemptId, examQuestionId])
}
model AttemptEvent {      // NFR-07
  id        String   @id @default(uuid())
  attemptId String
  type      AttemptEventType  // START | RESUME | SAVE_REJECTED | BLUR | COPY | DEVICE_TAKEOVER | SUBMIT
  at        DateTime @default(now())
  meta      Json?
}
```

## Error Handling
| Mã | Thông điệp |
|---|---|
| `INVALID_CODE` | Mã vào thi không đúng |
| `NOT_OPEN_YET` | Bài mở lúc … |
| `EXAM_ENDED` | Bài đã kết thúc |
| `NO_ATTEMPTS_LEFT` | Bạn đã hết lượt làm bài |
| `DEVICE_LOCKED` | Bài làm đã được mở trên thiết bị khác |
| `ANSWER_TOO_LATE` | Đã quá hạn nộp, câu trả lời không được ghi nhận |
| `ATTEMPT_CLOSED` | Lượt làm đã kết thúc |

## Testing Strategy
- Unit: `computeDeadline`, `buildAttemptOrder` cố định với rng, giữ đủ phần tử; `joinCheck` đủ các nhánh; `acceptsAnswerAt` ở 29s/31s; `blurOutcome`.
- E2E: vào thi, bắt đầu hai lần cùng lượt; đáp án không có `isCorrect`; token cũ bị 409; lưu sau hạn + 31s bị 409.
