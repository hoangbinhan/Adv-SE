# Requirements Document – Lớp và học sinh của giáo viên

## Introduction
Hiện thực Yêu cầu 10.2–10.6 (FR-35, FR-36, BR-32, BR-33) trong #[[file:requirements.md]]. Trước đây hệ thống không có liên kết giáo viên – học sinh: học sinh chỉ gặp giáo viên qua mã đề. Spec này thêm **lớp** do giáo viên tự lập để gom học sinh mình dạy, và trang **Học sinh** để theo dõi kết quả của từng em trên các đề của giáo viên đó. Lớp không giới hạn ai được vào thi: mã đề vẫn là cách duy nhất để vào thi (Yêu cầu 5 giữ nguyên).

## Glossary
- **Lớp**: danh sách học sinh do một giáo viên lập, có tên và ghi chú.
- **Học sinh của tôi**: học sinh trong các lớp của giáo viên cộng với học sinh đã có lượt làm trên đề của giáo viên (BR-33).
- **Đề của tôi**: mọi đề giáo viên sở hữu, kể cả đề đã lưu trữ.

## Requirements

### Requirement 1: Quản lý lớp
**User Story:** Là giáo viên, tôi muốn lập lớp, để gom học sinh mình dạy theo từng nhóm.

#### Acceptance Criteria
1. THE Hệ thống SHALL cho giáo viên tạo lớp với tên (bắt buộc, tối đa 100 ký tự) và ghi chú (không bắt buộc). (FR-35)
2. IF giáo viên đã có lớp cùng tên THEN THE Hệ thống SHALL báo "Bạn đã có lớp với tên này"; giáo viên khác vẫn đặt được tên đó. (BR-32)
3. THE Hệ thống SHALL cho đổi tên, sửa ghi chú và xóa lớp của chính mình; lớp của giáo viên khác trả về "Lớp không tồn tại". (NFR-04)
4. WHEN giáo viên xóa lớp THEN THE Hệ thống SHALL chỉ xóa lớp và danh sách thành viên; tài khoản và bài làm giữ nguyên. (BR-32, BR-24)

### Requirement 2: Thêm và gỡ học sinh
**User Story:** Là giáo viên, tôi muốn thêm nhiều học sinh vào lớp bằng tên đăng nhập, để lập danh sách lớp nhanh.
#### Acceptance Criteria
1. THE Hệ thống SHALL cho dán nhiều tên đăng nhập một lần (mỗi dòng một tên, hoặc cách nhau bằng dấu phẩy, chấm phẩy, khoảng trắng), không phân biệt hoa thường. (FR-35)
2. WHEN thêm THEN THE Hệ thống SHALL chỉ thêm tài khoản học sinh có thật và chưa có trong lớp, rồi báo lại bốn nhóm: đã thêm, không tồn tại, không phải học sinh, đã có trong lớp. (BR-32)
3. THE Hệ thống SHALL cho một học sinh thuộc nhiều lớp, của một hay nhiều giáo viên.
4. THE Hệ thống SHALL cho gỡ học sinh khỏi lớp mà không ảnh hưởng tài khoản và bài làm. (BR-32)

### Requirement 3: Danh sách học sinh của tôi
**User Story:** Là giáo viên, tôi muốn xem danh sách học sinh của mình và kết quả chung của từng em, để biết em nào cần kèm thêm.
#### Acceptance Criteria
1. THE Hệ thống SHALL liệt kê học sinh của tôi (BR-33), lọc được theo lớp và tìm theo tên hoặc tên đăng nhập.
2. THE Hệ thống SHALL hiện cho mỗi học sinh: họ tên, tên đăng nhập, các lớp của tôi chứa em, số đề của tôi đã làm, số lượt nộp, điểm trung bình (trung bình điểm chính thức trên các đề đã chấm), lần nộp gần nhất, số lần bị nộp tự động vì rời màn hình, tài khoản có bị khóa không. (FR-36)
3. THE Hệ thống SHALL chỉ tính kết quả trên đề của tôi, không lộ bài làm trên đề của giáo viên khác. (BR-33, NFR-04)

### Requirement 4: Chi tiết một học sinh
**User Story:** Là giáo viên, tôi muốn xem kết quả của một học sinh trên từng đề của mình, để theo dõi tiến bộ của em đó.
#### Acceptance Criteria
1. WHEN giáo viên mở một học sinh THEN THE Hệ thống SHALL hiện lớp của em và từng đề của tôi em đã làm: trạng thái đề, số lượt, điểm chính thức (nếu đã chấm), lần nộp gần nhất, số lần bị nộp tự động; bấm vào đề thì mở trang kết quả của đề. (FR-36)
2. IF học sinh không phải học sinh của tôi THEN THE Hệ thống SHALL trả "Học sinh không tồn tại". (NFR-04)
3. THE Hệ thống SHALL không cho giáo viên sửa, khóa hay đặt lại mật khẩu tài khoản học sinh; việc đó vẫn là của ADMIN. (FR-03)
