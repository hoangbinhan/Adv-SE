---
inclusion: fileMatch
fileMatchPattern: ["backend/src/domain/**", "backend/src/exams/**", "backend/src/attempts/**", "backend/src/grading/**", "backend/src/results/**"]
---

# Luật nghiệp vụ (tóm tắt để tra nhanh)

| Mã | Luật | Hàm thuần |
|---|---|---|
| BR-01 | Câu một đáp án: đúng 4 phương án, đúng 1 đáp án đúng | `validateQuestion` |
| BR-04 | Câu trong đề đã xuất bản: không sửa/xóa, gợi ý nhân bản; câu chỉ ở đề nháp: xóa thì gỡ khỏi đề | `question-bank.service` |
| BR-05 | Tổng điểm = 10; chia đều làm tròn 2 chữ số, câu cuối nhận chênh lệch | `splitPoints`, `canPublish` |
| BR-06 | Đã xuất bản chưa đóng: chỉ sửa tiêu đề, lùi giờ đóng; đã đóng: không mở lại | `allowedEditsFor` |
| BR-07 | Mã 6 ký tự A-Z0-9, không trùng | `generateExamCode` |
| BR-08 | Bốc ngẫu nhiên theo mức độ một lần, không lặp; thiếu thì báo số thiếu | `pickRandomByLevel` |
| BR-09 | Trạng thái một chiều theo giờ; bài tập (QUIZ) mở ngay khi xuất bản | `nextExamStatus`, `statusAfterPublish` |
| BR-10 | Hạn nộp = min(bắt đầu + thời lượng, giờ đóng) | `computeDeadline` |
| BR-11 | Bài kiểm tra (EXAM): bắt buộc giờ mở/đóng, 1 lần làm, mặc định bật chống gian lận | `normalizeExamSettings` |
| BR-12/14 | Có lượt đang làm thì tiếp tục; thứ tự câu/phương án trộn một lần và lưu cố định | `buildAttemptOrder` |
| BR-15 | Mở trên thiết bị thứ hai: khóa lưu ở thiết bị cũ | `attempts.service` |
| BR-16 | Câu trả lời đến sau hạn quá 30 giây: từ chối | `acceptsAnswerAt` |
| BR-17 | Rời màn hình > 3 lần: tự nộp hoặc chỉ ghi nhận theo cài đặt | `onBlur` |
| BR-18/19/26 | Đúng trọn điểm, sai/trống 0; tổng 0–10 làm tròn theo bước | `gradeAttempt`, `roundToStep` |
| BR-21 | Điểm chính thức: cao nhất / lần cuối / trung bình | `officialScore` |
| BR-22/28 | Ẩn điểm đến khi công bố (trừ bài tập xem điểm ngay); đáp án theo cài đặt và thời điểm | `resultVisibility` |
| BR-23 | Chỉ công bố khi đã đóng và mọi lượt đã chấm | `canPublishResults` |
| BR-24 | Không xóa lượt làm/câu trả lời; đề có người làm chỉ lưu trữ khi không mở | `canDeleteExam`, `canArchiveExam` |
| BR-25 | Hết giờ hoặc đề đóng: tự nộp các câu đã lưu | `AutoSubmitScheduler` |
| BR-27 | Tài khoản bị khóa khi đang làm: ngừng lưu, tự nộp | `users.service` |
| (mặc định) | Trang tổng quan giáo viên: "đạt" = điểm chính thức ≥ 5; chỉ tính đề chưa lưu trữ | `buildDashboard` |
| BR-32 | Lớp thuộc một giáo viên, tên lớp không trùng giữa các lớp của cùng giáo viên; chỉ thêm tài khoản STUDENT; tên sai/không phải học sinh/đã có thì báo lại; xóa lớp chỉ xóa danh sách | `validateClassName`, `planAddMembers` |
| BR-33 | "Học sinh của tôi" = học sinh trong lớp của tôi + học sinh đã làm đề của tôi; số liệu chỉ tính trên đề của tôi | `summarizeStudents`, `studentExamRows` |
| BR-34 | Bài tập (QUIZ) bỏ giờ mở, mở ngay khi xuất bản; giờ đóng là hạn chót không bắt buộc; số lần làm mặc định không giới hạn (`null`), giáo viên có thể đặt 1–20; mặc định hiện điểm ngay, tắt chống gian lận | `normalizeExamSettings`, `statusAfterPublish`, `joinCheck` |
| BR-35 | Bài tập không giới hạn số lần: nếu giáo viên cho xem đáp án thì hiện sau mỗi lượt đã chấm | `resultVisibility` |
| BR-36 | File báo cáo điểm và file thống kê điểm (.xlsx, tạo khi tải): bài kiểm tra chỉ xuất khi đã kết thúc (CLOSED/PUBLISHED), trước đó báo `TEST_NOT_ENDED`; bài tập xuất lúc nào cũng được | `canExportReports` |
| (mặc định) | Xếp loại trong file: Giỏi ≥ 8, Khá ≥ 6,5, Trung bình ≥ 5, Yếu ≥ 3,5, Kém < 3,5; đạt = ≥ 5; độ lệch chuẩn của toàn bộ bài nộp | `gradeBand`, `scoreSummary` |
| BR-30 | Tên đăng nhập trùng báo lỗi; tài khoản khóa không đăng nhập được | `auth.service` |

Mọi thay đổi luật phải cập nhật hàm thuần **và** test tương ứng trong `backend/src/domain/*.spec.ts`.
