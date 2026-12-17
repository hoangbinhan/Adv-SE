# Requirements Document – Tạo đề

## Introduction
Hiện thực **Yêu cầu 3 – Tạo đề** của Spec 3: cài đặt đề, chọn câu bằng tay hoặc bốc ngẫu nhiên theo mức độ, đặt điểm và xem trước. Nguồn: #[[file:requirements.md]]

## Glossary
- **Đề (Exam)**: một bài kiểm tra (`EXAM`) hoặc bài tập (`QUIZ`).
- **Câu trong đề (ExamQuestion)**: liên kết đề ↔ câu hỏi Neo4j, có thứ tự và điểm.

## Requirements

### Requirement 1: Cài đặt đề
**User Story:** Là giáo viên, tôi muốn đặt loại đề, thời lượng, số lần làm và cách tính điểm, để đề chạy đúng như tôi định.

#### Acceptance Criteria
1. THE Hệ thống SHALL cho đặt tiêu đề, kiểu (thi/kiểm tra), thời lượng (phút), giờ mở, giờ đóng, số lần làm, cách lấy điểm (cao nhất, lần cuối, trung bình), bước làm tròn (0,1; 0,25; 0,5), trộn câu, trộn đáp án, xem đáp án, xem điểm ngay, chống gian lận và cách xử lý khi vượt ngưỡng (tự nộp hoặc chỉ ghi nhận). (FR-09)
2. WHERE kiểu là bài kiểm tra THE Hệ thống SHALL bắt buộc giờ mở và giờ đóng, đặt cố định 1 lần làm và mặc định bật chống gian lận. (BR-11)
3. IF giờ đóng không sau giờ mở, hoặc thời lượng ≤ 0, hoặc số lần làm < 1 THEN THE Hệ thống SHALL từ chối lưu và chỉ ra trường lỗi.
4. THE Hệ thống SHALL chỉ cho sửa toàn bộ cài đặt khi đề ở trạng thái Nháp (đề đã xuất bản theo spec exam-lifecycle).

### Requirement 2: Chọn câu hỏi
**User Story:** Là giáo viên, tôi muốn chọn câu bằng tay hoặc bốc ngẫu nhiên theo mức độ, để ra đề nhanh mà vẫn cân đối.

#### Acceptance Criteria
1. THE Hệ thống SHALL cho chọn câu bằng tay từ ngân hàng (câu của tôi và ngân hàng chung), sắp xếp thứ tự và bỏ câu. (FR-10)
2. WHEN giáo viên bốc ngẫu nhiên với số câu cho từng mức độ (có thể giới hạn theo chương/bài) THEN THE Hệ thống SHALL chọn một lần, lưu vào đề để mọi học sinh cùng bộ câu, không lặp câu. (FR-11, BR-08)
3. IF ở một mức độ không đủ câu THEN THE Hệ thống SHALL báo số câu thiếu ở từng mức độ và không thay đổi đề. (BR-08)
4. IF một câu đã có trong đề THEN THE Hệ thống SHALL không thêm lần nữa.
5. WHEN giáo viên mở hộp bốc ngẫu nhiên THEN THE Hệ thống SHALL chỉ hiện ô nhập cho mức độ còn câu để bốc (theo chương đã chọn, trừ câu đã có trong đề), ghi số câu còn lại dưới mỗi ô và không cho bốc quá số đó; mức độ không còn câu (ví dụ ngân hàng hiện chưa có câu Vận dụng cao) được ẩn và nêu tên trong một dòng ghi chú. (FR-11)

### Requirement 3: Điểm từng câu
**User Story:** Là giáo viên, tôi muốn điểm các câu luôn cộng đúng 10, để không phải tự tính lại thang điểm.

#### Acceptance Criteria
1. THE Hệ thống SHALL cho đặt điểm từng câu (số dương, tối đa 2 chữ số thập phân). (FR-12)
2. WHEN giáo viên chọn "Chia đều 10 điểm" THEN THE Hệ thống SHALL chia 10 cho số câu, làm tròn 2 chữ số, câu cuối nhận phần chênh lệch để tổng đúng 10. (BR-05)
3. THE Hệ thống SHALL luôn hiển thị tổng điểm hiện tại của đề.

### Requirement 4: Xem trước
**User Story:** Là giáo viên, tôi muốn xem trước đề như học sinh thấy, để phát hiện lỗi trước khi phát hành.

#### Acceptance Criteria
1. THE Hệ thống SHALL cho xem trước đề như học sinh (cùng giao diện làm bài, không lưu, không tính giờ). (FR-13)
