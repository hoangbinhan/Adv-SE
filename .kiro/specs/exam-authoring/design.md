# Design Document – Tạo đề

## Overview
Đề và câu trong đề nằm ở Postgres. Khi đề còn Nháp, `ExamQuestion` chỉ giữ `questionId` (id Neo4j), thứ tự và điểm; nội dung đọc trực tiếp từ Neo4j để xem trước. Khi xuất bản (spec exam-lifecycle) nội dung được chụp vào các cột snapshot.

## Architecture
`ExamsModule` (`backend/src/exams/`): `ExamsController` → `ExamsService` → Prisma (bảng `Exam`, `ExamQuestion`). Ngân hàng câu hỏi chỉ được đọc qua `QuestionRepository` (spec question-bank): `findByIds()` lấy nội dung câu khi đề còn Nháp, `poolByLevel()` lấy kho câu theo mức khi bốc ngẫu nhiên. Luật tính toán là hàm thuần trong `backend/src/domain/` (`exam-settings.ts`, `points.ts`, `random.ts`), không phụ thuộc cơ sở dữ liệu.

Frontend: `features/teacher/ExamEditorPage.tsx` (cài đặt, danh sách câu, chia điểm) và `PickerDialogs.tsx` (chọn tay, bốc ngẫu nhiên).

## Components and Interfaces
| Route | Mô tả |
|---|---|
| `GET /exams` | danh sách đề của giáo viên (lọc trạng thái, lưu trữ) |
| `POST /exams` | tạo đề Nháp; `normalizeExamSettings` áp BR-11 |
| `GET /exams/:id` | chi tiết + câu hỏi (kèm nội dung từ Neo4j khi Nháp, từ snapshot khi đã xuất bản) + tổng điểm |
| `PATCH /exams/:id` | sửa cài đặt (Nháp: mọi trường; đã xuất bản: xem exam-lifecycle) |
| `PUT /exams/:id/questions` | thay toàn bộ danh sách `[{questionId, points}]` theo thứ tự (chọn tay) |
| `GET /exams/:id/random-pool?topicIds=&lessonIds=&replace=` | `{levels: [{id, name, available}]}`: số câu còn bốc được ở mỗi mức (`availableByLevel`) |
| `POST /exams/:id/random` | `{counts: {NB: 5, TH: 3, ...}, topicIds?, lessonIds?, replace?: boolean}` |
| `POST /exams/:id/split-points` | chia đều 10 điểm |
| `GET /exams/:id/preview` | đề ở dạng học sinh thấy (không có `isCorrect`), đã trộn nếu bật |

### Hàm thuần (`backend/src/domain/`)
- `normalizeExamSettings(input)`: EXAM (bài kiểm tra) → `maxAttempts = 1`, `antiCheat` mặc định `true`, bắt buộc `openAt/closeAt`; QUIZ (bài tập) → `openAt = null`, `maxAttempts` mặc định `null` (không giới hạn) hoặc 1–20, `showScoreImmediately` mặc định `true` (BR-34, xem #[[file:.kiro/specs/exercise-and-test/design.md]]); kiểm tra `closeAt > openAt`, thời lượng > 0. Trả `{settings, errors}`.
- `splitPoints(n)`: `base = floor(10/n * 100)/100`; n-1 câu nhận `base`, câu cuối nhận `10 - base*(n-1)` làm tròn 2 chữ số. Tính bằng số nguyên "phần trăm điểm" để tránh sai số dấu phẩy động.
- `sumPoints(points[])` tính theo phần trăm điểm.
- `availableByLevel(poolByLevel, exclude)`: số câu khác nhau còn lại ở mỗi mức sau khi trừ câu đã có trong đề.
- `pickRandomByLevel(poolByLevel, counts, rng, exclude)`: Fisher–Yates trên từng mức; nếu thiếu trả `{ok: false, shortages: [{levelId, requested, available}]}`.

## Data Models
```prisma
model Exam {
  id                   String        @id @default(uuid())
  ownerId              String
  title                String
  type                 ExamType      // EXAM (bài kiểm tra) | QUIZ (bài tập)
  durationMinutes      Int
  openAt               DateTime?
  closeAt              DateTime?
  maxAttempts          Int?          @default(1) // null = không giới hạn (bài tập)
  scoringMethod        ScoringMethod @default(HIGHEST)   // HIGHEST | LATEST | AVERAGE
  roundingStep         Decimal       @default(0.25) @db.Decimal(3, 2)
  shuffleQuestions     Boolean       @default(true)
  shuffleOptions       Boolean       @default(true)
  showAnswers          Boolean       @default(false)
  showScoreImmediately Boolean       @default(false)
  antiCheat            Boolean       @default(true)
  antiCheatAction      AntiCheatAction @default(AUTO_SUBMIT) // AUTO_SUBMIT | LOG_ONLY
  status               ExamStatus    @default(DRAFT)
  archived             Boolean       @default(false)
  code                 String?       @unique
  publishedAt, closedAt, resultsPublishedAt  DateTime?
  questions            ExamQuestion[]
}
model ExamQuestion {
  id          String  @id @default(uuid())
  examId      String
  questionId  String          // id node Question trong Neo4j
  position    Int
  points      Decimal @db.Decimal(5, 2)
  // snapshot, điền khi xuất bản
  content     String?
  type        QuestionType?
  options     Json?           // [{id, code, content, isCorrect}]
  levelId     String?
  topicId     String?
  @@unique([examId, questionId])
}
```

## Error Handling
| Mã | Thông điệp |
|---|---|
| `EXAM_SETTINGS_INVALID` | Cài đặt đề chưa hợp lệ (kèm danh sách trường) |
| `NOT_ENOUGH_QUESTIONS` | Không đủ câu: Nhận biết cần 5, chỉ còn 3; Vận dụng cần 2, chỉ còn 1 |
| `EXAM_NOT_DRAFT` | Chỉ sửa được câu hỏi khi đề còn Nháp |

## Testing Strategy
- Unit: `splitPoints(3) = [3.33, 3.33, 3.34]`, `splitPoints(7)` tổng = 10; `pickRandomByLevel` không lặp, thiếu câu báo đúng số; `normalizeExamSettings` cho EXAM và QUIZ (không giới hạn, 1–20).
- E2E: tạo đề, bốc ngẫu nhiên, chia điểm, xem trước không chứa `isCorrect`.
