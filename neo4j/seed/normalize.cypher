// Normalize the exported question bank so the app can query it uniformly.
// Idempotent: safe to run many times.

// 1. Types: string flags/numbers from the dump -> boolean/integer
MATCH (o:AnswerOption) WHERE o.is_correct IS :: STRING
SET o.is_correct = toLower(o.is_correct) = 'true';

MATCH (o:AnswerOption) WHERE o.thu_tu IS NULL AND o.code IS NOT NULL
SET o.thu_tu = CASE o.code WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'C' THEN 3 WHEN 'D' THEN 4 ELSE 9 END;

MATCH (n) WHERE (n:Topic OR n:Lesson) AND n.stt IS :: STRING
SET n.stt = toInteger(n.stt);

MATCH (n:Lesson) WHERE n.so_tiet IS :: STRING
SET n.so_tiet = toInteger(n.so_tiet);

MATCH (c:CognitiveLevel) WHERE c.thu_tu IS :: STRING
SET c.thu_tu = toInteger(c.thu_tu);

// 2. Denormalize the curriculum path onto each imported question (fast filtering)
MATCH (q:Question)-[:TESTS]->(k:Knowledge)<-[:HAS_KNOWLEDGE]-(l:Lesson)<-[:HAS_LESSON]-(t:Topic)<-[:HAS_TOPIC]-(g:Grade)<-[:HAS_GRADE]-(s:Subject)
WHERE q.lesson_id IS NULL
SET q.lesson_id = l.id, q.topic_id = t.id, q.grade_id = g.id, q.subject_id = s.id;

MATCH (q:Question) WHERE q.type IS NULL
SET q.type = 'SINGLE_CHOICE', q.source = coalesce(q.source, 'dump'),
    q.created_at = coalesce(q.created_at, datetime()), q.updated_at = coalesce(q.updated_at, datetime());

MATCH (q:Question)-[:HAS_LEVEL]->(c:CognitiveLevel) WHERE q.level_id IS NULL
SET q.level_id = c.id;

// 3. Fix lesson titles whose Vietnamese diacritics were lost in the dump
UNWIND [
  {id: 'LES_AI01', ten: 'Bài 1: Khái niệm và Lịch sử phát triển Trí tuệ nhân tạo'},
  {id: 'LES_AI02', ten: 'Bài 2: Các đặc trưng và khả năng cốt lõi của AI'},
  {id: 'LES_AI03', ten: 'Bài 3: Phân loại AI và ứng dụng trong thực tiễn'},
  {id: 'LES_NET01', ten: 'Bài 1: Các thiết bị mạng thông dụng và chức năng'},
  {id: 'LES_NET02', ten: 'Bài 2: Giao thức mạng và kiến trúc TCP/IP'},
  {id: 'LES_NET03', ten: 'Bài 3: Chia sẻ tài nguyên trong mạng cục bộ'},
  {id: 'LES_ETH01', ten: 'Bài 1: Giao tiếp và ứng xử văn hóa trong không gian mạng'},
  {id: 'LES_ETH02', ten: 'Bài 2: Tôn trọng quyền riêng tư và tuân thủ pháp luật trên môi trường số'},
  {id: 'LES_WEB01', ten: 'Bài 1: Cấu trúc tài liệu HTML và Định dạng văn bản'},
  {id: 'LES_WEB02', ten: 'Bài 2: Chèn đa phương tiện và Siêu liên kết trong HTML'},
  {id: 'LES_WEB03', ten: 'Bài 3: Danh sách, Bảng và Biểu mẫu thu thập dữ liệu'},
  {id: 'LES_WEB04', ten: 'Bài 4: Định kiểu và Bố cục trang web với CSS'},
  {id: 'LES_CAR01', ten: 'Bài 1: Nhóm nghề Dịch vụ và Quản trị trong ngành CNTT'},
  {id: 'LES_CAR02', ten: 'Bài 2: Các ngành đào tạo và định hướng nghề nghiệp CNTT'},
  {id: 'LES_ML01', ten: 'Bài 1: Khái niệm và Quy trình xây dựng mô hình Học máy'},
  {id: 'LES_ML02', ten: 'Bài 2: Phân loại Học máy (Có giám sát, Không giám sát, Tăng cường)'},
  {id: 'LES_ML03', ten: 'Bài 3: Khoa học dữ liệu và Dữ liệu lớn (Big Data)'},
  {id: 'LES_ML04', ten: 'Bài 4: Kỹ thuật Mô phỏng trong giải quyết vấn đề thực tế'}
] AS fix
MATCH (l:Lesson {id: fix.id}) WHERE l.ten CONTAINS '?'
SET l.ten = fix.ten;

// 4. Indexes used by the app's filters
CREATE INDEX question_topic IF NOT EXISTS FOR (q:Question) ON (q.topic_id);

CREATE INDEX question_level IF NOT EXISTS FOR (q:Question) ON (q.level_id);

CREATE INDEX question_owner IF NOT EXISTS FOR (q:Question) ON (q.owner_id);
