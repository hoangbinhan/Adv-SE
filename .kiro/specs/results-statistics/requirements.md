# Requirements Document – Công bố, kết quả và thống kê

## Introduction
Hiện thực **Yêu cầu 9** của Spec 5: công bố điểm, quy tắc hiển thị điểm và đáp án, điểm chính thức, thống kê và file báo cáo điểm, file thống kê điểm. Nguồn: #[[file:requirements.md]]

## Requirements

### Requirement 1: Công bố kết quả
**User Story:** Là giáo viên, tôi muốn công bố kết quả khi bài đã đóng và chấm xong, để học sinh xem điểm cùng lúc.
#### Acceptance Criteria
1. IF bài chưa đóng hoặc còn lượt chưa chấm xong THEN THE Hệ thống SHALL chặn công bố và nêu lý do. (FR-29, BR-23)
2. WHEN giáo viên công bố THEN THE Hệ thống SHALL chuyển đề sang Đã công bố và ghi thời điểm công bố.

### Requirement 2: Học sinh xem kết quả
**User Story:** Là học sinh, tôi muốn xem điểm và đáp án đúng thời điểm giáo viên cho phép, để biết mình làm đúng sai ở đâu.

#### Acceptance Criteria
1. WHILE đề chưa công bố THE Hệ thống SHALL ẩn điểm với học sinh. (BR-22)
2. WHERE bài tập bật "xem điểm ngay" THE Hệ thống SHALL hiện điểm ngay khi chấm xong. (BR-22)
3. THE Hệ thống SHALL cho học sinh xem lịch sử các lượt làm của mình (đề, lần, thời điểm nộp, trạng thái, điểm nếu được phép). (FR-30)
4. THE Hệ thống SHALL chỉ hiện đáp án đúng khi giáo viên bật "xem đáp án"; với bài kiểm tra chỉ sau khi đã đóng và công bố. (FR-30, BR-22)
5. IF bài tập giới hạn số lần THEN THE Hệ thống SHALL chỉ hiện đáp án khi học sinh hết lượt hoặc bài đã đóng; bài tập không giới hạn số lần hiện đáp án sau mỗi lượt. (BR-28, BR-35)
6. THE Hệ thống SHALL lấy điểm chính thức theo cài đặt: cao nhất, lần cuối hoặc trung bình (làm tròn theo bước). (BR-21)

### Requirement 3: Thống kê cho giáo viên
**User Story:** Là giáo viên, tôi muốn xem thống kê và tải file báo cáo điểm, để đánh giá lớp và lưu hồ sơ.
#### Acceptance Criteria
1. THE Hệ thống SHALL thống kê số học sinh đã nộp, điểm trung bình, cao nhất, thấp nhất (theo điểm chính thức), phổ điểm theo khoảng 1 điểm và tỉ lệ đúng từng câu. (FR-31)
2. IF chưa ai nộp THEN THE Hệ thống SHALL hiện "Chưa có bài nộp". (FR-31)
3. THE Hệ thống SHALL cho giáo viên xem từng bài làm: câu trả lời, đúng/sai, điểm, số lần rời màn hình và nhật ký thời điểm. (FR-32, NFR-07)
4. WHERE có xuất Excel THE Hệ thống SHALL xuất file báo cáo điểm (tên đăng nhập, họ tên, lớp, số lượt, điểm chính thức, xếp loại, số lần rời màn hình) và file thống kê điểm; với bài kiểm tra chỉ sau khi kết thúc theo #[[file:.kiro/specs/exercise-and-test/requirements.md]]. (FR-33, FR-39)
5. THE Hệ thống SHALL không bao giờ xóa lượt làm và câu trả lời. (BR-24)
