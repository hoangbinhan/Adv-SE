# Requirements Document – Nộp bài và chấm điểm

## Introduction
Hiện thực **Yêu cầu 7 (Nộp bài)** của Spec 4 và **Yêu cầu 8 (Chấm điểm)** của Spec 5. Mọi lượt làm phải kết thúc bằng một lần nộp, kể cả khi trình duyệt đã đóng. Nguồn: #[[file:requirements.md]]

## Requirements

### Requirement 1: Học sinh nộp bài
**User Story:** Là học sinh, tôi muốn nộp bài khi làm xong và biết còn bao nhiêu câu chưa làm, để không nộp nhầm.

#### Acceptance Criteria
1. WHEN học sinh bấm "Nộp bài" THEN THE Hệ thống SHALL hỏi xác nhận kèm số câu chưa làm và vẫn cho nộp. (FR-24, BR-26)
2. WHEN học sinh xác nhận nộp THEN THE Hệ thống SHALL gửi nốt hàng đợi câu trả lời trước khi nộp.

### Requirement 2: Tự nộp
**User Story:** Là giáo viên, tôi muốn bài tự nộp khi hết giờ hoặc khi đề đóng, để mọi lượt làm đều có kết quả kể cả khi học sinh đóng trình duyệt.
#### Acceptance Criteria
1. WHEN hết giờ của lượt làm THEN THE Hệ thống SHALL tự nộp các câu đã lưu, kể cả khi trình duyệt đã đóng. (FR-25, BR-25)
2. WHEN bài thi đóng (theo giờ hoặc đóng sớm) THEN THE Hệ thống SHALL tự nộp mọi lượt đang làm. (BR-25)
3. IF câu trả lời đến sau hạn quá 30 giây THEN THE Hệ thống SHALL từ chối câu đó. (BR-16)
4. IF tài khoản bị khóa khi đang làm THEN THE Hệ thống SHALL ngừng lưu và tự nộp. (BR-27)
5. THE Hệ thống SHALL chuyển lượt làm một chiều: Đang làm → Đã nộp → Đã chấm; nộp lặp lại không làm thay đổi kết quả.
6. WHEN máy chủ khởi động lại THEN THE Hệ thống SHALL vẫn tự nộp các lượt quá hạn trong lần quét đầu tiên. (NFR-02)

### Requirement 3: Chấm điểm
**User Story:** Là giáo viên, tôi muốn bài được chấm tự động ngay khi nộp, để không phải chấm tay.

#### Acceptance Criteria
1. WHEN bài được nộp THEN THE Hệ thống SHALL chấm mọi câu trong đề: đúng được trọn điểm câu, sai hoặc trống được 0. (FR-27, BR-18, BR-26)
2. THE Hệ thống SHALL tính tổng điểm trong khoảng 0–10, làm tròn theo bước đã chọn của đề (0,1; 0,25; 0,5). (BR-19)
3. THE Hệ thống SHALL lưu điểm từng câu và điểm thô (chưa làm tròn) để thống kê tỉ lệ đúng.
