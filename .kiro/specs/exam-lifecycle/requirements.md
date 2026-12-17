# Requirements Document – Vòng đời đề: xuất bản, đóng, nhân bản

## Introduction
Hiện thực **Yêu cầu 4** của Spec 3. Đề đi một chiều `DRAFT → SCHEDULED → OPEN → CLOSED → PUBLISHED`, tự động theo giờ máy chủ. Nguồn: #[[file:requirements.md]]

## Requirements

### Requirement 1: Xuất bản
**User Story:** Là giáo viên, tôi muốn xuất bản đề khi đã sẵn sàng và nhận mã vào thi, để gửi cho học sinh.

#### Acceptance Criteria
1. IF đề không có câu hoặc tổng điểm khác 10 THEN THE Hệ thống SHALL chặn xuất bản và báo tổng hiện tại. (BR-05)
2. WHEN giáo viên xuất bản THEN THE Hệ thống SHALL sinh mã vào thi 6 ký tự gồm chữ in hoa và số, không trùng với mã nào đã có. (FR-14, BR-07)
3. WHEN giáo viên xuất bản THEN THE Hệ thống SHALL chụp nội dung, phương án và đáp án của từng câu sang Postgres để đề không đổi về sau. (BR-04)
4. WHEN xuất bản đề có giờ mở trong tương lai THEN THE Hệ thống SHALL chuyển sang Chờ mở; khi không đặt giờ mở hoặc giờ mở đã qua THEN SHALL chuyển sang Đang mở. Bài tập chuyển thẳng sang Đang mở khi xuất bản. (BR-09, BR-34)
5. IF giờ đóng đã qua tại thời điểm xuất bản THEN THE Hệ thống SHALL chặn xuất bản.

### Requirement 2: Chuyển trạng thái tự động
**User Story:** Là giáo viên, tôi muốn đề tự mở và tự đóng theo giờ đã đặt, để không phải canh giờ bấm tay.
#### Acceptance Criteria
1. THE Hệ thống SHALL chuyển trạng thái một chiều theo giờ: Chờ mở → Đang mở khi tới giờ mở; Đang mở → Đã đóng khi tới giờ đóng. (BR-09)
2. WHEN đề chuyển sang Đã đóng THEN THE Hệ thống SHALL tự nộp mọi lượt đang làm. (BR-25)
3. THE Hệ thống SHALL tính trạng thái đúng ngay cả khi tiến trình nền chạy trễ (tính lại theo giờ ở mỗi lần đọc).

### Requirement 3: Sửa khi đã xuất bản
**User Story:** Là giáo viên, tôi muốn sửa tiêu đề và lùi giờ đóng sau khi xuất bản, để xử lý sự cố mà không làm thay đổi nội dung học sinh đang làm.
#### Acceptance Criteria
1. WHILE đề đã xuất bản và chưa đóng THE Hệ thống SHALL chỉ cho sửa tiêu đề và lùi giờ đóng (giờ mới phải sau giờ cũ). (BR-06)
2. WHEN giáo viên lùi giờ đóng THEN THE Hệ thống SHALL tính lại hạn nộp của các lượt đang làm (không vượt bắt đầu + thời lượng) và báo cho học sinh đang làm. (BR-10)
3. WHILE đề đã đóng THE Hệ thống SHALL không cho mở lại hay sửa giờ. (BR-06)

### Requirement 4: Đóng sớm
**User Story:** Là giáo viên, tôi muốn đóng đề sớm, để kết thúc khi cả lớp đã xong hoặc khi có sự cố.

#### Acceptance Criteria
1. WHEN giáo viên bấm "Đóng bài" THEN THE Hệ thống SHALL hỏi xác nhận kèm số học sinh đang làm. (FR-15)
2. WHEN giáo viên xác nhận THEN THE Hệ thống SHALL đặt giờ đóng = hiện tại, chuyển Đã đóng và tự nộp các bài đang làm. (BR-25)

### Requirement 5: Nhân bản, lưu trữ, xóa
**User Story:** Là giáo viên, tôi muốn nhân bản, lưu trữ hoặc xóa đề, để dùng lại đề cũ và giữ danh sách gọn mà không mất bài làm.
#### Acceptance Criteria
1. WHERE có chức năng nhân bản THE Hệ thống SHALL tạo bản Nháp mới với cùng cài đặt và câu hỏi, không có mã, giờ để trống với bài kiểm tra. (FR-16)
2. IF đề đã có người làm THEN THE Hệ thống SHALL không cho xóa và chỉ cho lưu trữ khi đề không còn Đang mở. (BR-24)
3. WHEN đề chưa ai làm và đang Nháp THEN THE Hệ thống SHALL cho xóa hẳn.
4. WHILE đề đang lưu trữ THE Hệ thống SHALL coi mã vào thi là không hợp lệ và ẩn khỏi danh sách mặc định.
