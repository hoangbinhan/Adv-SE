# Requirements Document – Làm mới giao diện

## Introduction
Giao diện bản đầu dùng đúng chức năng nhưng còn đơn điệu: chữ tiếng Việt hiển thị lệch nét trên máy thiếu font, các trang nhìn giống nhau, mức độ câu hỏi chỉ hiện mã (NB, TH). Spec này làm giao diện đẹp và dễ đọc hơn mà không đổi luồng nghiệp vụ, API hay quy tắc trong `business-rules.md`. Áp dụng quy ước ở #[[file:.kiro/steering/frontend-ui.md]].

## Requirements

### Requirement 1: Chữ và màu thống nhất
**User Story:** Là người dùng, tôi muốn chữ tiếng Việt hiển thị đều nét trên mọi máy và màu sắc nhất quán, để đọc dễ và không rối mắt.

#### Acceptance Criteria
1. THE Giao diện SHALL dùng font Be Vietnam Pro đóng gói cùng ứng dụng (không tải từ mạng ngoài), đủ dấu tiếng Việt, các độ đậm 400/500/600/700.
2. THE Giao diện SHALL dùng một bảng màu chung (màu chính, nền, viền, chữ phụ) khai báo trong `index.css`, không viết mã màu rời rạc cho thành phần nền.
3. THE Giao diện SHALL giữ tương phản chữ trên nền tối thiểu 4.5:1 cho chữ thường.

### Requirement 2: Khung trang
**User Story:** Là người dùng, tôi muốn biết mình đang ở trang nào và đang đăng nhập bằng tài khoản nào, để không thao tác nhầm.

#### Acceptance Criteria
1. THE Thanh trên cùng SHALL có biểu tượng và tên hệ thống, mục đang mở được tô nổi, và ô tài khoản gồm chữ cái đầu của họ tên, họ tên và vai trò.
2. WHEN màn hình hẹp hơn `lg` THEN THE Thanh trên cùng SHALL thu menu vào nút mở menu (từ bản có trang Tổng quan và Học sinh, thanh có 5 mục nên ngưỡng chuyển từ `md` lên `lg`).
3. THE Mỗi trang SHALL có tiêu đề và một dòng mô tả ngắn dưới tiêu đề.

### Requirement 3: Đăng nhập và đăng ký
**User Story:** Là người dùng mới, tôi muốn trang đăng nhập và đăng ký trông chỉn chu, để tin tưởng hệ thống ngay lần đầu.

#### Acceptance Criteria
1. WHEN màn hình từ `lg` trở lên THEN THE Trang đăng nhập và đăng ký SHALL chia hai cột: cột giới thiệu (tên hệ thống, ba điểm chính) và cột biểu mẫu.
2. WHEN màn hình hẹp THEN THE Trang SHALL chỉ hiện biểu mẫu kèm biểu tượng và tên hệ thống.

### Requirement 4: Danh sách và thẻ
**User Story:** Là giáo viên, tôi muốn nhìn danh sách đề là thấy ngay trạng thái và mã đề, để gửi mã cho học sinh nhanh.

#### Acceptance Criteria
1. THE Thẻ đề thi SHALL có dải màu theo trạng thái (màu trong `frontend-ui.md`), số câu, thời lượng, số lượt làm có biểu tượng, và mã vào thi dạng chữ đơn cách.
2. WHEN danh sách rỗng THEN THE Trang SHALL hiện khung trống có biểu tượng, một câu hướng dẫn và nút hành động chính.
3. THE Câu hỏi trong ngân hàng và trong đề SHALL hiện tên mức độ (Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao) bằng nhãn màu riêng cho từng mức thay vì mã.

### Requirement 5: Trang làm bài
**User Story:** Là học sinh, tôi muốn trang làm bài rõ ràng, ít rối mắt, để tập trung vào câu hỏi.

#### Acceptance Criteria
1. THE Đồng hồ SHALL đổi sang màu cảnh báo khi còn dưới 5 phút và màu đỏ khi còn dưới 1 phút.
2. THE Phương án đã chọn SHALL được tô nền và viền màu chính, chữ cái phương án đổi sang nền màu chính.
3. THE Thanh tiến độ SHALL cho thấy số câu đã làm trên tổng số câu.

### Requirement 6: Không đổi hành vi
**User Story:** Là người kiểm thử, tôi muốn nhãn nút, ô nhập và đường dẫn trang giữ nguyên, để bộ kiểm thử E2E và thói quen người dùng không bị ảnh hưởng.
#### Acceptance Criteria
1. THE Làm mới giao diện SHALL giữ nguyên nhãn nút, nhãn ô nhập và đường dẫn trang để kiểm thử E2E và thói quen người dùng không bị ảnh hưởng.
