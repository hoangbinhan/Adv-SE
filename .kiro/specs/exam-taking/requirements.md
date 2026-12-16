# Requirements Document – Vào thi và làm bài

## Introduction
Hiện thực **Yêu cầu 5 (Vào thi)** và **Yêu cầu 6 (Trong khi làm bài)** của Spec 4. Trọng tâm: không mất câu trả lời, đồng hồ theo giờ máy chủ, khóa thiết bị cũ, không lộ đáp án. Nguồn: #[[file:requirements.md]]

## Requirements

### Requirement 1: Vào thi bằng mã
**User Story:** Là học sinh, tôi muốn vào thi bằng mã và biết rõ điều kiện làm bài, để bắt đầu đúng đề và đúng lúc.

#### Acceptance Criteria
1. WHEN học sinh nhập mã hợp lệ THEN THE Hệ thống SHALL hiển thị tiêu đề, số câu, thời lượng, số lần còn lại và số phút thực còn nếu vào muộn. (FR-17, BR-10)
2. IF mã sai hoặc đề đang Nháp hoặc đã lưu trữ THEN THE Hệ thống SHALL báo "Mã vào thi không đúng". (BR-09)
3. IF chưa đến giờ mở THEN THE Hệ thống SHALL báo "Bài thi mở lúc HH:mm dd/MM/yyyy". (BR-09)
4. IF đề đã đóng THEN THE Hệ thống SHALL báo "Bài thi đã kết thúc" và dẫn tới kết quả nếu học sinh có lượt làm. (BR-09)
5. IF học sinh đã hết lượt THEN THE Hệ thống SHALL báo "Bạn đã hết lượt làm bài" và dẫn tới trang kết quả. (BR-11)
6. WHEN học sinh bấm "Bắt đầu" THEN THE Hệ thống SHALL tạo lượt làm, trộn (nếu bật) và lưu cố định thứ tự câu và phương án cho lượt đó. (FR-18, BR-14)
7. IF học sinh đã có lượt đang làm của đề THEN THE Hệ thống SHALL tiếp tục lượt đó, không tạo mới. (BR-12)

### Requirement 2: Giao diện làm bài
**User Story:** Là học sinh, tôi muốn chuyển câu dễ dàng và thấy câu nào đã làm, để không bỏ sót câu.
#### Acceptance Criteria
1. THE Hệ thống SHALL hiển thị câu hỏi, nút chuyển câu trước/sau và bảng số câu thể hiện câu đã làm/chưa làm. (FR-19)
2. WHERE có đánh dấu THE Hệ thống SHALL cho đánh dấu câu cần xem lại và hiển thị trên bảng số câu. (FR-20)
3. WHILE lượt làm đang diễn ra THE Hệ thống SHALL không gửi đáp án đúng xuống trình duyệt. (NFR-04)

### Requirement 3: Thời gian
**User Story:** Là học sinh, tôi muốn thấy thời gian còn lại chính xác, để phân bổ thời gian làm bài.
#### Acceptance Criteria
1. THE Hệ thống SHALL đặt hạn nộp = giá trị sớm hơn giữa (bắt đầu + thời lượng) và giờ đóng. (BR-10)
2. WHEN giáo viên lùi giờ đóng THEN THE Hệ thống SHALL tính lại hạn nộp, không vượt bắt đầu + thời lượng, và cập nhật đồng hồ của học sinh. (BR-10)
3. WHILE đang làm THE Hệ thống SHALL đếm ngược theo giờ máy chủ với sai lệch tối đa 2 giây. (FR-21, BR-13, NFR-03)

### Requirement 4: Tự lưu và khôi phục
**User Story:** Là học sinh, tôi muốn câu trả lời được lưu ngay và khôi phục khi mất mạng hoặc tải lại trang, để không mất bài.
#### Acceptance Criteria
1. WHEN học sinh chọn hoặc đổi đáp án THEN THE Hệ thống SHALL tự lưu trong dưới 1 giây khi có mạng. (FR-22, NFR-01)
2. WHILE mất mạng THE Hệ thống SHALL hiện cảnh báo "Mất kết nối", giữ câu trả lời trong hàng đợi (cả localStorage) và gửi lại khi có mạng. (BR-16)
3. WHEN học sinh tải lại trang hoặc đổi máy THEN THE Hệ thống SHALL khôi phục đúng lượt, thứ tự câu, thứ tự phương án và các câu đã lưu. (FR-23, NFR-02)
4. WHEN lượt làm được mở trên thiết bị thứ hai THEN THE Hệ thống SHALL khóa lưu ở thiết bị cũ và hiện lý do "Bài làm đã được mở trên thiết bị khác". (BR-15)

### Requirement 5: Chống gian lận
**User Story:** Là giáo viên, tôi muốn hệ thống ghi nhận khi học sinh rời màn hình, để bài kiểm tra công bằng.
#### Acceptance Criteria
1. WHERE đề bật chống gian lận THE Hệ thống SHALL ghi nhận và cảnh báo mỗi lần học sinh rời màn hình (ẩn tab, mất focus), và chặn sao chép, cắt, chuột phải. (FR-26, BR-17)
2. IF số lần rời màn hình vượt 3 THEN THE Hệ thống SHALL tự nộp bài hoặc chỉ ghi nhận, theo cài đặt của đề. (BR-17)
3. THE Hệ thống SHALL ghi thời điểm bắt đầu, nộp và mỗi lần rời màn hình. (NFR-07)
