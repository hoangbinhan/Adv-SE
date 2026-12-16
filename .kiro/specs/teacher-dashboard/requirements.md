# Requirements Document – Trang tổng quan của giáo viên

## Introduction
Giáo viên cần một màn hình mở ra là thấy ngay tình hình mọi đề của mình: bao nhiêu đề ở từng trạng thái, học sinh đang làm và đã nộp bao nhiêu, điểm chung ra sao, đề nào sắp mở hoặc sắp đóng, việc gì đang chờ mình (công bố kết quả). Trang này chỉ đọc, gom số liệu đã có trong các spec #[[file:.kiro/specs/results-statistics/requirements.md]] và #[[file:.kiro/specs/exam-lifecycle/requirements.md]]; không thêm dữ liệu mới. Hiện thực Yêu cầu 10.1 (FR-34) trong #[[file:requirements.md]]

## Glossary
- **Điểm chính thức**: điểm của một học sinh trong một đề theo cách tính của đề (cao nhất, lần cuối, trung bình), như BR-21.
- **Lượt đã nộp**: lượt làm ở trạng thái Đã nộp hoặc Đã chấm.

## Requirements

### Requirement 1: Trang chủ của giáo viên
**User Story:** Là giáo viên, tôi muốn đăng nhập xong là thấy tổng quan, để biết nên làm gì trước.

#### Acceptance Criteria
1. WHEN giáo viên đăng nhập hoặc mở trang chủ THEN THE Hệ thống SHALL đưa giáo viên tới trang Tổng quan.
2. THE Hệ thống SHALL có mục "Tổng quan" đầu tiên trong thanh điều hướng của giáo viên.
3. THE Hệ thống SHALL chỉ tính các đề của chính giáo viên đó và chưa lưu trữ.

### Requirement 2: Số liệu chung
**User Story:** Là giáo viên, tôi muốn thấy số đề, số lượt nộp và điểm chung, để nắm tình hình mọi đề trong một màn hình.
#### Acceptance Criteria
1. THE Hệ thống SHALL hiện tổng số đề và số đề theo từng trạng thái (Nháp, Đã lên lịch, Đang mở, Đã đóng, Đã công bố).
2. THE Hệ thống SHALL hiện số lượt đã nộp, số lượt đang làm ngay lúc xem và số học sinh khác nhau đã tham gia.
3. THE Hệ thống SHALL hiện điểm trung bình, tỉ lệ đạt từ 5 điểm trở lên và phổ điểm theo khoảng 1 điểm, tính trên điểm chính thức của từng học sinh trong từng đề đã có bài chấm.
4. IF chưa có bài nào được chấm THEN THE Hệ thống SHALL hiện "Chưa có bài chấm" thay cho số liệu điểm.

### Requirement 3: Hoạt động gần đây
**User Story:** Là giáo viên, tôi muốn thấy lượt nộp theo ngày và các lượt nộp mới nhất, để biết học sinh đang làm bài thế nào.
#### Acceptance Criteria
1. THE Hệ thống SHALL vẽ số lượt nộp theo từng ngày trong 14 ngày gần nhất, tính theo giờ Việt Nam (UTC+7), kể cả ngày không có lượt nào.
2. THE Hệ thống SHALL liệt kê tối đa 8 lượt nộp mới nhất: học sinh, đề, thời điểm nộp, lý do nộp, điểm nếu đã chấm; bấm vào thì mở trang kết quả của đề.

### Requirement 4: Việc cần để ý
**User Story:** Là giáo viên, tôi muốn thấy đề sắp mở, sắp đóng và đề chờ công bố, để không lỡ việc cần làm.
#### Acceptance Criteria
1. THE Hệ thống SHALL liệt kê tối đa 5 đề sắp diễn ra: đề Đã lên lịch theo giờ mở, đề Đang mở có giờ đóng theo giờ đóng, gần nhất trước.
2. THE Hệ thống SHALL liệt kê các đề Đã đóng chưa công bố kết quả để giáo viên công bố.
3. THE Hệ thống SHALL hiện số lượt bị nộp tự động vì rời màn hình quá giới hạn.
4. THE Hệ thống SHALL liệt kê tối đa 5 đề có lượt nộp gần nhất kèm số học sinh đã nộp và điểm trung bình của đề.
5. THE Hệ thống SHALL hiện số lớp của giáo viên và lối tắt sang trang Học sinh (#[[file:.kiro/specs/teacher-classes/requirements.md]]).

### Requirement 5: Trình bày
**User Story:** Là giáo viên, tôi muốn trang tổng quan đọc tốt trên điện thoại lẫn máy tính, để xem nhanh ở bất cứ đâu.
#### Acceptance Criteria
1. THE Hệ thống SHALL hiển thị gọn trên màn hình từ 360 px tới màn hình rộng, không tràn ngang, chữ trên nút không xuống dòng.
2. WHILE chưa có đề nào THE Hệ thống SHALL hiện lời mời tạo đề đầu tiên.
