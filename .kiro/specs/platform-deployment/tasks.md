# Implementation Plan – Nền tảng, chất lượng và triển khai

- [x] 1. Dockerfile backend (multi-stage, prisma generate, entrypoint migrate + seed)
  - _Requirements: 5.1, 5.2_
- [x] 2. Dockerfile frontend + `deploy/nginx.conf` (SPA fallback, proxy `/api` và `/socket.io` có WebSocket)
  - _Requirements: 5.1, 3.1_
- [x] 3. `docker-compose.yml` với healthcheck, volume, giới hạn bộ nhớ, profile `neo4j`; `.env.example`
  - _Requirements: 1.2, 2.2, 5.1, 5.3_
- [x] 4. Script seed nạp Neo4j có chờ sẵn sàng và bỏ qua khi đã có dữ liệu
  - _Requirements: 5.2_
- [x] 5. GitHub Actions chạy typecheck, unit, e2e, build frontend
  - _Requirements: 5.5_
- [x] 6. Script đo tải 100 học sinh lưu đồng thời
  - _Requirements: 1.1_
- [x] 7. Hướng dẫn triển khai AWS `deploy/AWS-DEPLOY.md` (EC2 c7i-flex.large, security group, Docker, .env, chạy, HTTPS tùy chọn, tắt máy để tiết kiệm credit, phương án 2 GB và AuraDB)
  - _Requirements: 5.3, 5.4_
- [x] 8. README ở gốc repo: giới thiệu, cách chạy local, tài khoản mẫu, cấu trúc `.kiro`
  - _Requirements: 3.2_
