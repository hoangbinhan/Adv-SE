---
inclusion: fileMatch
fileMatchPattern: ["**/*.spec.ts", "**/*.e2e-spec.ts", "backend/test/**"]
---

# Quy ước kiểm thử

- Mỗi luật BR trong `backend/src/domain/` có ít nhất một test dương và một test âm; tên test bắt đầu bằng mã luật, ví dụ `it('BR-05: last question takes the remainder', ...)`.
- Hàm phụ thuộc thời gian nhận `now: Date` làm tham số; không gọi `new Date()` bên trong hàm thuần.
- Hàm ngẫu nhiên nhận `rng: () => number` để test lặp lại được.
- E2E (`backend/test/*.e2e-spec.ts`) chạy trên Postgres và Neo4j thật, xóa dữ liệu trước mỗi bộ test, đi hết luồng: tạo giáo viên → câu hỏi → đề → xuất bản → học sinh vào thi → lưu → nộp → chấm → đóng → công bố → thống kê.
- CI (`.github/workflows/ci.yml`) chạy lint kiểu (tsc), unit test, e2e, và build frontend.
