---
inclusion: always
---

# Sản phẩm: Hệ thống thi và kiểm tra trực tuyến

Đồ án môn Công nghệ phần mềm nâng cao, đề tài **SDD with Kiro** (Spec-Driven Development). Mọi tính năng được đặc tả trong `.kiro/specs/<tính-năng>/` trước khi viết mã. Nguồn gốc yêu cầu: #[[file:requirements.md]]

## Mục tiêu
- Giáo viên soạn câu hỏi, tạo đề, tổ chức thi/kiểm tra.
- Học sinh vào làm bằng mã 6 ký tự, làm bài có đồng hồ theo giờ máy chủ, tự lưu từng câu.
- Hệ thống tự chấm trắc nghiệm, công bố điểm đúng thời điểm và thống kê.

## Vai trò
| Vai trò | Được làm | Không được làm |
|---|---|---|
| ADMIN | Tạo tài khoản giáo viên, khóa/mở khóa, đặt lại mật khẩu, đổi vai trò | Sửa điểm, sửa câu hỏi (NFR-04) |
| TEACHER | Quản lý câu hỏi của mình, tạo và quản lý đề của mình, xem kết quả đề của mình | Xem đề của giáo viên khác |
| STUDENT | Đăng ký, vào thi bằng mã, làm bài, xem lịch sử và kết quả khi được phép | Thấy đáp án đúng khi đang làm |
| Hệ thống | Chuyển trạng thái theo giờ, tự nộp khi hết giờ, chấm điểm | – |

## Khái niệm chính
- **Câu hỏi**: hai loại `SINGLE_CHOICE` (4 phương án, đúng 1) và `TRUE_FALSE` (một mệnh đề, đáp án Đúng hoặc Sai).
- **Mức độ nhận thức**: dữ liệu gốc (Neo4j) có 4 mức: Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao. requirements.md chỉ nêu 3 mức; hệ thống hỗ trợ cả 4 (quyết định thiết kế D-01).
- **Chương**: ánh xạ tới `Topic` (chủ đề) trong chương trình Tin học 12; có thể lọc thêm theo `Lesson` (bài).
- **Bài tập (mã `QUIZ`)** và **bài kiểm tra (mã `EXAM`)**: cùng một thực thể `Exam`. Bài tập mở ngay khi xuất bản, làm nhiều lần (BR-34, BR-35). Bài kiểm tra làm 1 lần trong giờ quy định (BR-11), kết thúc thì có file báo cáo điểm và file thống kê điểm (BR-36). Mã nội bộ giữ nguyên để dữ liệu cũ dùng tiếp.
- **Trạng thái đề** (một chiều, BR-09): `DRAFT` (Nháp) → `SCHEDULED` (Chờ mở) → `OPEN` (Đang mở) → `CLOSED` (Đã đóng) → `PUBLISHED` (Đã công bố). Cờ `archived` là lưu trữ.
- **Lượt làm (Attempt)**: `IN_PROGRESS` (Đang làm) → `SUBMITTED` (Đã nộp) → `GRADED` (Đã chấm).

## Nguyên tắc trải nghiệm
- Giao diện tiếng Việt, học sinh dùng được không cần hướng dẫn (NFR-06).
- Chạy tốt từ màn hình 360 px, trên Chrome, Edge, Firefox, Safari (NFR-05).
- Giờ hiển thị theo giờ Việt Nam UTC+7 (BR-31), mọi tính toán theo giờ máy chủ (BR-13).
- Thông báo lỗi dùng đúng câu chữ trong requirements.md (ví dụ "Mã vào thi không đúng", "Tên đăng nhập đã được sử dụng").
