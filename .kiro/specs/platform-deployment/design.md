# Design Document – Nền tảng, chất lượng và triển khai

## Overview
```mermaid
flowchart LR
  U[Trình duyệt] -->|:80 / :443| N[nginx\nReact build + reverse proxy]
  N -->|/api, /socket.io| A[api\nNestJS :3000]
  A --> P[(postgres:16\nvolume pgdata)]
  A --> G[(neo4j:5.26-community\nvolume neo4jdata)]
```
Một EC2 chạy `docker-compose.yml`. Service `neo4j` thuộc profile `neo4j` được bật mặc định qua `COMPOSE_PROFILES=neo4j` trong `.env`; muốn dùng AuraDB thì bỏ profile và đặt `NEO4J_URI=neo4j+s://...`.

## Ngân sách bộ nhớ
| Service | c7i-flex.large (4 GB) | t3.small (2 GB) |
|---|---|---|
| neo4j | heap 512m, pagecache 256m (≈1 GB) | heap 256m, pagecache 64m (≈600 MB) |
| postgres | mặc định (≈150 MB) | `shared_buffers=64MB` |
| api | ≈200 MB | ≈200 MB |
| nginx | ≈10 MB | ≈10 MB |
Thêm swap 2 GB trên máy 2 GB.

## Khởi động API (`docker-entrypoint.sh`)
1. `prisma migrate deploy`
2. `node dist/scripts/seed.js` — tạo tài khoản mẫu nếu bảng User rỗng; nạp `question-bank.cypher` + `normalize.cypher` nếu Neo4j chưa có node `Question` (có retry chờ Neo4j sẵn sàng).
3. `node dist/main.js`

## Hiệu năng
- Lưu câu trả lời là một `upsert` theo khóa duy nhất `(attemptId, examQuestionId)` + một truy vấn đọc lượt có index; không gọi Neo4j.
- Socket.IO chỉ phát `time` mỗi 15 giây mỗi phòng; 100 kết nối là nhỏ.
- Script `backend/scripts/load-test.ts` mô phỏng 100 học sinh lưu đồng thời và in p95 thời gian lưu.

## CI
`.github/workflows/ci.yml`: job `backend` (service postgres + neo4j community, `prisma migrate deploy`, `npm test`, `npm run test:e2e`), job `frontend` (`tsc` + `vite build`).

## Testing Strategy
Xem steering `testing.md`. Kiểm thử thủ công trên Chrome DevTools ở 360 px, chế độ offline.
