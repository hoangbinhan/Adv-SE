// Chapters 6–8, references and appendices.
const { p, bullet, chapter, h2, h3, figure, table, code } = require('./lib');
const { Paragraph, TextRun, AlignmentType } = require('docx');
const D = (f) => `${__dirname}/diagrams/${f}.png`;

function chapter6() {
  return [
    chapter(6, 'KIỂM THỬ VÀ ĐÁNH GIÁ'),
    h2('6.1. Chiến lược kiểm thử'),
    p('Chiến lược kiểm thử ghi trong `.kiro/steering/testing.md` và đặc tả `platform-deployment` gồm bốn lớp. Lớp dưới cùng là kiểm thử đơn vị cho các hàm luật nghiệp vụ thuần, chạy nhanh và bao phủ mọi nhánh của từng luật. Lớp thứ hai là kiểm thử đầu cuối gọi API thật trên PostgreSQL và Neo4j thật, kiểm tra các luồng nghiệp vụ trọn vẹn. Lớp thứ ba là kiểm thử tải cho NFR-01. Lớp ngoài cùng là quy trình CI chạy tự động mọi lớp trên mỗi lần đẩy mã.'),
    h2('6.2. Kiểm thử đơn vị'),
    p('Có 10 tệp kiểm thử đơn vị với 83 ca, tất cả đều đạt khi chạy lệnh `npx jest src/domain` ngày 17/12/2026. Mỗi luật có ít nhất một ca dương và một ca âm, tên ca bắt đầu bằng mã luật (Bảng 6.1).'),
    ...table('Bảng 6.1. Kiểm thử đơn vị theo tệp', ['Tệp kiểm thử', 'Số ca', 'Luật được kiểm tra'], [
      ['attempt.spec.ts', '15', 'BR-09 – BR-12, BR-14, BR-16, BR-17, FR-38'],
      ['exam-status.spec.ts', '13', 'BR-05, BR-06, BR-07, BR-09, BR-24, BR-34'],
      ['results.spec.ts', '15', 'BR-21 – BR-23, BR-28, BR-35, BR-36, xếp loại điểm'],
      ['random.spec.ts', '6', 'BR-08'],
      ['dashboard.spec.ts', '6', 'BR-21, cách tính tỉ lệ đạt của trang tổng quan'],
      ['points.spec.ts', '5', 'BR-05'],
      ['question.spec.ts', '5', 'BR-01'],
      ['grading.spec.ts', '5', 'BR-18, BR-19, BR-26'],
      ['exam-settings.spec.ts', '8', 'BR-11, BR-34, FR-38'],
      ['classes.spec.ts', '5', 'BR-32, BR-33'],
      ['Tổng', '83', ''],
    ], [0.3, 0.12, 0.58], { center: [1] }),
    h2('6.3. Kiểm thử đầu cuối'),
    p('Tệp `backend/test/app.e2e-spec.ts` khởi động ứng dụng NestJS đầy đủ và gọi API thật bằng Supertest. Bảng 6.2 liệt kê 14 kịch bản. Các kịch bản chạy trong CI sau khi di trú và nạp dữ liệu mẫu; lần chạy CI trên commit `ea0af1c` ngày 17/12/2026 đạt toàn bộ.'),
    ...table('Bảng 6.2. Kịch bản kiểm thử đầu cuối', ['Nhóm', 'Kịch bản', 'Yêu cầu liên quan'], [
      ['auth-accounts', 'Từ chối sai mật khẩu và tên đăng nhập trùng', 'FR-01, FR-02, BR-30'],
      ['auth-accounts', 'Kiểm tra vai trò ở mọi yêu cầu', 'NFR-04'],
      ['question-bank', 'Tạo, sửa và bảo vệ câu hỏi', 'FR-05, FR-06, BR-01'],
      ['question-bank', 'Khóa câu hỏi đã nằm trong đề đã xuất bản', 'BR-04'],
      ['exam flow', 'Tạo và xuất bản bài kiểm tra', 'FR-09 – FR-14'],
      ['exam flow', 'Học sinh làm bài, khóa thiết bị và chấm điểm', 'FR-17 – FR-27, BR-15'],
      ['exam flow', 'Từ chối câu trả lời muộn, tự nộp lượt quá hạn', 'BR-16, BR-25'],
      ['exam flow', 'Tự nộp bài của tài khoản bị khóa', 'BR-27'],
      ['exam flow', 'Đóng đề, công bố kết quả, xem và tải thống kê', 'FR-15, FR-29 – FR-31, FR-39'],
      ['teacher classes', 'Quản lý lớp, giáo viên chỉ thấy kết quả đề của mình', 'FR-35, FR-36, BR-32, BR-33'],
      ['teacher classes', 'Quản trị viên tạo tài khoản học sinh', 'FR-03'],
      ['excel import', 'Nhập câu hỏi từ Excel và báo dòng lỗi', 'FR-08'],
      ['anti-cheat', 'Tự nộp khi rời màn hình quá 3 lần ở bài kiểm tra; chỉ tải được file báo cáo điểm sau khi đóng đề', 'FR-26, BR-17, FR-39, BR-36'],
      ['exercise-and-test', 'Bài tập mở ngay khi xuất bản, làm nhiều lần, xem đáp án sau mỗi lượt', 'BR-34, BR-35, FR-38'],
    ], [0.18, 0.5, 0.32]),
    h2('6.4. Kiểm thử tải'),
    p('Kịch bản `backend/scripts/load-test.ts` đăng ký 100 tài khoản học sinh, cho cả 100 cùng vào một đề và thực hiện 5 vòng lưu câu trả lời đồng thời, rồi in độ trễ p50, p95, lớn nhất; kịch bản báo lỗi nếu p95 vượt 1 giây. Kết quả chạy ngày 16/12/2026 trên máy làm việc 4 nhân, 15 GB RAM, API chạy bằng Node.js 22 cùng PostgreSQL 16 và Neo4j 5.26 trong Docker, được trình bày ở Bảng 6.3.'),
    ...table('Bảng 6.3. Kết quả kiểm thử tải 100 học sinh lưu bài đồng thời', ['Chỉ số', 'Kết quả', 'Ngưỡng NFR-01'], [
      ['Số lần lưu', '500 (100 học sinh × 5 vòng)', '—'],
      ['Số lần lỗi', '0', '0'],
      ['p50', '173 ms', '—'],
      ['p95', '208 ms', '< 1 000 ms'],
      ['Lớn nhất', '279 ms', '—'],
    ], [0.3, 0.4, 0.3], { center: [1, 2] }),
    p('Kết quả cho thấy độ trễ lưu thấp hơn ngưỡng khoảng năm lần. Cần lưu ý đây là phép đo trên máy cục bộ, không qua mạng Internet; trên máy chủ EC2 thật, độ trễ còn cộng thêm thời gian truyền mạng của học sinh.'),
    h2('6.5. Tích hợp liên tục'),
    p('Quy trình GitHub Actions trong `.github/workflows/ci.yml` gồm ba công việc. Công việc backend kiểm tra dữ liệu câu hỏi không còn dính chữ, cài gói, sinh Prisma client, kiểm tra kiểu, chạy kiểm thử đơn vị, biên dịch, di trú cơ sở dữ liệu, nạp dữ liệu mẫu và chạy kiểm thử đầu cuối với PostgreSQL và Neo4j chạy dưới dạng dịch vụ. Công việc frontend cài gói và biên dịch giao diện. Công việc docker chạy sau hai công việc trên, dựng toàn bộ ảnh Docker. Lần chạy CI trên commit `ea0af1c` của nhánh `master` (ngày 17/12/2026, thêm bài tập và bài kiểm tra) đạt cả ba công việc.'),
    h2('6.6. Đánh giá mức đáp ứng yêu cầu'),
    p('Bảng 6.4 tổng hợp mức đáp ứng các yêu cầu phi chức năng, phân biệt rõ phần đã kiểm chứng bằng kiểm thử tự động với phần mới được kiểm tra thủ công hoặc chưa kiểm tra.'),
    ...table('Bảng 6.4. Đánh giá mức đáp ứng yêu cầu phi chức năng', ['Mã', 'Đánh giá', 'Bằng chứng'], [
      ['NFR-01', 'Đạt trên máy cục bộ', 'Kiểm thử tải: p95 208 ms với 100 học sinh'],
      ['NFR-02', 'Đạt theo thiết kế, kiểm chứng một phần', 'Hàng đợi cục bộ; tự nộp chạy lại khi khởi động; kiểm thử đầu cuối tự nộp lượt quá hạn'],
      ['NFR-03', 'Đạt theo thiết kế', 'Đồng hồ dựa trên `serverNow` và sự kiện `time`; chưa đo sai lệch tự động'],
      ['NFR-04', 'Đạt', 'Kiểm thử đầu cuối về vai trò và quyền sở hữu; đáp án không gửi khi đang làm'],
      ['NFR-05', 'Đạt một phần', 'Kiểm tra giao diện ở 360, 768, 1024, 1366 px trên Chromium; chưa thử trên Safari, Firefox, Edge thật'],
      ['NFR-06', 'Đạt', 'Giao diện tiếng Việt toàn bộ (Hình 5.1, 5.2)'],
      ['NFR-07', 'Đạt', 'Bảng `AttemptEvent`, cột `startedAt`, `submittedAt`'],
    ], [0.13, 0.32, 0.55]),
    h2('6.7. Đánh giá phương pháp SDD với Kiro'),
    h3('6.7.1. Ưu điểm'),
    bullet('**Yêu cầu không bị trôi.** Mọi thay đổi trong quá trình làm (thêm trang tổng quan, lớp học, cho ADMIN tạo tài khoản học sinh) đều được ghi vào `requirements.md` và đặc tả trước, nên tài liệu luôn khớp với hệ thống.'),
    bullet('**Truy vết rõ ràng.** Mã yêu cầu đi xuyên suốt từ đặc tả, steering, công việc tới tên hàm và tên ca kiểm thử (Bảng 5.4). Khi một ca kiểm thử hỏng, người đọc biết ngay luật nào bị ảnh hưởng.'),
    bullet('**Ngữ cảnh cho tác tử gọn và đúng chỗ.** Nạp steering theo mẫu tệp giúp tác tử nhận đúng quy ước khi sửa đúng phần mã, không phải nhắc lại mỗi lần.'),
    bullet('**Phát hiện mâu thuẫn sớm.** Khi viết đặc tả, đề tài phát hiện tài liệu gốc chỉ nêu 3 mức độ trong khi dữ liệu có 4 mức, và ghi thành quyết định D-01 trước khi viết mã.'),
    h3('6.7.2. Hạn chế'),
    bullet('Chi phí ban đầu cao: phải viết đặc tả, thiết kế và danh sách công việc trước khi có dòng mã đầu tiên.'),
    bullet('Đặc tả có thể lệch khỏi mã nếu không có hook đồng bộ; hook chỉ nhắc tác tử, không bảo đảm tuyệt đối.'),
    bullet('Một số yêu cầu khó viết thành tiêu chí kiểm thử tự động, ví dụ "học sinh dùng được không cần hướng dẫn" (NFR-06) hay chạy trên mọi trình duyệt (NFR-05).'),
  ];
}

function chapter7() {
  return [
    chapter(7, 'TRIỂN KHAI'),
    h2('7.1. Đóng gói bằng Docker Compose'),
    p('Toàn bộ hệ thống được đóng gói trong `docker-compose.yml` với bốn dịch vụ (Bảng 7.1). Mỗi dịch vụ có giới hạn bộ nhớ để chạy được trên một máy ảo nhỏ. Dịch vụ Neo4j thuộc profile `neo4j`, có thể thay bằng Neo4j AuraDB Free khi máy không đủ bộ nhớ.'),
    ...table('Bảng 7.1. Các dịch vụ trong Docker Compose', ['Dịch vụ', 'Ảnh', 'Giới hạn bộ nhớ', 'Vai trò'], [
      ['web', 'Nginx (dựng từ frontend)', '64 MB', 'Phục vụ giao diện, chuyển tiếp /api và /socket.io'],
      ['api', 'Node.js (dựng từ backend)', '512 MB', 'API NestJS; khi khởi động chạy di trú và nạp dữ liệu nếu trống'],
      ['postgres', 'postgres:16-alpine', '512 MB', 'Dữ liệu giao dịch'],
      ['neo4j', 'neo4j:5.26-community', '1 200 MB (heap 512 MB, page cache 256 MB)', 'Ngân hàng câu hỏi'],
    ], [0.13, 0.27, 0.25, 0.35]),
    h2('7.2. Triển khai trên Amazon EC2'),
    p('Hướng dẫn `deploy/AWS-DEPLOY.md` mô tả cách triển khai lên một máy ảo EC2 chạy Ubuntu Server 24.04 LTS, ổ đĩa 20 GB gp3, vùng `ap-southeast-1` (Singapore), mở cổng 22, 80 và 443 (Hình 7.1). HTTPS được cung cấp bằng Caddy qua tệp `deploy/docker-compose.https.yml`, tự xin chứng chỉ Let\'s Encrypt. Bảng 7.2 là các phương án cấu hình máy.'),
    ...figure(D('deployment'), 'Hình 7.1. Sơ đồ triển khai trên Amazon EC2', { maxH: 380 }),
    ...table('Bảng 7.2. Phương án cấu hình máy EC2', ['Phương án', 'Loại máy', 'RAM', 'Ghi chú'], [
      ['Khuyên dùng', 'c7i-flex.large', '4 GB', 'Chạy đủ 4 dịch vụ với cấu hình mặc định'],
      ['Tiết kiệm', 't3.small hoặc t4g.small', '2 GB', 'Phải bật swap 2 GB và giảm bộ nhớ các dịch vụ'],
      ['Tài khoản Free Tier cũ', 't3.micro + Neo4j AuraDB Free', '1 GB', 'Neo4j không đủ RAM trên máy micro nên dùng AuraDB'],
    ], [0.22, 0.3, 0.1, 0.38]),
    p('Đề tài mới chuẩn bị tài liệu và cấu hình triển khai, chưa chạy thật trên EC2; phương án 2 GB cũng chưa được thử. Đây là việc cần làm tiếp theo trước khi dùng cho kỳ thi thật.'),
    h2('7.3. Chạy trên máy cục bộ'),
    p('Trên máy có Docker, hệ thống chạy bằng các lệnh sau; lần đầu khởi động, API tự di trú cơ sở dữ liệu, tạo tài khoản mẫu và nạp 517 câu hỏi vào Neo4j:'),
    ...code(`git clone https://github.com/hoangbinhan/Adv-SE.git && cd Adv-SE
cp .env.example .env
docker compose up -d --build        # .env bật sẵn profile neo4j
# mở http://localhost  (đổi HTTP_PORT trong .env nếu cổng 80 đang bận)`),
    p('Tài khoản mẫu gồm `admin`, `gv01` và `hs01`, mật khẩu ghi trong README; cần đổi mật khẩu trước khi dùng thật.'),
    h2('7.4. Sao lưu dữ liệu'),
    p('Dữ liệu PostgreSQL được sao lưu bằng `pg_dump` chạy trong container, ví dụ `docker compose exec postgres pg_dump -U exam exam > backup-$(date +%F).sql`. Ngân hàng câu hỏi có thể dựng lại từ tệp seed Cypher trong kho mã, còn câu hỏi giáo viên tự tạo nằm trong Neo4j nên cần sao lưu volume của Neo4j.'),
  ];
}

function chapter8() {
  return [
    chapter(8, 'KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN'),
    h2('8.1. Kết quả đạt được'),
    p('Đề tài đã áp dụng trọn vẹn quy trình SDD với Kiro: từ tài liệu yêu cầu EARS, xây dựng 8 tệp steering, 12 đặc tả với 120 công việc và 4 hook; hiện thực hệ thống NestJS, React, PostgreSQL và Neo4j với 517 câu hỏi Tin học 12 từ dữ liệu thật. Các luật khó như hạn nộp khi vào muộn, khóa thiết bị, tự nộp phía máy chủ, ẩn điểm đến khi công bố đều được hiện thực và kiểm chứng bằng 83 kiểm thử đơn vị, 14 kịch bản đầu cuối, kiểm thử tải 100 học sinh và CI.'),
    p('Về phương pháp, đề tài cho thấy SDD giúp yêu cầu không bị trôi khi thay đổi, giúp truy vết hai chiều giữa yêu cầu và mã, và giúp tác tử AI làm việc nhất quán nhờ steering. Đổi lại là chi phí viết đặc tả ban đầu và cần kỷ luật giữ đặc tả đồng bộ với mã.'),
    h2('8.2. Hạn chế'),
    bullet('Chưa đo tải trên máy chủ EC2; kiểm thử tải mới chạy trên máy cục bộ.'),
    bullet('Chống gian lận dựa trên sự kiện của trình duyệt (rời tab, sao chép) nên không ngăn được dùng thiết bị khác; chưa có kiểm thử tự động trên trình duyệt thật cho tính năng này.'),
    bullet('Ngân hàng câu hỏi chưa có câu vận dụng cao và số câu vận dụng còn ít (17 câu), hạn chế việc ra đề phân hóa.'),
    bullet('Chưa kiểm tra trên Safari, Firefox và Edge thật.'),
    h2('8.3. Hướng phát triển'),
    bullet('Đo tải trên EC2 qua Internet và theo dõi bằng nhật ký, cảnh báo.'),
    bullet('Bổ sung kiểm thử giao diện tự động trên nhiều trình duyệt bằng Playwright, gồm kịch bản rời màn hình và mất mạng.'),
    bullet('Khai thác cấu trúc đồ thị: gợi ý câu hỏi theo kiến thức và kỹ năng, phân tích kết quả theo kiến thức để chỉ ra phần học sinh còn yếu.'),
    bullet('Thêm loại câu hỏi mới như nhiều đáp án đúng, đúng/sai nhiều mệnh đề theo định dạng thi tốt nghiệp, trả lời ngắn.'),
  ];
}

const REFS = [
  'Kiro, "Specs," Kiro Documentation. [Online]. Available: https://kiro.dev/docs/specs/. [Accessed: Dec. 16, 2026].',
  'Kiro, "Steering," Kiro Documentation. [Online]. Available: https://kiro.dev/docs/steering/. [Accessed: Dec. 16, 2026].',
  'Kiro, "Hooks," Kiro Documentation. [Online]. Available: https://kiro.dev/docs/hooks/. [Accessed: Dec. 16, 2026].',
  'A. Mavin, P. Wilkinson, A. Harwood, and M. Novak, "Easy Approach to Requirements Syntax (EARS)," in Proc. 17th IEEE Int. Requirements Engineering Conf. (RE\'09), Atlanta, GA, USA, 2009, pp. 317–322, doi: 10.1109/RE.2009.9.',
  'M. Fowler, "PolyglotPersistence," martinfowler.com, Nov. 16, 2011. [Online]. Available: https://martinfowler.com/bliki/PolyglotPersistence.html.',
  'I. Sommerville, Software Engineering, 10th ed. Boston, MA, USA: Pearson, 2016.',
  'ISO/IEC/IEEE 29148:2018, Systems and software engineering — Life cycle processes — Requirements engineering. Geneva, Switzerland: ISO, 2018.',
  'P. J. Sadalage and M. Fowler, NoSQL Distilled: A Brief Guide to the Emerging World of Polyglot Persistence. Upper Saddle River, NJ, USA: Addison-Wesley, 2012.',
  'I. Robinson, J. Webber, and E. Eifrem, Graph Databases: New Opportunities for Connected Data, 2nd ed. Sebastopol, CA, USA: O\'Reilly Media, 2015.',
  'A. Karpathy, post on X (formerly Twitter) introducing the term "vibe coding," Feb. 2025. [Online]. Available: https://x.com/karpathy/status/1886192184808149383.',
  'M. Fowler, UML Distilled: A Brief Guide to the Standard Object Modeling Language, 3rd ed. Boston, MA, USA: Addison-Wesley, 2003.',
  'NestJS, "Documentation." [Online]. Available: https://docs.nestjs.com/. [Accessed: Dec. 16, 2026].',
  'Prisma, "Prisma ORM Documentation." [Online]. Available: https://www.prisma.io/docs/orm. [Accessed: Dec. 16, 2026].',
  'Neo4j, "Cypher Manual." [Online]. Available: https://neo4j.com/docs/cypher-manual/current/. [Accessed: Dec. 16, 2026].',
  'Socket.IO, "Documentation." [Online]. Available: https://socket.io/docs/v4/. [Accessed: Dec. 16, 2026].',
  'Docker, "Docker Compose overview." [Online]. Available: https://docs.docker.com/compose/. [Accessed: Dec. 16, 2026].',
];

function references() {
  return [
    chapter(null, 'TÀI LIỆU THAM KHẢO'),
    ...REFS.map((r, i) => new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { line: 288, lineRule: "auto", after: 80 },
      indent: { left: 567, hanging: 567 },
      children: [new TextRun({ text: `[${i + 1}]\t${r}`, size: 24 })],
      tabStops: [{ type: 'left', position: 567 }],
    })),
  ];
}

function appendices() {
  return [
    chapter(null, 'PHỤ LỤC'),
    h2('Phụ lục A. Cấu trúc thư mục dự án'),
    ...code(`Adv-SE/
├── requirements.md            Đặc tả yêu cầu gốc (EARS)
├── .kiro/
│   ├── steering/              8 tệp: product, tech, structure, api-conventions,
│   │                          business-rules, frontend-ui, neo4j-question-bank, testing
│   ├── specs/<tính năng>/     requirements.md, design.md, tasks.md (12 tính năng)
│   └── hooks/                 4 tệp *.kiro.hook
├── backend/
│   ├── prisma/                schema.prisma, migrations/
│   ├── src/domain/            Hàm luật nghiệp vụ thuần + *.spec.ts
│   ├── src/<mô-đun>/          auth, users, question-bank, neo4j, exams, attempts,
│   │                          realtime, grading, results, classes, common, prisma
│   ├── scripts/               seed.ts, load-test.ts
│   └── test/                  app.e2e-spec.ts
├── frontend/src/
│   ├── features/              admin, auth, student, teacher
│   ├── components/, lib/, api/
├── neo4j/                     neo4j.dump, seed/ (Cypher), tools/ (sửa dính chữ)
├── deploy/                    AWS-DEPLOY.md, nginx.conf, docker-compose.https.yml
├── docs/report/               Báo cáo này: sơ đồ PlantUML, ảnh màn hình, mã dựng báo cáo
├── docker-compose.yml
└── .github/workflows/ci.yml`),
    h2('Phụ lục B. Một tiêu chí chấp nhận trong đặc tả tính năng'),
    p('Trích `.kiro/specs/exam-taking/design.md`, phần tổng quan về khóa thiết bị:'),
    ...code(`Khóa thiết bị (BR-15): mỗi lần mở trang làm bài, client gọi
POST /attempts/:id/session để nhận sessionToken mới; server ghi
Attempt.activeSession, phát \`locked\` tới các socket cũ. Mọi lần lưu
gửi header X-Attempt-Session; sai token → 409 DEVICE_LOCKED.`),
    h2('Phụ lục C. Tái tạo hình và báo cáo'),
    p('Các sơ đồ trong báo cáo được viết bằng PlantUML, mã nguồn nằm trong `docs/report/diagrams/*.puml` và dùng chung tệp kiểu `_style.iuml`. Ảnh màn hình nằm trong `docs/report/screenshots/`. Tệp Word được dựng bằng thư viện docx cho Node.js từ `docs/report/build-report.js`, sau đó LibreOffice cập nhật mục lục và các danh mục:'),
    ...code(`cd docs/report/diagrams && java -jar plantuml.jar -tpng *.puml
cd .. && node build-report.js /tmp/r1.docx
python3 update-indexes.py /tmp/r1.docx /tmp/r2.docx /tmp/r2.pdf   # mục lục, danh mục
python3 finalize.py /tmp/r2.docx bao-cao-tieu-luan.docx`),
  ];
}

module.exports = { chapter6, chapter7, chapter8, references, appendices };
