# Design Document – Lớp và học sinh của giáo viên

## Overview
Hai bảng mới trong Postgres, một module NestJS `classes`, một trang `Học sinh` ở frontend. Luật nằm trong hàm thuần `backend/src/domain/classes.ts`. Neo4j không tham gia.

## Architecture
`ClassesModule` (`backend/src/classes/`): `ClassesController` + `ClassesService` dùng Prisma. Danh sách đề lấy qua `ExamsService.list()`, lượt làm lấy từ bảng `Attempt`. Luật nằm trong hàm thuần `backend/src/domain/classes.ts`. Frontend: `features/teacher/StudentsPage.tsx`.

## Components and Interfaces
| Route | Vai trò | Mô tả |
|---|---|---|
| `GET /teacher/classes` | TEACHER | lớp của tôi kèm `memberCount` |
| `POST /teacher/classes` | TEACHER | `{name, description?}`; trùng tên → 409 `CLASS_NAME_TAKEN` |
| `PATCH /teacher/classes/:id` | TEACHER | đổi tên, ghi chú |
| `DELETE /teacher/classes/:id` | TEACHER | xóa lớp và danh sách |
| `POST /teacher/classes/:id/members` | TEACHER | `{usernames: string[]}` (≤ 500) → `{added, notFound, notStudent, already}` |
| `DELETE /teacher/classes/:id/members/:studentId` | TEACHER | gỡ khỏi lớp |
| `GET /teacher/students?classId=` | TEACHER | học sinh của tôi (BR-33), lọc theo lớp |
| `GET /teacher/students/:id` | TEACHER | `{student, classes, exams}`; không phải học sinh của tôi → 404 |

Lớp của người khác luôn trả 404 như mọi dữ liệu không thuộc quyền (spec auth-accounts, Requirement 5.3). Kết quả lấy từ `ExamsService.list()` (đề chưa lưu trữ và đã lưu trữ) nên trạng thái đề được cập nhật theo giờ như mọi nơi khác.

Frontend `features/teacher/StudentsPage.tsx` ở `/teacher/students`, mục nav "Học sinh":
- Cột trái: danh sách lớp (Tất cả học sinh + từng lớp với số thành viên), nút "Tạo lớp"; trên màn hình hẹp thành hàng chip cuộn ngang.
- Cột phải: ô tìm, bảng học sinh (trên di động thành thẻ), nút "Thêm học sinh" (hộp dán tên đăng nhập, hiện báo cáo bốn nhóm), "Sửa lớp", "Xóa lớp", gỡ từng em.
- Bấm học sinh mở hộp chi tiết với bảng kết quả từng đề, mỗi đề dẫn tới `/teacher/exams/:id/results`.

### Hàm thuần
- `validateClassName(name)` → lỗi tiếng Việt (trống, quá 100 ký tự).
- `splitUsernames(text)` → tên đăng nhập chữ thường, bỏ trùng (frontend dùng bản tương tự).
- `planAddMembers(requested, users, memberIds)` → `{toAdd, added, notFound, notStudent, already}` (BR-32).
- `studentExamRows(studentId, exams, attempts)` → mỗi đề một dòng, điểm chính thức theo `officialScore()` (BR-21).
- `summarizeStudents(students, classesOf, exams, attempts)` → mỗi học sinh một dòng, sắp theo họ tên tiếng Việt.

## Data Models
Migration `20261216003322_teacher_classes`, chỉ thêm bảng.

### Prisma
```prisma
model Classroom {
  id String @id @default(uuid())
  teacherId String          // onDelete: Restrict
  name String
  description String?
  members ClassMember[]
  @@unique([teacherId, name]) // BR-32
}
model ClassMember {
  classId String            // onDelete: Cascade: xóa lớp thì xóa danh sách
  studentId String          // onDelete: Restrict
  addedAt DateTime @default(now())
  @@id([classId, studentId])
}
```
Không có quan hệ nào từ lớp tới `Attempt`, nên xóa lớp không chạm bài làm (BR-24).

## Error Handling
| Mã | HTTP | Khi nào |
|---|---|---|
| `VALIDATION_ERROR` | 400 | tên lớp trống hoặc quá 100 ký tự, gửi quá 500 tên đăng nhập |
| `CLASS_NAME_TAKEN` | 409 | đã có lớp cùng tên của chính giáo viên đó |
| `NOT_FOUND` | 404 | lớp hoặc học sinh không thuộc giáo viên đang đăng nhập |
| `FORBIDDEN` | 403 | vai trò khác TEACHER gọi các route này |

Tên đăng nhập không tìm thấy, không phải học sinh hoặc đã trong lớp không phải lỗi: được trả về trong ba nhóm `notFound`, `notStudent`, `already`.

## Testing Strategy
- Unit `classes.spec.ts`: tên lớp; tách tên đăng nhập; bốn nhóm khi thêm; điểm chính thức theo cách tính của đề; chỉ tính đề được đưa vào.
- E2E: tạo lớp, trùng tên 409, giáo viên khác đặt trùng được; thêm thành viên đủ bốn nhóm; giáo viên khác không thêm được vào lớp của tôi (404) và không xem được học sinh của tôi (404); học sinh gọi 403; xóa lớp xong bài làm vẫn còn.
