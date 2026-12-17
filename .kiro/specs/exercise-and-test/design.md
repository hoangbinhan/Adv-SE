# Design Document – Bài tập và bài kiểm tra

## Overview
Spec này đổi tên và tách luật của hai loại đề mà không thêm thực thể mới. `Exam.type` vẫn là `QUIZ | EXAM`; chỉ nhãn hiển thị đổi: `QUIZ` = **Bài tập**, `EXAM` = **Bài kiểm tra** (FR-37). Phần khác nhau giữa hai loại nằm trong các hàm thuần đã có ở `backend/src/domain/`, nên luật vẫn kiểm thử được mà không cần cơ sở dữ liệu:

| | Bài tập (`QUIZ`) | Bài kiểm tra (`EXAM`) |
|---|---|---|
| Mở | ngay khi xuất bản, không có giờ mở (BR-34) | theo giờ mở bắt buộc (BR-09, BR-11) |
| Đóng | hạn chót không bắt buộc | giờ đóng bắt buộc |
| Số lần làm | mặc định không giới hạn (`null`), có thể đặt 1–20 (FR-38) | cố định 1 (BR-11) |
| Hiện điểm ngay | mặc định bật | không, chờ công bố (BR-22) |
| Đáp án | sau mỗi lượt nếu không giới hạn (BR-35) | sau khi công bố |
| Chống gian lận | mặc định tắt | mặc định bật |
| File báo cáo, thống kê | tải lúc nào cũng được | chỉ khi đã kết thúc (BR-36) |

Requirements: #[[file:.kiro/specs/exercise-and-test/requirements.md]]

## Architecture
Không thêm module. Các thay đổi nằm ở chỗ luật đã sống:

- `domain/exam-settings.ts`: mặc định và kiểm tra theo loại (Req 2.3, 2.4, 2.7, 4.1, 4.2).
- `domain/exam-status.ts`: `statusAfterPublish` bỏ `openAt` của bài tập (Req 2.1).
- `domain/attempt.ts`: `joinCheck` hiểu `maxAttempts = null` (Req 2.5).
- `domain/results.ts`: `resultVisibility` thêm nhánh BR-35; thêm `canExportReports`, `gradeBand`, `scoreSummary` (Req 3, 5).
- `exams/exams.service.ts`: khi xuất bản bài tập ghi `openAt = null` (Req 2.1, 6.3).
- `results/results.service.ts` + `results.controller.ts`: hai file Excel bằng exceljs, tạo khi tải (Req 5).
- Frontend: `lib/format.ts` (`EXAM_TYPE_LABEL`), `ExamListPage`, `ExamEditorPage`, `JoinPage`, `MyResultsPage`, `ExamResultsPage`.

```mermaid
flowchart LR
  T[Giáo viên bấm tải] --> C[ResultsController]
  C --> G{canExportReports}
  G -- bài kiểm tra chưa kết thúc --> E[409 TEST_NOT_ENDED]
  G -- được --> Q[Đọc Exam, Attempt, Answer, Classroom]
  Q --> S[officialScore + gradeBand + scoreSummary]
  S --> X[exceljs → .xlsx trả về, không lưu]
```

## Components and Interfaces
| Route | Vai trò | Mô tả |
|---|---|---|
| `GET /exams/:id/reports/scores` | TEACHER (chủ đề) | file báo cáo điểm `bao-cao-diem-<mã>.xlsx`; đường cũ `GET /exams/:id/export` trỏ vào cùng hàm |
| `GET /exams/:id/reports/stats` | TEACHER (chủ đề) | file thống kê điểm `thong-ke-diem-<mã>.xlsx` |

`PATCH /exams/:id` nhận `maxAttempts: number | null` (`null` = không giới hạn). `GET /join/:code` trả `maxAttempts` và `attemptsLeft` có thể là `null`.

### Hàm thuần
- `normalizeExamSettings(input, base?)`:
  - `EXAM`: `maxAttempts = 1`, bắt buộc `openAt`, `closeAt`, `antiCheat` mặc định `true`.
  - `QUIZ`: `openAt = null`; `maxAttempts` mặc định `null`, nếu có thì phải là số nguyên 1–`MAX_ATTEMPTS_LIMIT` (20); `showScoreImmediately` mặc định `true`.
- `statusAfterPublish(exam, now)`: với `QUIZ` coi `openAt = null` nên trả `OPEN` (hoặc `CLOSED` nếu đã quá hạn chót).
- `joinCheck(...)`: `attemptsLeft = null` khi không giới hạn; không bao giờ trả `NO_ATTEMPTS_LEFT` trong trường hợp đó.
- `resultVisibility(...)`: `QUIZ` với `maxAttempts = null` → `showAnswers` theo cài đặt ngay khi lượt `GRADED`.
- `canExportReports({type, status})` → `{ok}` hoặc `{ok: false, code: 'TEST_NOT_ENDED'}`.
- `gradeBand(score)`: Giỏi ≥ 8, Khá ≥ 6,5, Trung bình ≥ 5, Yếu ≥ 3,5, Kém.
- `scoreSummary(scores)` → `{count, average, median, stdDev, highest, lowest, passCount, passRate, bands}`; độ lệch chuẩn tổng thể, làm tròn 2 chữ số; không có điểm thì các giá trị là `null`.

### Nội dung hai file
- **Báo cáo điểm** (sheet `Bao cao diem`): đầu trang gồm tên đề, loại, mã, giờ mở (bài tập ghi giờ xuất bản), giờ đóng, thời lượng, ngày xuất. Bảng: STT, Tên đăng nhập, Họ tên, Lớp (các lớp của giáo viên có học sinh đó), Số lượt, Nộp lần cuối, Lý do nộp, Rời màn hình (tổng các lượt), Điểm (chính thức), Xếp loại.
- **Thống kê điểm**: sheet `Thong ke diem` gồm các chỉ số của `scoreSummary`, phổ điểm 10 khoảng (có thanh dữ liệu) và bảng xếp loại; sheet `Theo cau hoi` gồm câu, mức độ, nội dung (cắt 120 ký tự), số lượt đúng, tổng lượt, tỉ lệ đúng.

### Giao diện
- Tạo đề: chọn "Bài tập" (mặc định) hoặc "Bài kiểm tra", gợi ý một dòng luật của loại đang chọn.
- Sửa đề: với bài tập ẩn ô giờ mở, thay bằng dòng "Bài tập mở ngay khi xuất bản"; giờ đóng đổi nhãn thành "Hạn chót (không bắt buộc)"; ô "Không giới hạn số lần làm". Đổi loại trong form đặt lại số lần làm và các mặc định tương ứng.
- Vào làm bài: "Không giới hạn số lần làm" thay cho "Còn x/y lượt".
- Kết quả: hai nút "File báo cáo điểm", "File thống kê điểm"; bài kiểm tra chưa kết thúc thì khóa nút và hiện "Có sau khi bài kiểm tra kết thúc". Trang tự tải lại trạng thái đề mỗi 15 giây nên nút mở khi đề tự đóng.

## Data Models
Một migration `20261217023000_exercise_and_test`:

```sql
ALTER TABLE "Exam" ALTER COLUMN "maxAttempts" DROP NOT NULL;
UPDATE "Exam" SET "openAt" = NULL WHERE "type" = 'QUIZ' AND "status" = 'DRAFT';
```

- `maxAttempts Int? @default(1)`: `null` = không giới hạn. Giá trị cũ giữ nguyên (Req 6.1).
- Chỉ bài tập còn Nháp bị bỏ giờ mở; bài tập đã xuất bản giữ giờ cũ để không đổi trạng thái đột ngột (Req 6.2).
- Không đổi enum, không đổi lượt làm. Migration chạy tự động khi container `api` khởi động (`prisma migrate deploy`), không cần nạp lại dữ liệu mẫu.

## Error Handling
| Mã | HTTP | Câu báo |
|---|---|---|
| `TEST_NOT_ENDED` | 409 | Bài kiểm tra chưa kết thúc, chưa xuất được báo cáo |
| `EXAM_SETTINGS_INVALID` (từ `normalizeExamSettings`) | 400 | Số lần làm phải từ 1 đến 20 hoặc không giới hạn |
| `EXAM_SETTINGS_INVALID` | 400 | Bài kiểm tra bắt buộc có giờ mở / giờ đóng |
| `NOT_OPEN_YET` | 409 | Bài mở lúc … |
| `EXAM_ENDED` | 409 | Bài đã kết thúc |

Đề của giáo viên khác trả 404 như mọi route của đề (NFR-04).

## Testing Strategy
- Unit (`domain/*.spec.ts`): mặc định bài tập (không giới hạn, bỏ giờ mở, hiện điểm ngay); từ chối 0 và 21, nhận 20 và `null`; đổi sang bài kiểm tra thành 1 lượt; bài tập có giờ mở tương lai vẫn `OPEN` khi xuất bản; `joinCheck` sau 25 lượt vẫn được làm; BR-35; `canExportReports` theo từng trạng thái; `gradeBand` ở các ngưỡng; `scoreSummary` có và không có điểm.
- E2E (`test/app.e2e-spec.ts`): bài tập mở ngay dù gửi giờ mở, làm 3 lượt, mỗi lượt thấy điểm và đáp án; bài kiểm tra trả 409 `TEST_NOT_ENDED` cho cả hai file trước khi đóng, 200 sau khi đóng, giáo viên khác 404; file thống kê có `content-type` Excel.
- Migration: chạy trên cơ sở dữ liệu có đề `QUIZ` Nháp và `EXAM` Đang mở theo schema cũ, kiểm tra số lần làm giữ nguyên và chỉ bài tập Nháp bị bỏ giờ mở.
- Trình duyệt (Playwright): form tạo đề có hai tên mới, form sửa bài tập không có ô giờ mở và tick sẵn "Không giới hạn", trang vào làm bài hiện "Không giới hạn số lần làm", nút tải khóa trước khi kết thúc và tải được hai file sau khi đóng.
