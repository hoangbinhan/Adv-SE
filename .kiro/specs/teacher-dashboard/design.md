# Design Document – Trang tổng quan của giáo viên

## Overview
Một route đọc `GET /teacher/dashboard` trả toàn bộ số liệu trong một lần gọi. Phần tính toán nằm trong hàm thuần `buildDashboard()` ở `backend/src/domain/dashboard.ts` để kiểm thử không cần cơ sở dữ liệu; service chỉ lấy dữ liệu từ Postgres. Ngân hàng câu hỏi (Neo4j) không tham gia.

## Architecture
`DashboardController` + `DashboardService` nằm trong `ResultsModule` (`backend/src/results/`). Service chỉ đọc Postgres; mọi phép tính ở hàm thuần `buildDashboard()` trong `backend/src/domain/dashboard.ts`.

### Luồng dữ liệu
1. `ExamsService.list(teacherId)` lấy đề chưa lưu trữ và cập nhật trạng thái theo giờ (BR-09), giống trang danh sách đề.
2. `prisma.attempt.findMany({ examId in [...] })` lấy mọi lượt làm kèm tên học sinh (chỉ cột cần dùng).
3. `buildDashboard({ exams, attempts, now })` trả về đoạn dưới; service thêm `classes` = số lớp của giáo viên:

```ts
{
  totals: { exams, byStatus: Record<ExamStatus, number>, submitted, inProgress, students, antiCheat },
  scores: { graded, average, passRate, histogram: number[10] } | { graded: 0 },
  activity: { date: 'YYYY-MM-DD', count }[14],      // giờ VN, ngày cũ nhất trước
  upcoming: { id, title, status, code, at, kind: 'OPENS' | 'CLOSES' }[≤5],
  awaitingResults: { id, title, closedAt }[],
  topExams: { id, title, status, submitted, average }[≤5],
  recent: { attemptId, examId, examTitle, studentName, submittedAt, submitReason, score }[≤8],
}
```

## Components and Interfaces
| Route | Vai trò | Mô tả |
|---|---|---|
| `GET /teacher/dashboard` | TEACHER | số liệu như trên |

Frontend: `features/teacher/DashboardPage.tsx` ở `/teacher`, `homeFor('TEACHER') = '/teacher'`, mục nav "Tổng quan" (icon `LayoutDashboard`). Dùng `StatCard`, `StatusBadge`, `Empty`, `PageHeader` của #[[file:.kiro/specs/ui-refresh/design.md]]; biểu đồ cột vẽ bằng div như trang kết quả, không thêm thư viện.

### Quy tắc tính của `buildDashboard()`
- Điểm chính thức từng (học sinh, đề) dùng `officialScore()` sẵn có, chỉ trên lượt `GRADED`. `average` làm tròn 2 chữ số; `passRate` = tỉ lệ điểm ≥ 5, làm tròn 1 chữ số, đơn vị %. Ngưỡng 5 là mặc định của trang này (requirements.md không nêu), ghi ở `.kiro/steering/business-rules.md`.
- `histogram` dùng cùng cách chia khoảng với `buildStats()` (khoảng cuối gồm cả 10).
- `activity`: ngày của `submittedAt` cộng 7 giờ; 14 ngày kết thúc ở hôm nay (giờ VN).
- `upcoming`: `SCHEDULED` có `openAt ≥ now` lấy `openAt`; `OPEN` có `closeAt ≥ now` lấy `closeAt`; sắp tăng dần.
- `topExams`: đề có ít nhất một lượt đã nộp, sắp theo lượt nộp mới nhất; `average` là trung bình điểm chính thức của đề hoặc `null` nếu chưa chấm.
- `recent.score` chỉ có khi lượt đã chấm.

## Data Models
Không thêm bảng; route chỉ đọc `Exam`, `Attempt` và `Classroom`. Kiểu dữ liệu trả về (`Dashboard` trong `dashboard.ts`, cộng `classes` do service thêm) nêu ở mục Luồng dữ liệu.

## Error Handling
- Vai trò khác TEACHER gọi `/teacher/dashboard` → 403 `FORBIDDEN`.
- Không có đề hoặc chưa có lượt nộp không phải lỗi: `scores = {graded: 0}`, các danh sách rỗng; chưa có đề thì trang hiện khung trống `Empty` "Chưa có đề nào" với nút "Tạo đề đầu tiên".
- Khi đang tải, trang hiện `Spinner`.

## Testing Strategy
- Unit `dashboard.spec.ts`: không có dữ liệu; đếm theo trạng thái; điểm chính thức theo cách tính của đề; ngày theo giờ VN ở mốc 17:00 UTC; thứ tự `upcoming`; `recent` ẩn điểm của lượt chưa chấm.
- E2E: giáo viên gọi `/teacher/dashboard` thấy đề và lượt nộp của mình; học sinh gọi bị 403.
- Playwright: chụp trang ở 1366 px và 390 px, kiểm tra không tràn ngang.
