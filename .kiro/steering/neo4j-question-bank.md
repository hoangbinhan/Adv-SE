---
inclusion: fileMatch
fileMatchPattern: ["backend/src/question-bank/**", "neo4j/**"]
---

# Mô hình đồ thị ngân hàng câu hỏi

Dữ liệu gốc lấy từ `neo4j/neo4j.dump` (Neo4j 5, định dạng block). Tên thuộc tính trộn tiếng Việt và tiếng Anh; repository phải chịu được cả hai.

```
(:Subject {id, ten})-[:HAS_GRADE]->(:Grade {id, ten})-[:HAS_ORIENTATION]->(:Orientation {id, ten})
  -[:HAS_TOPIC]->(:Topic {id, ten, thu_tu})-[:HAS_LESSON]->(:Lesson {id, ten, thu_tu, so_tiet})
  -[:HAS_KNOWLEDGE]->(:Knowledge {id, noi_dung}) ; (:Lesson)-[:HAS_SKILL]->(:Skill {id, noi_dung, dong_tu})
(:Question {id, noi_dung|content, type, subject_id, topic_id, lesson_id, level_id, owner_id, nguon})
  -[:HAS_OPTION]->(:AnswerOption {id, content|noi_dung, is_correct|legacy_is_correct, thu_tu})
(:Question)-[:HAS_LEVEL]->(:CognitiveLevel {id, ten, thu_tu})
(:Question)-[:TESTS]->(:Knowledge) ; (:Question)-[:ASSESSES]->(:Skill)
```

- Đọc nội dung: `coalesce(q.noi_dung, q.content)`; đáp án đúng: `coalesce(o.is_correct, o.legacy_is_correct, false)`.
- Sau khi nạp dữ liệu thật, chạy `neo4j/normalize.cypher` để điền `subject_id/topic_id/lesson_id/level_id/type` từ quan hệ và sửa tên bài lỗi dấu.
- Câu hỏi nhập từ dump có `owner_id = null` → thuộc **ngân hàng chung**: mọi giáo viên xem và dùng được, muốn sửa thì nhân bản thành câu của mình (quyết định D-02).
- Nhãn `Exam, ExamSession, Attempt, Response, Result, User, Role` trong dump là dữ liệu cũ, ứng dụng bỏ qua (Postgres quản lý).
