# Triển khai lên AWS (một máy EC2, Docker Compose)

Toàn bộ hệ thống chạy trên **một máy EC2**: Nginx + React, API NestJS, PostgreSQL, Neo4j. Lần chạy đầu tiên API tự tạo bảng, tạo 3 tài khoản mẫu và nạp 517 câu hỏi Tin học 12 vào Neo4j.

## 1. Chọn máy

| Phương án | Loại máy | RAM | Ghi chú |
|---|---|---|---|
| **Khuyên dùng** (tài khoản Free plan mới, dùng credit) | `c7i-flex.large` | 4 GB | Chạy đủ 4 dịch vụ với cấu hình mặc định, đã thử với 100 học sinh lưu bài cùng lúc trên máy dev (p95 273 ms) |
| Tiết kiệm credit | `t3.small` / `t4g.small` | 2 GB | Phải bật swap và giảm bộ nhớ (mục 6). Chưa thử chạy thật |
| Tài khoản Free Tier cũ (chỉ có micro 1 GB) | `t3.micro` + **Neo4j AuraDB Free** | 1 GB | Neo4j không đủ RAM trên micro, chuyển sang AuraDB (mục 7) |

Ổ đĩa: 20 GB gp3 là đủ. Hệ điều hành: **Ubuntu Server 24.04 LTS** (x86_64; nếu chọn `t4g` thì lấy bản arm64).

Vùng (region): `ap-southeast-1` (Singapore) gần Việt Nam nhất. Nếu không thấy loại máy trên ở vùng đó, chọn vùng khác.

## 2. Tạo máy EC2

1. EC2 → Launch instance → đặt tên, chọn Ubuntu 24.04, chọn loại máy ở trên.
2. Key pair: tạo mới (tải file `.pem` về).
3. Security group, mở cổng vào:
   - `22` (SSH) — nên giới hạn "My IP"
   - `80` (HTTP) — Anywhere
   - `443` (HTTPS) — Anywhere, chỉ cần khi dùng tên miền (mục 5)
4. Storage 20 GB gp3 → Launch.
5. (Tùy chọn) gắn Elastic IP để địa chỉ không đổi sau mỗi lần tắt/bật máy.

## 3. Cài Docker

```bash
ssh -i khoa.pem ubuntu@<IP-cong-khai>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
exit   # đăng nhập lại để nhóm docker có hiệu lực
```

## 4. Chạy hệ thống

```bash
git clone https://github.com/hoangbinhan/Adv-SE.git
cd Adv-SE
cp .env.example .env
nano .env        # đổi POSTGRES_PASSWORD, NEO4J_PASSWORD, JWT_SECRET (openssl rand -hex 32)
docker compose up -d --build
docker compose logs -f api     # chờ dòng "API listening on :3000/api"
```

Mở `http://<IP-cong-khai>` và đăng nhập bằng tài khoản mẫu:

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Quản trị | `admin` | `admin123` |
| Giáo viên | `gv01` | `gv123456` |
| Học sinh | `hs01` | `hs123456` |

**Đổi mật khẩu các tài khoản này ngay** (trang Hồ sơ), vì ai cũng đọc được README.

Lệnh hay dùng:

```bash
docker compose ps                 # trạng thái, cột STATUS phải là healthy
docker compose logs -f api        # nhật ký API
git pull && docker compose up -d --build   # cập nhật phiên bản mới
docker compose down               # dừng (dữ liệu vẫn còn trong volume)
```

Sao lưu Postgres:

```bash
docker compose exec postgres pg_dump -U exam exam > backup-$(date +%F).sql
```

## 5. HTTPS với tên miền (tùy chọn)

1. Trỏ bản ghi A của tên miền (ví dụ `thi.example.com`) về IP của máy.
2. Trong `.env` thêm `DOMAIN=thi.example.com` và đổi `HTTP_PORT=8080`.
3. Chạy:

```bash
docker compose -f docker-compose.yml -f deploy/docker-compose.https.yml up -d --build
```

Caddy tự xin chứng chỉ Let's Encrypt và chuyển HTTP sang HTTPS. Cổng 8080 không cần mở trong security group.

## 6. Máy 2 GB (t3.small / t4g.small)

Bật 2 GB swap trước khi build:

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Thêm vào `.env`:

```
NEO4J_HEAP=256m
NEO4J_PAGECACHE=64m
NEO4J_MEM=700m
PG_SHARED_BUFFERS=64MB
PG_MEM=256m
API_MEM=384m
```

## 7. Dùng Neo4j AuraDB Free thay cho container Neo4j

1. Tạo instance AuraDB Free tại console.neo4j.io, lưu lại URI, user, mật khẩu.
2. Trong `.env`: xóa dòng `COMPOSE_PROFILES=neo4j`, thêm

```
NEO4J_URI=neo4j+s://xxxxxxxx.databases.neo4j.io
NEO4J_USER=neo4j
NEO4J_PASSWORD=<mat-khau-aura>
```

3. `docker compose up -d --build`. API tự nạp ngân hàng câu hỏi vào AuraDB lần đầu (517 câu, dưới giới hạn 200k node của gói Free).

## 8. Tiết kiệm credit

- Tắt máy (Stop) khi không dùng: dữ liệu trên ổ EBS vẫn giữ, chỉ trả phí ổ đĩa nhỏ. Bật lại, các container tự chạy (`restart: unless-stopped`).
- Theo dõi credit còn lại ở Billing → Credits. Tài khoản Free plan ngừng chạy tài nguyên khi hết credit hoặc hết thời hạn của gói (trừ khi nâng lên gói trả phí), nên kiểm tra trước buổi bảo vệ đồ án.
- Xóa (Terminate) máy và Elastic IP khi xong đồ án.
