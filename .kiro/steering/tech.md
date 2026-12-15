---
inclusion: always
---

# Công nghệ

## Kiến trúc tổng thể
Polyglot persistence: **PostgreSQL** giữ dữ liệu giao dịch (tài khoản, đề, lượt làm, câu trả lời, điểm); **Neo4j** giữ ngân hàng câu hỏi dạng đồ thị chương trình học (Môn → Lớp → Định hướng → Chủ đề → Bài → Kiến thức/Kỹ năng ← Câu hỏi → Phương án, Câu hỏi → Mức độ).

Khi xuất bản đề, nội dung câu hỏi và phương án được **chụp (snapshot)** sang Postgres. Làm bài và chấm điểm chỉ đọc Postgres, không cần transaction giữa hai CSDL và thỏa BR-04.

## Stack
| Tầng | Công nghệ |
|---|---|
| Frontend | React 19 + Vite + TypeScript, Tailwind CSS v4, component kiểu shadcn/ui (cva + tailwind-merge + Radix), TanStack Query, React Router, socket.io-client |
| Backend | NestJS 11 (TypeScript), Passport JWT, bcrypt, class-validator, @nestjs/schedule, Socket.IO gateway |
| CSDL quan hệ | PostgreSQL 16 qua Prisma 6 |
| CSDL đồ thị | Neo4j 5 (Community trong Docker hoặc AuraDB Free) qua `neo4j-driver` |
| Excel | exceljs (nhập câu hỏi, xuất bảng điểm) |
| Kiểm thử | Jest (unit cho luật nghiệp vụ, e2e với supertest trên Postgres + Neo4j thật) |
| Triển khai | Docker Compose (Nginx + API + Postgres + Neo4j) trên một EC2; GitHub Actions chạy test |

## Quy tắc kỹ thuật
- Không dùng Redis: tự nộp khi hết giờ bằng job định kỳ `@Interval` trong NestJS quét lượt quá hạn (đủ cho 100 học sinh, NFR-01).
- Luật nghiệp vụ viết thành **hàm thuần** trong `backend/src/domain/` để kiểm thử độc lập (BR-05, BR-07, BR-08, BR-09, BR-10, BR-16, BR-19, BR-21, BR-22, BR-28).
- Đồng hồ: client lấy `serverNow` từ API/Socket, tính độ lệch, đếm ngược theo `deadlineAt` của máy chủ (BR-13, NFR-03).
- Không bao giờ gửi `isCorrect` xuống trình duyệt khi lượt làm còn `IN_PROGRESS` (NFR-04).
- Kết nối Neo4j qua biến môi trường `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD` để chạy được cả container và AuraDB.
- Mật khẩu băm bằng bcrypt (cost 10). JWT hết hạn 12 giờ. Mỗi request kiểm tra tài khoản còn hoạt động và vai trò (NFR-04).
- Lưu thời gian dạng UTC trong CSDL; chuyển sang UTC+7 khi hiển thị.

## Lệnh thường dùng
```bash
docker compose up -d                    # chạy toàn bộ hệ thống
cd backend && npm run test              # unit test luật nghiệp vụ
cd backend && npm run test:e2e          # e2e (cần Postgres + Neo4j)
cd backend && npx prisma migrate dev    # tạo migration
cd backend && npm run seed              # tạo tài khoản mẫu + nạp câu hỏi vào Neo4j
cd frontend && npm run dev              # dev server http://localhost:5173
```
