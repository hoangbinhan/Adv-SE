---
inclusion: fileMatch
fileMatchPattern: ["backend/src/**/*.controller.ts", "backend/src/**/dto/**", "frontend/src/api/**"]
---

# Quy ước API

- Tiền tố `/api`. JSON. Thời gian dạng ISO 8601 UTC.
- Xác thực: header `Authorization: Bearer <jwt>`. Mọi route mặc định yêu cầu đăng nhập; route công khai đánh dấu `@Public()`.
- Phân quyền: `@Roles('TEACHER')` + `RolesGuard`. Kiểm tra quyền sở hữu (giáo viên chỉ thấy đề/câu hỏi của mình) trong service, trả 404 thay vì 403 để không lộ sự tồn tại.
- Lỗi nghiệp vụ trả `{ statusCode, code, message, details? }` với `code` là hằng trong `common/errors.ts`, `message` tiếng Việt.
- Lưu câu trả lời: `PUT /api/attempts/:id/answers/:examQuestionId`, header `X-Attempt-Session` (khóa thiết bị BR-15). Phản hồi kèm `serverNow` để đồng bộ đồng hồ.
- Socket.IO namespace `/attempts`: sự kiện `join`, `time`, `locked`, `submitted`, `deadline-changed`.

| Nhóm | Route chính |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` |
| Users (ADMIN) | `GET/POST /admin/users`, `PATCH /admin/users/:id` (lock, role, resetPassword) |
| Profile | `PATCH /me` |
| Question bank | `GET /curriculum`, `GET/POST /questions`, `GET/PUT/DELETE /questions/:id`, `POST /questions/:id/clone`, `POST /questions/import`, `GET /questions/import/template` |
| Exams | `GET/POST /exams`, `GET/PATCH/DELETE /exams/:id`, `PUT /exams/:id/questions`, `POST /exams/:id/random`, `POST /exams/:id/split-points`, `GET /exams/:id/preview`, `POST /exams/:id/publish`, `POST /exams/:id/close`, `POST /exams/:id/publish-results`, `POST /exams/:id/duplicate`, `POST /exams/:id/archive` |
| Taking | `GET /join/:code`, `POST /join/:code/start`, `GET /attempts/:id`, `POST /attempts/:id/session`, `PUT /attempts/:id/answers/:eqId`, `POST /attempts/:id/events`, `POST /attempts/:id/submit`, `GET /time` |
| Results | `GET /me/attempts`, `GET /attempts/:id/result`, `GET /exams/:id/stats`, `GET /exams/:id/attempts`, `GET /exams/:id/attempts/:attemptId`, `GET /exams/:id/reports/scores` (báo cáo điểm, giữ đường cũ `GET /exams/:id/export`), `GET /exams/:id/reports/stats` (thống kê điểm) |
| Teacher | `GET /teacher/dashboard`, `GET/POST /teacher/classes`, `PATCH/DELETE /teacher/classes/:id`, `POST /teacher/classes/:id/members`, `DELETE /teacher/classes/:id/members/:studentId`, `GET /teacher/students?classId=`, `GET /teacher/students/:id` |
