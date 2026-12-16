// Chapters 4–5: system design, implementation with Kiro.
const { p, bullet, chapter, h2, h3, figure, table, code } = require('./lib');
const D = (f) => `${__dirname}/diagrams/${f}.png`;
const S = (f) => `${__dirname}/screenshots/${f}.png`;

function chapter4() {
  return [
    chapter(4, 'THIẾT KẾ HỆ THỐNG'),
    h2('4.1. Kiến trúc tổng thể'),
    p('Hệ thống theo kiến trúc ba tầng gồm ứng dụng một trang (SPA) chạy trên trình duyệt, máy chủ API nguyên khối có phân mô-đun, và hai cơ sở dữ liệu (Hình 4.1). Nginx vừa phục vụ tệp tĩnh của giao diện, vừa chuyển tiếp `/api` và `/socket.io` tới API, nhờ vậy trình duyệt chỉ làm việc với một địa chỉ và không cần cấu hình CORS. Kênh HTTP dùng cho mọi thao tác ghi; kênh Socket.IO chỉ dùng để đẩy thông tin từ máy chủ xuống (giờ máy chủ, khóa thiết bị, đã nộp, đổi hạn nộp), nên mất kết nối socket không làm mất dữ liệu.'),
    ...figure(D('architecture'), 'Hình 4.1. Kiến trúc tổng thể của hệ thống'),
    p('Lựa chọn kiến trúc nguyên khối có phân mô-đun thay vì vi dịch vụ dựa trên quy mô bài toán (một trường, 100 học sinh đồng thời theo NFR-01) và mục tiêu triển khai trên một máy ảo EC2. Các mô-đun có ranh giới rõ theo đặc tả Kiro nên vẫn có thể tách thành dịch vụ riêng khi cần.'),
    h2('4.2. Thiết kế thành phần phía máy chủ'),
    p('Mã phía máy chủ chia thành các mô-đun NestJS tương ứng với đặc tả (Hình 4.2). Mỗi mô-đun gồm controller (nhận yêu cầu, kiểm tra DTO, phân quyền bằng `@Roles` và `RolesGuard`) và service (điều phối truy cập dữ liệu, gọi hàm luật nghiệp vụ). Toàn bộ luật nghiệp vụ được viết thành hàm thuần trong thư mục `src/domain`, không phụ thuộc NestJS hay cơ sở dữ liệu, nên kiểm thử đơn vị nhanh và chính xác.'),
    ...figure(D('backend-modules'), 'Hình 4.2. Sơ đồ thành phần phía máy chủ'),
    ...table('Bảng 4.1. Các mô-đun phía máy chủ', ['Mô-đun', 'Trách nhiệm', 'Đặc tả'], [
      ['auth, users', 'Đăng nhập, đăng ký, JWT 12 giờ, hồ sơ; quản trị tài khoản', 'auth-accounts'],
      ['question-bank, neo4j', 'Truy vấn Cypher, CRUD câu hỏi, nhân bản câu chung, nhập Excel', 'question-bank'],
      ['exams', 'Soạn đề, bốc ngẫu nhiên, chia điểm, xuất bản, đóng, nhân bản, lưu trữ; đồng bộ trạng thái mỗi 5 giây', 'exam-authoring, exam-lifecycle'],
      ['attempts, realtime', 'Vào thi, phiên thiết bị, lưu câu trả lời, sự kiện chống gian lận; cổng Socket.IO `/attempts`', 'exam-taking'],
      ['grading', 'Chấm bài, nộp bài, `AutoSubmitScheduler` tự nộp mỗi 5 giây', 'submission-grading'],
      ['results', 'Công bố kết quả, thống kê, xuất Excel, trang tổng quan giáo viên', 'results-statistics, teacher-dashboard'],
      ['classes', 'Lớp học, thành viên, danh sách và chi tiết học sinh của giáo viên', 'teacher-classes'],
      ['domain', 'Hàm thuần cho mọi luật BR, có kiểm thử đơn vị', 'tất cả'],
    ], [0.2, 0.55, 0.25]),
    h2('4.3. Tầng luật nghiệp vụ thuần'),
    p('Đưa luật nghiệp vụ ra khỏi service là quyết định thiết kế quan trọng nhất của đề tài. Ví dụ, hàm `computeDeadline` hiện thực BR-10 chỉ gồm hai dòng, nhận đầu vào là thời điểm bắt đầu, thời lượng, giờ đóng và trả về hạn nộp; service lượt làm và hàm kiểm tra vào thi đều gọi lại hàm này. Mỗi luật có kiểm thử với tên bắt đầu bằng mã luật (ví dụ `BR-10: close time when it comes first`), nên khi một kiểm thử hỏng, người đọc biết ngay luật nào bị ảnh hưởng. Bảng 6.1 ở Chương 6 liệt kê số kiểm thử theo từng tệp.'),
    ...code(`/** BR-10: deadline = earlier of (start + duration) and close time. */
export function computeDeadline(startedAt: Date, durationMinutes: number,
                                closeAt: Date | null): Date {
  const byDuration = startedAt.getTime() + durationMinutes * 60_000;
  return new Date(closeAt ? Math.min(byDuration, closeAt.getTime()) : byDuration);
}`),
    h2('4.4. Thiết kế cơ sở dữ liệu'),
    h3('4.4.1. Cơ sở dữ liệu quan hệ PostgreSQL'),
    p('Lược đồ quan hệ được định nghĩa bằng Prisma (`backend/prisma/schema.prisma`) và áp dụng qua hai lần di trú (`init` và `teacher_classes`). Hình 4.3 là sơ đồ thực thể – liên kết; Bảng 4.2 mô tả vai trò từng bảng.'),
    ...figure(D('erd'), 'Hình 4.3. Sơ đồ thực thể – liên kết của cơ sở dữ liệu PostgreSQL', { maxH: 740 }),
    ...table('Bảng 4.2. Các bảng trong cơ sở dữ liệu PostgreSQL', ['Bảng', 'Nội dung', 'Ràng buộc đáng chú ý'], [
      ['User', 'Tài khoản: tên đăng nhập, mật khẩu băm, họ tên, vai trò, cờ khóa', '`username` duy nhất'],
      ['Exam', 'Đề thi: cài đặt (kiểu, thời lượng, giờ mở/đóng, số lần làm, cách lấy điểm, bước làm tròn, trộn, chống gian lận), trạng thái, mã vào thi, các mốc xuất bản, đóng, công bố', '`code` duy nhất; chỉ mục theo `ownerId`, `status`'],
      ['ExamQuestion', 'Câu hỏi trong đề: vị trí, điểm và **bản chụp** nội dung, loại, mức độ, chủ đề, phương án (JSON)', 'Duy nhất theo (examId, questionId)'],
      ['Attempt', 'Lượt làm: số thứ tự, trạng thái, bắt đầu, hạn nộp, nộp, chấm, lý do nộp, thứ tự câu và phương án đã trộn, phiên thiết bị, số lần rời màn hình, điểm', 'Duy nhất theo (examId, studentId, attemptNo); chỉ mục (status, deadlineAt) cho tác vụ tự nộp'],
      ['Answer', 'Câu trả lời: phương án chọn, đánh dấu, thời điểm lưu, đúng/sai, điểm', 'Duy nhất theo (attemptId, examQuestionId) để lưu bằng upsert'],
      ['AttemptEvent', 'Nhật ký: bắt đầu, tiếp tục, chiếm thiết bị, rời màn hình, sao chép, lưu bị từ chối, nộp', 'Chỉ thêm, không xóa (BR-24, NFR-07)'],
      ['Classroom, ClassMember', 'Lớp của giáo viên và danh sách học sinh', 'Tên lớp duy nhất theo giáo viên; khóa chính (classId, studentId)'],
    ], [0.18, 0.5, 0.32]),
    p('Các trạng thái và giá trị liệt kê được khai báo bằng enum: `ExamStatus` (DRAFT, SCHEDULED, OPEN, CLOSED, PUBLISHED), `AttemptStatus` (IN_PROGRESS, SUBMITTED, GRADED), `SubmitReason` (MANUAL, TIMEOUT, EXAM_CLOSED, ANTI_CHEAT, ACCOUNT_LOCKED) và `AttemptEventType`. Lưu lý do nộp giúp giáo viên phân biệt bài tự nộp vì hết giờ với bài bị nộp vì rời màn hình.'),
    h3('4.4.2. Mô hình đồ thị Neo4j'),
    p('Hình 4.4 là mô hình đồ thị của ngân hàng câu hỏi. Cây chương trình học đi từ Môn học qua Khối, Định hướng, Chương, Bài tới Kiến thức và Kỹ năng; mỗi câu hỏi gắn với mức độ nhận thức và có các nút phương án. Dữ liệu gốc dùng tên thuộc tính trộn tiếng Việt và tiếng Anh (`noi_dung` và `content`, `is_correct` và `legacy_is_correct`), nên tầng truy cập dùng `coalesce` để đọc được cả hai. Sau khi chuyển đổi, ngân hàng có 517 câu hỏi: 425 câu nhận biết, 75 câu thông hiểu, 17 câu vận dụng và chưa có câu vận dụng cao. Câu hỏi nhập từ tệp dump có `owner_id` rỗng, được coi là ngân hàng chung: mọi giáo viên dùng được, muốn sửa thì nhân bản thành câu của mình (quyết định D-02).'),
    ...figure(D('neo4j-model'), 'Hình 4.4. Mô hình đồ thị ngân hàng câu hỏi trong Neo4j', { maxH: 700 }),
    h3('4.4.3. Nhất quán giữa hai cơ sở dữ liệu'),
    p('Vì không có giao dịch trải trên PostgreSQL và Neo4j, thiết kế tránh hẳn nhu cầu đó. Khi soạn đề, `ExamQuestion` chỉ lưu `questionId` và điểm. Khi xuất bản, hệ thống đọc các câu hỏi từ Neo4j rồi, trong một giao dịch PostgreSQL duy nhất, ghi bản chụp nội dung, loại, mức độ, chủ đề, phương án vào từng `ExamQuestion` và cập nhật đề với điều kiện trạng thái vẫn là DRAFT. Từ đó mọi thao tác làm bài, chấm và thống kê chỉ đọc PostgreSQL. Cách này đáp ứng BR-04 (câu trong đề đã xuất bản không thay đổi), giúp đường làm bài không phụ thuộc Neo4j và đủ nhanh cho NFR-01.'),
    h2('4.5. Thiết kế hành vi'),
    h3('4.5.1. Biểu đồ trạng thái'),
    p('Đề thi đi theo vòng đời một chiều (BR-09), do tác vụ đồng bộ trạng thái chuyển theo giờ hoặc do giáo viên đóng sớm (Hình 4.5). Lượt làm cũng chuyển một chiều từ Đang làm sang Đã nộp rồi Đã chấm (Hình 4.6). Cờ `archived` tách khỏi trạng thái để lưu trữ đề mà không phá vòng đời.'),
    ...figure(D('state-exam'), 'Hình 4.5. Biểu đồ trạng thái của đề thi', { maxW: 400 }),
    ...figure(D('state-attempt'), 'Hình 4.6. Biểu đồ trạng thái của lượt làm'),
    h3('4.5.2. Biểu đồ hoạt động làm bài'),
    p('Hình 4.7 mô tả toàn bộ hoạt động của học sinh từ khi nhập mã tới khi xem kết quả, gồm các nhánh kiểm tra mã, tiếp tục lượt cũ, mất mạng và chống gian lận.'),
    ...figure(D('activity-take'), 'Hình 4.7. Biểu đồ hoạt động làm bài của học sinh', { maxH: 760 }),
    h3('4.5.3. Biểu đồ tuần tự'),
    p('Các biểu đồ tuần tự dưới đây được vẽ theo mã nguồn thực tế, gồm tên controller, service, phương thức và mã lỗi.'),
    p('**Đăng nhập** (Hình 4.8): `AuthService` kiểm tra tài khoản tồn tại, chưa bị khóa (BR-30) và mật khẩu khớp bản băm, rồi ký JWT có hiệu lực 12 giờ chứa mã người dùng và vai trò.', { keepNext: true }),
    ...figure(D('seq-login'), 'Hình 4.8. Biểu đồ tuần tự đăng nhập'),
    p('**Bốc câu ngẫu nhiên** (Hình 4.9): giao diện lấy số câu còn dùng được theo mức độ (`availableByLevel`) để chỉ hiển thị mức có câu; khi giáo viên xác nhận, `pickRandomByLevel` chọn một lần, không lặp, và báo số câu thiếu nếu không đủ (BR-08).', { keepNext: true }),
    ...figure(D('seq-random'), 'Hình 4.9. Biểu đồ tuần tự bốc câu ngẫu nhiên theo mức độ'),
    p('**Xuất bản đề** (Hình 4.10): sau `canPublish` và `normalizeExamSettings`, hệ thống đọc câu hỏi từ Neo4j, kiểm tra không có câu bị mất, rồi thử tối đa 10 lần sinh mã; mỗi lần là một giao dịch ghi bản chụp và cập nhật đề. Lỗi trùng khóa duy nhất (P2002) dẫn tới thử lại; không tìm thấy bản ghi nháp (P2025) trả lỗi `EXAM_NOT_DRAFT`.', { keepNext: true }),
    ...figure(D('seq-publish'), 'Hình 4.10. Biểu đồ tuần tự xuất bản đề'),
    p('**Bắt đầu làm bài** (Hình 4.11): `joinCheck` kiểm tra trạng thái, số lượt và lượt đang làm; `buildAttemptOrder` trộn câu và phương án một lần; `computeDeadline` tính hạn nộp. Mỗi lần mở trang, giao diện xin một phiên thiết bị mới, máy chủ ghi `activeSession` và phát sự kiện `locked` tới các kết nối cũ (BR-15). Socket gửi `time` mỗi 15 giây để giao diện hiệu chỉnh đồng hồ.', { keepNext: true }),
    ...figure(D('seq-start'), 'Hình 4.11. Biểu đồ tuần tự bắt đầu làm bài'),
    p('**Tự lưu câu trả lời** (Hình 4.12): mỗi lần chọn, giao diện ghi vào hàng đợi trong `localStorage` rồi gửi `PUT /attempts/:id/answers/:eqId` kèm tiêu đề `X-Attempt-Session`. Máy chủ kiểm tra quyền sở hữu, phiên, trạng thái, tài khoản, hạn nộp cộng 30 giây ân hạn (BR-16) và tính hợp lệ của phương án, rồi upsert câu trả lời. Câu đến muộn bị ghi sự kiện `SAVE_REJECTED` và trả mã 409.', { keepNext: true }),
    ...figure(D('seq-autosave'), 'Hình 4.12. Biểu đồ tuần tự tự lưu câu trả lời'),
    p('**Nộp bài và chấm** (Hình 4.13): `gradeAttempt` chấm mọi câu theo bản chụp trong `ExamQuestion`, `roundToStep` làm tròn tổng điểm theo bước đã chọn; lượt làm chuyển sang GRADED và máy chủ phát `submitted` tới giao diện.', { keepNext: true }),
    ...figure(D('seq-submit'), 'Hình 4.13. Biểu đồ tuần tự nộp bài và chấm điểm'),
    p('**Tự nộp bài** (Hình 4.14): `ExamsService.syncAll` chạy mỗi 5 giây để chuyển trạng thái đề theo giờ. `AutoSubmitScheduler` cũng chạy mỗi 5 giây và một lần khi ứng dụng khởi động: nộp các lượt quá hạn hơn 30 giây (lý do TIMEOUT) và các lượt của đề đã đóng (EXAM_CLOSED), mỗi lần tối đa 500 lượt. Vì chạy phía máy chủ, bài vẫn được nộp khi trình duyệt đã đóng (FR-25), và chạy lại khi khởi động nên không bỏ sót sau sự cố (NFR-02).', { keepNext: true }),
    ...figure(D('seq-autosubmit'), 'Hình 4.14. Biểu đồ tuần tự tự nộp bài khi hết giờ hoặc đề đóng'),
    p('**Công bố và xem kết quả** (Hình 4.15) và **trang tổng quan giáo viên** (Hình 4.16): `canPublishResults` chặn công bố khi đề chưa đóng hoặc còn lượt chưa chấm (BR-23); `resultVisibility` quyết định học sinh được thấy điểm và đáp án hay chưa (BR-22, BR-28); `buildDashboard` tổng hợp số liệu chỉ trên đề chưa lưu trữ của giáo viên.', { keepNext: true }),
    ...figure(D('seq-results'), 'Hình 4.15. Biểu đồ tuần tự công bố và xem kết quả'),
    ...figure(D('seq-dashboard'), 'Hình 4.16. Biểu đồ tuần tự trang tổng quan của giáo viên'),
    h2('4.6. Thiết kế API'),
    p('API theo phong cách REST, tiền tố `/api`, dữ liệu JSON, lỗi nghiệp vụ trả về dạng `{ statusCode, code, message }` với `code` là hằng viết hoa và `message` tiếng Việt (ví dụ `ANSWER_TOO_LATE`, `DEVICE_LOCKED`, `EXAM_NOT_DRAFT`) theo quy ước trong `.kiro/steering/api-conventions.md`. Bảng 4.3 liệt kê các điểm cuối chính.'),
    ...table('Bảng 4.3. Các điểm cuối API chính', ['Nhóm', 'Phương thức và đường dẫn', 'Vai trò'], [
      ['Xác thực', 'POST /auth/login, POST /auth/register, GET /auth/me, PATCH /me', 'Mọi người'],
      ['Quản trị', 'GET, POST /admin/users; PATCH /admin/users/:id', 'ADMIN'],
      ['Ngân hàng câu hỏi', 'GET /curriculum; GET, POST /questions; GET, PUT, DELETE /questions/:id; POST /questions/:id/clone; GET /questions/import/template; POST /questions/import', 'TEACHER'],
      ['Đề thi', 'GET, POST /exams; GET, PATCH, DELETE /exams/:id; PUT /exams/:id/questions; GET /exams/:id/random-pool; POST /exams/:id/random; POST /exams/:id/split-points; GET /exams/:id/preview; POST /exams/:id/publish; GET /exams/:id/close-preview; POST /exams/:id/close; POST /exams/:id/duplicate; POST /exams/:id/archive', 'TEACHER'],
      ['Làm bài', 'GET /time; GET /join/:code; POST /join/:code/start; GET /attempts/:id; POST /attempts/:id/session; PUT /attempts/:id/answers/:eqId; POST /attempts/:id/events; POST /attempts/:id/submit', 'STUDENT'],
      ['Kết quả', 'GET /me/attempts; GET /attempts/:id/result (STUDENT); POST /exams/:id/publish-results; GET /exams/:id/stats; GET /exams/:id/attempts; GET /exams/:id/attempts/:attemptId; GET /exams/:id/export (TEACHER)', 'STUDENT, TEACHER'],
      ['Giáo viên', 'GET /teacher/dashboard; GET, POST /teacher/classes; PATCH, DELETE /teacher/classes/:id; POST /teacher/classes/:id/members; DELETE /teacher/classes/:id/members/:studentId; GET /teacher/students; GET /teacher/students/:id', 'TEACHER'],
      ['Thời gian thực', 'Socket.IO namespace /attempts; xác thực khi bắt tay bằng {token, attemptId, session}; sự kiện time, locked, submitted, deadline-changed', 'STUDENT'],
    ], [0.17, 0.66, 0.17]),
    h2('4.7. Thiết kế bảo mật'),
    bullet('Mật khẩu băm bằng bcryptjs với hệ số 10; JWT ký bằng khóa bí mật cấu hình qua biến môi trường.'),
    bullet('Mọi điểm cuối gắn `@Roles` và đi qua `RolesGuard`; tầng dịch vụ kiểm tra thêm quyền sở hữu: giáo viên chỉ thao tác đề của mình, học sinh chỉ thao tác lượt làm của mình (NFR-04).'),
    bullet('Dữ liệu gửi xuống khi đang làm bài không chứa cờ đáp án đúng; đáp án chỉ xuất hiện ở trang kết quả khi `resultVisibility` cho phép.'),
    bullet('Phiên thiết bị theo lượt làm ngăn hai thiết bị cùng ghi một bài (BR-15); ADMIN không có điểm cuối nào sửa điểm hay câu hỏi.'),
  ];
}

function chapter5() {
  return [
    chapter(5, 'HIỆN THỰC VỚI KIRO'),
    h2('5.1. Quy trình thực hiện'),
    p('Dự án bắt đầu từ một kho mã chỉ có tệp `requirements.md` và tệp `neo4j/neo4j.dump`. Toàn bộ công việc sau đó đi theo đúng thứ tự của SDD, thể hiện qua lịch sử Git ở Bảng 5.1: đặc tả và steering được commit trước, rồi tới dữ liệu, khung dự án, tầng luật nghiệp vụ, API, giao diện, hạ tầng; các yêu cầu bổ sung về sau (trang tổng quan, lớp học, tạo tài khoản học sinh) đều được thêm vào đặc tả trước khi viết mã.'),
    ...table('Bảng 5.1. Các mốc chính trong lịch sử Git của dự án', ['Commit', 'Nội dung'], [
      ['b828ef0', 'Tệp yêu cầu gốc và tệp dump Neo4j'],
      ['6eb8084', 'docs(kiro): steering, hooks và đặc tả theo tính năng'],
      ['a6a9f61', 'Chuyển tệp dump Neo4j thành tệp seed Cypher và kịch bản chuẩn hóa'],
      ['7d95f37', 'Khung NestJS, lược đồ Prisma và các hàm luật nghiệp vụ thuần'],
      ['1e21842', 'API xác thực, ngân hàng câu hỏi, đề thi, làm bài, chấm điểm, kết quả'],
      ['35b6819', 'Giao diện React tiếng Việt cho ba vai trò'],
      ['22695dc', 'Docker Compose, quy trình CI, hướng dẫn AWS, README'],
      ['eba3826, 5c6a676', 'Sửa lỗi chạy trên Windows (CRLF) và sửa 603 chỗ dính chữ trong dữ liệu câu hỏi'],
      ['23339c0, 8f981b0', 'Chỉ hiện mức độ còn câu khi bốc ngẫu nhiên; làm mới giao diện'],
      ['c7dd6a5, 1b297eb, 0ef352d, 84f7dfc', 'ADMIN tạo tài khoản học sinh; trang tổng quan; lớp học; rà soát giao diện 360–1366 px'],
    ], [0.3, 0.7]),
    h2('5.2. Steering'),
    p('Tám tệp steering ghi lại hiểu biết chung của dự án (Bảng 5.2). Ba tệp nạp trong mọi tương tác mô tả sản phẩm, công nghệ và cấu trúc thư mục; năm tệp còn lại chỉ nạp khi làm việc với nhóm tệp liên quan.'),
    ...table('Bảng 5.2. Các tệp steering của dự án', ['Tệp', 'Cách nạp', 'Nội dung'], [
      ['product.md', 'always', 'Mục tiêu sản phẩm, vai trò, thuật ngữ, quyết định D-01 (4 mức độ) và D-02 (ngân hàng chung)'],
      ['tech.md', 'always', 'Ngăn xếp công nghệ, lệnh chạy, biến môi trường'],
      ['structure.md', 'always', 'Cấu trúc thư mục, nơi đặt mã mới'],
      ['api-conventions.md', 'fileMatch: controller, DTO', 'Đường dẫn, mã lỗi, phân quyền, định dạng thời gian'],
      ['business-rules.md', 'fileMatch: domain, exams, attempts, grading, results', 'Bảng luật BR và hàm hiện thực, các giá trị mặc định'],
      ['frontend-ui.md', 'fileMatch: frontend', 'Quy ước giao diện, chữ tiếng Việt, đáp ứng màn hình'],
      ['neo4j-question-bank.md', 'fileMatch: question-bank, neo4j', 'Mô hình đồ thị, cách đọc thuộc tính trộn hai ngôn ngữ'],
      ['testing.md', 'fileMatch: *.spec.ts, test', 'Mỗi luật có test dương và âm, tên test bắt đầu bằng mã luật'],
    ], [0.26, 0.26, 0.48]),
    p('Ví dụ phần đầu tệp `business-rules.md` cho thấy cơ chế nạp theo mẫu tệp:'),
    ...code(`---
inclusion: fileMatch
fileMatchPattern: ["backend/src/domain/**", "backend/src/exams/**",
  "backend/src/attempts/**", "backend/src/grading/**", "backend/src/results/**"]
---
# Luật nghiệp vụ (tóm tắt để tra nhanh)
| Mã    | Luật                                          | Hàm thuần          |
| BR-10 | Hạn nộp = min(bắt đầu + thời lượng, giờ đóng) | \`computeDeadline\` |`),
    h2('5.3. Specs'),
    p('Tài liệu gốc được tách thành 8 đặc tả ban đầu, sau đó thêm 3 đặc tả cho các yêu cầu bổ sung. Bảng 5.3 thống kê số công việc trong từng tệp `tasks.md`; tất cả 109 công việc đều đã đánh dấu hoàn thành.'),
    ...table('Bảng 5.3. Các đặc tả tính năng trong .kiro/specs', ['Đặc tả', 'Phạm vi', 'Công việc'], [
      ['auth-accounts', 'Yêu cầu 1: tài khoản, phân quyền', '12/12'],
      ['question-bank', 'Yêu cầu 2: ngân hàng câu hỏi, nhập Excel', '16/16'],
      ['exam-authoring', 'Yêu cầu 3: tạo đề, bốc ngẫu nhiên, chia điểm', '13/13'],
      ['exam-lifecycle', 'Yêu cầu 4: xuất bản, đóng, nhân bản, lưu trữ', '12/12'],
      ['exam-taking', 'Yêu cầu 5, 6: vào thi, làm bài, thời gian thực', '16/16'],
      ['submission-grading', 'Yêu cầu 7, 8: nộp, tự nộp, chấm', '6/6'],
      ['results-statistics', 'Yêu cầu 9: công bố, kết quả, thống kê', '6/6'],
      ['platform-deployment', 'NFR, Docker, CI, AWS', '8/8'],
      ['teacher-dashboard', 'Yêu cầu 10 (FR-34): trang tổng quan', '5/5'],
      ['teacher-classes', 'Yêu cầu 10 (FR-35, FR-36): lớp và học sinh', '6/6'],
      ['ui-refresh', 'Làm mới giao diện, rà soát hiển thị', '9/9'],
    ], [0.27, 0.55, 0.18], { center: [2] }),
    p('Một đoạn trích từ `.kiro/specs/exam-taking/tasks.md` cho thấy cách mỗi công việc truy vết về tiêu chí chấp nhận của đặc tả:'),
    ...code(`- [x] 2. Hàm thuần và unit test
- [x] 2.1 \`computeDeadline\` (BR-10), \`acceptsAnswerAt\` (BR-16)
  - _Requirements: 3.1, 3.2_
- [x] 2.2 \`buildAttemptOrder\` (BR-14), \`joinCheck\` (BR-09, BR-11, BR-12)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
- [x] 4.2 Lưu câu trả lời và đánh dấu, kiểm tra token, hạn nộp, trạng thái, tài khoản
  - _Requirements: 4.1, 2.2_`),
    h2('5.4. Truy vết từ yêu cầu tới kiểm thử'),
    p('Giá trị lớn nhất của SDD là truy vết được hai chiều. Bảng 5.4 lấy luật hạn nộp làm ví dụ, đi qua đủ năm lớp tài liệu và mã.'),
    ...table('Bảng 5.4. Truy vết luật BR-10 qua các lớp', ['Lớp', 'Vị trí', 'Nội dung'], [
      ['Yêu cầu gốc', 'requirements.md, Yêu cầu 6 mục 3, 4', 'THE Hệ thống SHALL đặt hạn nộp = giá trị sớm hơn giữa (bắt đầu + thời lượng) và giờ đóng. WHEN giáo viên lùi giờ đóng, … tính lại hạn nộp, không vượt bắt đầu + thời lượng.'],
      ['Steering', 'business-rules.md', 'BR-10 ↔ `computeDeadline`'],
      ['Thiết kế', 'specs/exam-taking/design.md', 'Mọi mốc thời gian theo giờ máy chủ; API trả `serverNow`, `deadlineAt`; sự kiện `deadline-changed`'],
      ['Công việc', 'specs/exam-taking/tasks.md, việc 2.1', '`computeDeadline` (BR-10) – _Requirements: 3.1, 3.2_'],
      ['Mã nguồn', 'backend/src/domain/attempt.ts', 'Hàm `computeDeadline`, được gọi khi tạo lượt làm, khi kiểm tra vào thi và khi giáo viên lùi giờ đóng'],
      ['Kiểm thử', 'backend/src/domain/attempt.spec.ts', 'Ba ca: hạn theo thời lượng; hạn theo giờ đóng khi vào muộn; lùi giờ đóng không vượt bắt đầu + thời lượng'],
    ], [0.15, 0.32, 0.53]),
    h2('5.5. Hooks'),
    p('Bốn hook tự động hóa các bước kiểm tra dễ bị quên (Bảng 5.5). Mỗi hook theo dõi sự kiện sửa tệp (`fileEdited`) theo mẫu đường dẫn và gửi một lời nhắc cho tác tử (`askAgent`).'),
    ...table('Bảng 5.5. Các hook của dự án', ['Hook', 'Khi nào chạy', 'Việc tác tử làm'], [
      ['Nhắc tạo migration', 'Sửa `schema.prisma`', 'Nhắc tạo tệp di trú Prisma tương ứng'],
      ['Đồng bộ tasks.md', 'Sửa service, controller hoặc trang giao diện', 'Cập nhật hộp kiểm trong `tasks.md` của đặc tả liên quan'],
      ['Chạy test luật nghiệp vụ', 'Sửa `backend/src/domain/**`', 'Chạy kiểm thử đơn vị, báo luật BR nào hỏng, cập nhật tiêu chí chấp nhận nếu hành vi đổi'],
      ['Kiểm tra chữ tiếng Việt trên giao diện', 'Sửa tệp `.tsx` của giao diện', 'Kiểm tra chữ hiển thị là tiếng Việt, rõ nghĩa (NFR-06)'],
    ], [0.3, 0.3, 0.4]),
    ...code(`{
  "enabled": true,
  "name": "Chạy test luật nghiệp vụ",
  "when": { "type": "fileEdited", "patterns": ["backend/src/domain/**/*.ts"] },
  "then": { "type": "askAgent",
            "prompt": "A domain rule file was edited. Run \`cd backend && npx jest src/domain\`
                       and report which BR-xx tests fail. ..." }
}`),
    h2('5.6. Một số vấn đề kỹ thuật và cách giải quyết'),
    h3('5.6.1. Chuyển dữ liệu từ bản sao lưu Neo4j'),
    p('Tệp `neo4j.dump` dùng định dạng lưu trữ khối của Neo4j 5, chỉ bản Enterprise đọc được, trong khi hệ thống triển khai dùng bản Community. Đề tài chạy tạm bản Enterprise (giấy phép đánh giá, chỉ trên máy làm việc tạm) để nạp bản sao lưu, xuất toàn bộ thành tệp Cypher trong `neo4j/seed`, rồi chạy kịch bản chuẩn hóa để điền mã chủ đề, bài, mức độ, loại câu cho từng câu hỏi và sửa tên bài lỗi dấu. Nhờ vậy bản Community nạp được dữ liệu thật.'),
    h3('5.6.2. Sửa lỗi dính chữ trong dữ liệu câu hỏi'),
    p('Dữ liệu gốc có nhiều chỗ mất dấu cách giữa hai âm tiết (ví dụ "mởnào", "ngữPython"). Đề tài viết công cụ tách theo từ điển âm tiết tiếng Việt, sửa 603 chỗ (164 câu hỏi và 439 phương án) và đưa các chỗ không chắc chắn vào danh sách để người kiểm tra. CI có bước kiểm tra dính chữ để lỗi này không quay lại.'),
    h3('5.6.3. Đồng hồ theo giờ máy chủ'),
    p('Đồng hồ trên máy học sinh có thể sai lệch nhiều phút. Mỗi phản hồi làm bài kèm `serverNow`; giao diện tính độ lệch so với đồng hồ cục bộ, chọn mẫu có thời gian khứ hồi nhỏ nhất, và nhận lại giờ máy chủ qua Socket.IO mỗi 15 giây. Đếm ngược luôn dựa trên giờ máy chủ cộng độ lệch nên sai lệch nằm trong giới hạn 2 giây của NFR-03.'),
    h3('5.6.4. Không mất câu trả lời'),
    p('Lớp `AnswerQueue` ở giao diện ghi mọi thay đổi vào `localStorage` trước, rồi gửi lên máy chủ và chỉ xóa khỏi hàng đợi khi máy chủ xác nhận. Khi mất mạng, giao diện hiển thị "Mất kết nối" và gửi lại khi có mạng; khi tải lại trang, hàng đợi được đọc lại. Các lỗi `DEVICE_LOCKED`, `ATTEMPT_CLOSED`, `ANSWER_TOO_LATE` dừng hàng đợi và báo cho học sinh.'),
    h2('5.7. Giao diện hệ thống'),
    p('Các hình dưới đây chụp từ hệ thống chạy thật trên máy cục bộ với dữ liệu minh họa: 1 giáo viên, 13 học sinh, 2 lớp, 4 đề ở các trạng thái khác nhau. Tên học sinh trong ảnh là tên giả lập để minh họa.'),
    ...figure(S('01-login'), 'Hình 5.1. Màn hình đăng nhập', { border: true }),
    ...figure(S('02-teacher-dashboard'), 'Hình 5.2. Trang tổng quan của giáo viên', { border: true, maxH: 700 }),
    ...figure(S('03-question-bank'), 'Hình 5.3. Ngân hàng câu hỏi với bộ lọc theo chương, bài, mức độ', { border: true }),
    ...figure(S('04-exam-list'), 'Hình 5.4. Danh sách đề thi của giáo viên', { border: true }),
    ...figure(S('05-exam-editor'), 'Hình 5.5. Màn hình soạn đề: cài đặt, chọn câu, bốc ngẫu nhiên, chia điểm', { border: true, maxH: 700 }),
    ...figure(S('06-exam-results'), 'Hình 5.6. Kết quả và thống kê của một bài thi đã công bố', { border: true, maxH: 720 }),
    ...figure(S('07-students'), 'Hình 5.7. Quản lý học sinh theo lớp', { border: true, maxH: 700 }),
    ...figure(S('08-admin-users'), 'Hình 5.8. Quản lý tài khoản của quản trị viên', { border: true, maxH: 700 }),
    ...figure(S('09-join'), 'Hình 5.9. Học sinh nhập mã và xem thông tin đề trước khi bắt đầu', { border: true }),
    ...figure(S('10-take-exam'), 'Hình 5.10. Màn hình làm bài trên máy tính', { border: true }),
    ...figure(S('11-take-exam-mobile'), 'Hình 5.11. Màn hình làm bài trên điện thoại (rộng 390 px)', { border: true, maxW: 270 }),
    ...figure(S('12-my-results'), 'Hình 5.12. Danh sách kết quả của học sinh', { border: true }),
    ...figure(S('13-attempt-result'), 'Hình 5.13. Kết quả một lượt làm của học sinh', { border: true }),
  ];
}

module.exports = { chapter4, chapter5 };
