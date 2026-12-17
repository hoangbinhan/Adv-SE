---
inclusion: always
---

# Cấu trúc dự án

```
.kiro/
  steering/            # hướng dẫn thường trực cho agent (product, tech, structure, ...)
  specs/<feature>/     # requirements.md (EARS) → design.md → tasks.md cho từng tính năng
  hooks/               # agent hooks (*.kiro.hook)
backend/               # NestJS API + Socket.IO
  prisma/              # schema.prisma, migrations, seed
  src/
    domain/            # hàm thuần chứa luật nghiệp vụ (có *.spec.ts đi kèm)
    common/            # guard, decorator, filter, tiện ích thời gian
    prisma/            # PrismaService
    neo4j/             # Neo4jService (driver, session)
    auth/              # đăng nhập, đăng ký, JWT
    users/             # quản trị tài khoản, hồ sơ
    question-bank/     # CRUD câu hỏi trên Neo4j, cây chương trình, nhập Excel
    exams/             # tạo đề, vòng đời, xuất bản (snapshot), lịch chuyển trạng thái
    attempts/          # vào thi, làm bài, tự lưu, chống gian lận, gateway realtime
    grading/           # chấm điểm, tự nộp
    results/           # kết quả, thống kê, file báo cáo điểm và thống kê điểm (Excel), tổng quan giáo viên
    classes/           # lớp của giáo viên, học sinh của tôi
  test/                # e2e (*.e2e-spec.ts)
frontend/              # React + Vite
  src/
    api/               # client HTTP, hook TanStack Query
    components/ui/     # component kiểu shadcn
    features/<area>/   # trang và component theo vai trò: auth, admin, teacher, student
    lib/               # thời gian UTC+7, đồng hồ máy chủ, hàng đợi lưu offline
neo4j/                 # neo4j.dump gốc, seed mẫu, script chuẩn hóa, hướng dẫn xuất
deploy/                # nginx.conf, hướng dẫn AWS
docker-compose.yml
```

## Quy ước
- Tên file kebab-case; class PascalCase; mỗi module NestJS có `*.module.ts`, `*.controller.ts`, `*.service.ts`, DTO trong `dto/`.
- Mã nguồn, tên biến, commit message bằng **tiếng Anh**; nội dung giao diện và spec bằng **tiếng Việt**.
- Mỗi mã lỗi nghiệp vụ là một hằng trong `backend/src/common/errors.ts`, kèm thông điệp tiếng Việt hiển thị cho người dùng.
- Mỗi commit tương ứng một nhóm task trong `tasks.md`; tick `[x]` khi task hoàn thành.
- Spec mới theo cùng khuôn: mỗi Requirement trong `requirements.md` có dòng `**User Story:** Là <vai trò>, tôi muốn <việc>, để <lợi ích>.` rồi tới tiêu chí chấp nhận EARS; `design.md` có đủ sáu mục `Overview`, `Architecture`, `Components and Interfaces`, `Data Models`, `Error Handling`, `Testing Strategy` (mục không áp dụng thì ghi rõ, ví dụ "Không thay đổi dữ liệu").
- Tham chiếu file trong spec dùng đường dẫn tính từ gốc workspace (ví dụ `requirements.md`, `.kiro/specs/exam-taking/design.md`), không dùng `../`.
