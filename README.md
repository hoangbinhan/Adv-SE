# Hệ thống thi và kiểm tra trực tuyến

Đồ án môn Công nghệ phần mềm nâng cao, đề tài **SDD with Kiro** (Spec-Driven Development). Đặc tả gốc ở [`requirements.md`](requirements.md); toàn bộ quá trình phân tích và triển khai theo quy ước của Kiro nằm trong thư mục [`.kiro/`](.kiro).

- **Quản trị**: quản lý tài khoản giáo viên, học sinh; khóa tài khoản.
- **Giáo viên**: ngân hàng câu hỏi (517 câu Tin học 12 có sẵn, thêm, sửa, nhập Excel), soạn đề (chọn tay hoặc bốc ngẫu nhiên theo mức độ), xuất bản mã đề 6 ký tự, đóng bài, công bố kết quả, thống kê, xuất bảng điểm Excel.
- **Học sinh**: vào thi bằng mã, làm bài trên điện thoại hoặc máy tính, tự lưu từng câu, đồng hồ theo giờ máy chủ, chống gian lận, xem điểm và đáp án khi được phép.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Giao diện | React 19, Vite, TypeScript, Tailwind CSS 4, TanStack Query, Socket.IO client |
| API | NestJS 11, JWT, Socket.IO, tác vụ định kỳ (tự nộp bài khi hết giờ) |
| Dữ liệu | PostgreSQL 16 qua Prisma (tài khoản, đề, bài làm); Neo4j 5 (ngân hàng câu hỏi dạng đồ thị Môn → Khối → Chương → Bài → Câu hỏi) |
| Triển khai | Docker Compose trên một máy EC2, Nginx, GitHub Actions |

Khi xuất bản đề, câu hỏi được chụp lại (snapshot) từ Neo4j vào Postgres, nên sửa ngân hàng câu hỏi sau đó không làm đổi đề đang thi.

## Cấu trúc `.kiro`

```
.kiro/
  steering/   quy tắc chung cho mọi spec: sản phẩm, công nghệ, cấu trúc, luật nghiệp vụ,
              quy ước API, giao diện, kiểm thử, ngân hàng câu hỏi Neo4j
  specs/      mỗi tính năng một thư mục gồm requirements.md (EARS), design.md, tasks.md
    auth-accounts, question-bank, exam-authoring, exam-lifecycle,
    exam-taking, submission-grading, results-statistics, platform-deployment
  hooks/      tự động hóa khi lưu tệp: chạy test luật nghiệp vụ, migrate Prisma,
              đồng bộ tasks.md, soát chữ tiếng Việt trên giao diện
```

## Chạy bằng Docker (cách nhanh nhất)

```bash
cp .env.example .env    # đổi các mật khẩu trong .env
docker compose up -d --build
```

Mở http://localhost. Lần đầu API tự tạo bảng, tạo tài khoản mẫu và nạp ngân hàng câu hỏi (khoảng 20 giây).

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Quản trị | `admin` | `admin123` |
| Giáo viên | `gv01` | `gv123456` |
| Học sinh | `hs01` | `hs123456` |

Đổi mật khẩu các tài khoản này trước khi đưa lên Internet. Hướng dẫn đưa lên AWS: [`deploy/AWS-DEPLOY.md`](deploy/AWS-DEPLOY.md).

## Chạy khi phát triển

Cần Node 22 và Docker.

```bash
docker run -d --name pg -p 5432:5432 -e POSTGRES_USER=exam -e POSTGRES_PASSWORD=exam -e POSTGRES_DB=exam postgres:16-alpine
docker run -d --name n4j -p 7474:7474 -p 7687:7687 -e NEO4J_AUTH=neo4j/password123 neo4j:5.26-community

cd backend
cat > .env <<'ENV'
DATABASE_URL=postgresql://exam:exam@localhost:5432/exam?schema=public
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=password123
JWT_SECRET=dev-secret-change-me
ENV
npm ci && npx prisma migrate deploy && npm run build && npm run seed
npm start                     # API ở http://localhost:3000/api

cd ../frontend
npm ci && npm run dev         # giao diện ở http://localhost:5173
```

Kiểm thử:

```bash
cd backend
npm test                      # unit test luật nghiệp vụ (61 test)
npm run test:e2e              # e2e với Postgres + Neo4j thật (11 kịch bản)
npm run load-test -- 100      # 100 học sinh lưu bài cùng lúc, báo p50/p95
```

## Ngân hàng câu hỏi từ `neo4j/neo4j.dump`

File dump được tạo bằng Neo4j bản mới (định dạng block), bản Community không nạp trực tiếp được. Nó đã được xuất một lần sang Cypher ở [`neo4j/seed/question-bank.cypher`](neo4j/seed/question-bank.cypher) (517 câu một đáp án, 18 chương, 58 bài, 4 mức độ nhận thức), kèm [`normalize.cypher`](neo4j/seed/normalize.cypher) để thống nhất tên thuộc tính. Lệnh `npm run seed` nạp hai file này khi Neo4j chưa có câu hỏi nào. Đặt `SEED_FORCE=true` để nạp lại.

Muốn xuất lại từ một dump mới: nạp dump vào Neo4j Desktop (hoặc image `neo4j:enterprise` với giấy phép dùng thử), rồi xuất các nút Subject, Grade, Orientation, Topic, Lesson, Knowledge, Skill, CognitiveLevel, Question, AnswerOption cùng quan hệ giữa chúng ra file Cypher (ví dụ bằng APOC `apoc.export.cypher.query`) và thay file `question-bank.cypher`.

Trong dump gốc, nhiều câu bị dính chữ (thiếu dấu cách sau các chữ như ữ, ể, ố: "dữliệu", "ngữPython"). Script [`neo4j/tools/fix_glued_words.py`](neo4j/tools/fix_glued_words.py) đã tách lại theo âm tiết tiếng Việt trên file seed: 603 chuỗi được sửa (164 câu hỏi, 439 phương án), danh sách đầy đủ ở [`glued-words-changes.tsv`](neo4j/tools/reports/glued-words-changes.tsv). Chỗ máy không chắc thì không sửa mà ghi ra [`glued-words-review.md`](neo4j/tools/reports/glued-words-review.md) để duyệt tay. Nếu thay file seed bằng bản xuất mới, chạy lại `python3 neo4j/tools/fix_glued_words.py`.

Nạp lại câu hỏi đã sửa vào Neo4j đang có dữ liệu cũ (không cần xóa volume, tài khoản và đề thi giữ nguyên; câu do giáo viên tự thêm không bị đụng tới, còn câu từ dump mà giáo viên đã sửa sẽ bị ghi đè):

```bash
docker compose up -d --build
docker compose exec -e SEED_FORCE=true api node dist/scripts/seed.js
```

Đề đã xuất bản giữ nguyên nội dung câu hỏi lúc xuất bản (đã chép sang Postgres); đề nháp và đề tạo sau sẽ thấy chữ đã sửa.
