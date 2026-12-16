# Design Document – Nền tảng, chất lượng và triển khai

## Overview
Toàn bộ hệ thống chạy bằng Docker Compose trên một máy EC2: `nginx` phục vụ bản build React và chuyển tiếp API, `api` là NestJS, dữ liệu nằm ở `postgres` và `neo4j`. Spec này lo bộ nhớ, khởi động, hiệu năng cho 100 học sinh, CI và kiểm thử.

## Architecture
### Sơ đồ triển khai
```mermaid
flowchart LR
  U[Trình duyệt] -->|:80 / :443| N[nginx\nReact build + reverse proxy]
  N -->|/api, /socket.io| A[api\nNestJS :3000]
  A --> P[(postgres:16\nvolume pgdata)]
  A --> G[(neo4j:5.26-community\nvolume neo4jdata)]
```
Một EC2 chạy `docker-compose.yml`. Service `neo4j` thuộc profile `neo4j` được bật mặc định qua `COMPOSE_PROFILES=neo4j` trong `.env`; muốn dùng AuraDB thì bỏ profile và đặt `NEO4J_URI=neo4j+s://...`.

### Ngân sách bộ nhớ
| Service | c7i-flex.large (4 GB) | t3.small (2 GB) |
|---|---|---|
| neo4j | heap 512m, pagecache 256m (≈1 GB) | heap 256m, pagecache 64m (≈600 MB) |
| postgres | mặc định (≈150 MB) | `shared_buffers=64MB` |
| api | ≈200 MB | ≈200 MB |
| nginx | ≈10 MB | ≈10 MB |
Thêm swap 2 GB trên máy 2 GB.

### Khởi động API (`docker-entrypoint.sh`)
1. `prisma migrate deploy`
2. `node dist/scripts/seed.js` — tạo tài khoản mẫu nếu bảng User rỗng; nạp `question-bank.cypher` + `normalize.cypher` nếu Neo4j chưa có node `Question` (có retry chờ Neo4j sẵn sàng).
3. `node dist/main.js`

### Hiệu năng
- Lưu câu trả lời là một `upsert` theo khóa duy nhất `(attemptId, examQuestionId)` + một truy vấn đọc lượt có index; không gọi Neo4j.
- Socket.IO chỉ phát `time` mỗi 15 giây mỗi phòng; 100 kết nối là nhỏ.
- Script `backend/scripts/load-test.ts` mô phỏng 100 học sinh lưu đồng thời và in p95 thời gian lưu.

## Components and Interfaces
| Service | Image | Cổng | Ghi chú |
|---|---|---|---|
| `nginx` | build từ `frontend/Dockerfile` | `HTTP_PORT` (mặc định 80) ra ngoài | trả bản build, chuyển `/api` và `/socket.io` tới `api` |
| `api` | build từ `backend/Dockerfile` | 3000 trong mạng compose | chạy `docker-entrypoint.sh` |
| `postgres` | `postgres:16` | 5432 trong mạng compose | volume `pgdata`, healthcheck `pg_isready` |
| `neo4j` | `neo4j:5.26-community` | 7687 trong mạng compose | profile `neo4j`, volume `neo4jdata`, healthcheck HTTP 7474 |

### CI
`.github/workflows/ci.yml`: job `backend` (service postgres + neo4j community, `prisma migrate deploy`, `npm test`, `npm run test:e2e`), job `frontend` (`tsc` + `vite build`), job `docker` (`docker compose build`, chạy sau hai job kia).

## Data Models
Không thêm bảng. Dữ liệu bền nằm trong hai volume `pgdata` (Postgres, schema do Prisma migrate) và `neo4jdata` (ngân hàng câu hỏi). Lần chạy đầu `seed.js` tạo tài khoản mẫu và nạp câu hỏi; các lần sau bỏ qua vì đã có dữ liệu.

## Error Handling
- Mọi service đặt `restart: unless-stopped`, máy khởi động lại thì hệ thống tự lên.
- `api` chỉ khởi động sau khi healthcheck của `postgres` và `neo4j` đạt; `seed.js` còn thử lại khi Neo4j chưa sẵn sàng.
- Mỗi service có `mem_limit` để một service dùng quá bộ nhớ không làm treo cả máy.
- Lượt làm quá hạn trong lúc `api` tắt được tự nộp ngay khi khởi động lại (spec submission-grading, NFR-02).

## Testing Strategy
Xem steering `testing.md`. Kiểm thử thủ công trên Chrome DevTools ở 360 px, chế độ offline.
