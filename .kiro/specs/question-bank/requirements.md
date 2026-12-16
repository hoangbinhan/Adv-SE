# Requirements Document – Ngân hàng câu hỏi

## Introduction
Hiện thực **Spec 2 – Ngân hàng câu hỏi**. Câu hỏi lưu trong Neo4j, gắn vào cây chương trình Tin học 12 nạp từ `neo4j/neo4j.dump`. Nguồn: #[[file:requirements.md]], mô hình đồ thị: #[[file:.kiro/steering/neo4j-question-bank.md]]

## Glossary
- **Môn**: `Subject`; **Chương**: `Topic` (chủ đề); **Bài**: `Lesson`; **Mức độ**: `CognitiveLevel`.
- **Ngân hàng chung**: câu hỏi nhập từ dump, `owner_id = null`, mọi giáo viên dùng được, không ai sửa trực tiếp.
- **Câu của tôi**: câu có `owner_id` = id giáo viên.

## Requirements

### Requirement 1: Thêm, sửa, xóa câu hỏi
**User Story:** Là giáo viên, tôi muốn thêm, sửa, xóa câu hỏi của mình, để có nguồn câu dùng khi tạo đề.

#### Acceptance Criteria
1. THE Hệ thống SHALL cho giáo viên thêm, sửa, xóa câu hỏi loại `SINGLE_CHOICE` và `TRUE_FALSE` của chính mình. (FR-05)
2. IF câu `SINGLE_CHOICE` không có đúng 4 phương án không rỗng và đúng 1 đáp án đúng THEN THE Hệ thống SHALL từ chối lưu. (BR-01)
3. IF câu `TRUE_FALSE` chưa chọn đáp án Đúng hoặc Sai THEN THE Hệ thống SHALL từ chối lưu.
4. THE Hệ thống SHALL yêu cầu môn, chương và mức độ cho mỗi câu; bài là tùy chọn. (FR-06)
5. THE Hệ thống SHALL hỗ trợ 4 mức độ có trong dữ liệu (Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao); requirements gốc nêu 3 mức, mức thứ 4 là mở rộng tương thích (D-01).
6. IF giáo viên sửa hoặc xóa câu thuộc ngân hàng chung hoặc của giáo viên khác THEN THE Hệ thống SHALL từ chối và gợi ý "Nhân bản" để tạo bản của mình.

### Requirement 2: Tìm kiếm và lọc
**User Story:** Là giáo viên, tôi muốn tìm và lọc câu hỏi theo chương, bài, mức độ, để chọn nhanh câu phù hợp.

#### Acceptance Criteria
1. THE Hệ thống SHALL cho tìm theo nội dung và lọc theo môn, chương, bài, mức độ, nguồn (của tôi / ngân hàng chung). (FR-07)
2. THE Hệ thống SHALL phân trang kết quả (mặc định 20 câu/trang) và trả tổng số.
3. THE Hệ thống SHALL trả cây chương trình (môn → chương → bài) kèm số câu ở mỗi nút để giáo viên duyệt.

### Requirement 3: Nhập câu hỏi từ Excel (nên có)
**User Story:** Là giáo viên, tôi muốn nhập nhiều câu hỏi từ file Excel, để không phải gõ từng câu.

#### Acceptance Criteria
1. WHERE có chức năng nhập Excel THE Hệ thống SHALL cung cấp file mẫu và nhập câu hỏi theo mẫu. (FR-08)
2. IF một dòng sai (thiếu nội dung, sai mã chương/mức độ, vi phạm BR-01) THEN THE Hệ thống SHALL bỏ qua dòng đó và báo số dòng kèm lý do; các dòng hợp lệ vẫn được nhập.

### Requirement 4: Bảo vệ câu hỏi đã dùng
**User Story:** Là giáo viên, tôi muốn đề đã phát hành không đổi khi câu gốc bị sửa, để kết quả thi luôn khớp với đề học sinh đã làm.

#### Acceptance Criteria
1. IF câu hỏi đã nằm trong đề đã xuất bản (trạng thái khác `DRAFT`) THEN THE Hệ thống SHALL chặn sửa, xóa và gợi ý nhân bản. (BR-04)
2. WHEN giáo viên xóa câu chỉ nằm trong đề nháp THEN THE Hệ thống SHALL gỡ câu khỏi các đề nháp đó và thông báo tên các đề bị ảnh hưởng. (BR-04)
3. WHEN giáo viên nhân bản câu hỏi THEN THE Hệ thống SHALL tạo câu mới thuộc giáo viên đó với cùng nội dung, phương án và vị trí trong cây chương trình.
