# Requirements Document – Bài tập và bài kiểm tra

## Introduction
Hiện thực Yêu cầu 11 (FR-37, FR-38, FR-39, BR-34, BR-35, BR-36) trong #[[file:requirements.md]]. Nhóm đề nghị đổi tên hai loại đề cho dễ phân biệt: loại trước đây gọi là "Bài kiểm tra" (`QUIZ`) nay là **Bài tập**, loại trước đây gọi là "Bài thi" (`EXAM`) nay là **Bài kiểm tra**. Bài tập để luyện: mở ngay khi xuất bản, làm nhiều lần. Bài kiểm tra làm 1 lần trong khung giờ, kết thúc thì giáo viên tải được file báo cáo điểm và file thống kê điểm.

Mã nội bộ `QUIZ` và `EXAM` giữ nguyên, nên đề và lượt làm cũ chạy tiếp mà không phải đổi dữ liệu. Spec này thay các điểm tương ứng trong exam-authoring (Requirement 1.2), exam-lifecycle (Requirement 1.4) và results-statistics (Requirement 2.5, 4.4).

## Glossary
- **Bài tập** (`QUIZ`): đề luyện tập, mở ngay khi xuất bản, làm nhiều lần.
- **Bài kiểm tra** (`EXAM`): đề làm 1 lần trong khung giờ mở và đóng.
- **Kết thúc**: đề ở trạng thái Đã đóng hoặc Đã công bố.
- **Xếp loại**: Giỏi (≥ 8), Khá (6,5 đến dưới 8), Trung bình (5 đến dưới 6,5), Yếu (3,5 đến dưới 5), Kém (dưới 3,5), tính trên điểm chính thức.

## Requirements

### Requirement 1: Tên hai loại đề
**User Story:** Là giáo viên, tôi muốn hai loại đề có tên dễ phân biệt, để chọn đúng loại khi tạo đề.
#### Acceptance Criteria
1. THE Hệ thống SHALL hiện tên "Bài tập" cho `QUIZ` và "Bài kiểm tra" cho `EXAM` ở trang tạo đề, sửa đề, danh sách đề, trang vào làm bài, kết quả của học sinh và file xuất. (FR-37)
2. WHEN giáo viên tạo đề mới THEN THE Hệ thống SHALL chọn sẵn Bài tập và giải thích ngắn luật của loại đang chọn. (FR-37)
3. THE Hệ thống SHALL dùng câu báo trung tính với cả hai loại: "Bài mở lúc …", "Bài đã kết thúc". (FR-37)

### Requirement 2: Bài tập làm nhiều lần, mở ngay
**User Story:** Là học sinh, tôi muốn làm bài tập ngay khi giáo viên giao và làm lại nhiều lần, để luyện tới khi nắm bài.
#### Acceptance Criteria
1. WHEN giáo viên xuất bản bài tập THEN THE Hệ thống SHALL chuyển đề sang Đang mở ngay và bỏ giờ mở. (BR-34)
2. WHERE bài tập có giờ đóng THE Hệ thống SHALL coi đó là hạn chót: tới giờ thì đóng và tự nộp như mọi đề. (BR-34, BR-25)
3. THE Hệ thống SHALL đặt số lần làm của bài tập mới là "Không giới hạn"; giáo viên có thể đặt từ 1 đến 20 lần. (FR-38, BR-34)
4. IF số lần làm của bài tập không phải "Không giới hạn" hoặc số nguyên từ 1 đến 20 THEN THE Hệ thống SHALL báo "Số lần làm phải từ 1 đến 20 hoặc không giới hạn". (BR-34)
5. WHEN học sinh mở trang vào làm bài của bài tập không giới hạn THEN THE Hệ thống SHALL hiện "Không giới hạn số lần làm" thay cho số lượt còn lại. (FR-38)
6. THE Hệ thống SHALL lấy điểm chính thức của bài tập theo cách tính đã chọn, mặc định lần cao nhất. (BR-21)
7. THE Hệ thống SHALL đặt mặc định cho bài tập mới: hiện điểm ngay sau khi nộp bật, chống gian lận tắt; giáo viên đổi được cả hai. (FR-38)

### Requirement 3: Đáp án của bài tập không giới hạn
**User Story:** Là học sinh, tôi muốn xem đáp án sau mỗi lần làm bài tập không giới hạn, để biết mình sai ở đâu trước khi làm lại.
#### Acceptance Criteria
1. WHERE bài tập không giới hạn số lần và giáo viên bật xem đáp án THE Hệ thống SHALL hiện đáp án của lượt đó ngay khi lượt đã chấm. (BR-35)
2. WHERE bài tập giới hạn số lần THE Hệ thống SHALL giữ luật cũ: chỉ hiện đáp án khi hết lượt hoặc đề đã đóng. (BR-28)
3. WHILE học sinh đang làm một lượt THE Hệ thống SHALL không gửi đáp án đúng xuống trình duyệt. (NFR-04)

### Requirement 4: Bài kiểm tra làm 1 lần theo giờ
**User Story:** Là giáo viên, tôi muốn bài kiểm tra chỉ làm 1 lần trong giờ quy định, để điểm công bằng giữa các học sinh.
#### Acceptance Criteria
1. THE Hệ thống SHALL bắt buộc bài kiểm tra có giờ mở và giờ đóng, đặt cố định 1 lần làm và mặc định bật chống gian lận. (BR-11)
2. IF thiếu giờ mở hoặc giờ đóng THEN THE Hệ thống SHALL báo "Bài kiểm tra bắt buộc có giờ mở" hoặc "Bài kiểm tra bắt buộc có giờ đóng". (BR-11)

### Requirement 5: Báo cáo sau bài kiểm tra
**User Story:** Là giáo viên, tôi muốn có file báo cáo điểm và file thống kê điểm khi bài kiểm tra kết thúc, để nộp cho nhà trường và đánh giá lớp.
#### Acceptance Criteria
1. WHEN bài kiểm tra kết thúc THEN THE Hệ thống SHALL hiện ở trang kết quả hai nút tải "File báo cáo điểm" và "File thống kê điểm" dạng `.xlsx`. (FR-39)
2. IF bài kiểm tra chưa kết thúc THEN THE Hệ thống SHALL khóa hai nút kèm dòng "Có sau khi bài kiểm tra kết thúc", và API trả 409 "Bài kiểm tra chưa kết thúc, chưa xuất được báo cáo". (BR-36)
3. WHERE đề là bài tập THE Hệ thống SHALL cho tải hai file bất cứ lúc nào, số liệu tính tới lúc tải. (FR-39)
4. THE Hệ thống SHALL đưa vào file báo cáo điểm: tên đề, loại, mã, giờ mở, giờ đóng, thời lượng, ngày xuất; rồi mỗi học sinh đã nộp một dòng: tên đăng nhập, họ tên, lớp (các lớp của giáo viên có em đó), số lượt, giờ nộp lần cuối, lý do nộp lần cuối, tổng số lần rời màn hình, điểm chính thức, xếp loại. (FR-39)
5. THE Hệ thống SHALL đưa vào file thống kê điểm: số bài nộp, điểm trung bình, trung vị, độ lệch chuẩn, cao nhất, thấp nhất, số và tỉ lệ đạt (≥ 5), phổ điểm 10 khoảng, số học sinh theo xếp loại, tỉ lệ đúng từng câu. (FR-39)
6. IF chưa có bài nộp THEN THE Hệ thống SHALL vẫn xuất hai file, ghi "Chưa có bài nộp" thay cho bảng số liệu. (FR-31)
7. THE Hệ thống SHALL tính hai file từ dữ liệu lúc tải, không lưu bản sao trên máy chủ, nên số liệu luôn khớp trang kết quả. (FR-39)

### Requirement 6: Dữ liệu cũ
**User Story:** Là giáo viên, tôi muốn đề và bài làm cũ vẫn dùng được sau khi nâng cấp, để không mất kết quả đã có.
#### Acceptance Criteria
1. WHEN hệ thống được nâng cấp THEN THE Hệ thống SHALL giữ nguyên mọi đề và lượt làm: đề `QUIZ` cũ hiện là Bài tập, đề `EXAM` cũ hiện là Bài kiểm tra, số lần làm đã đặt giữ nguyên.
2. WHERE bài tập cũ đã xuất bản và còn giờ mở trong tương lai THE Hệ thống SHALL vẫn mở theo giờ cũ, không đổi trạng thái đột ngột.
3. WHEN giáo viên lưu hoặc xuất bản một bài tập còn ở trạng thái Nháp THEN THE Hệ thống SHALL bỏ giờ mở của bài đó. (BR-34)
