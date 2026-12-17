# Đặc tả yêu cầu – Hệ thống thi và kiểm tra trực tuyến

## Giới thiệu
Hệ thống web để giáo viên soạn câu hỏi, tạo đề, tổ chức thi/kiểm tra; học sinh vào làm bằng mã; hệ thống tự chấm trắc nghiệm và thống kê.

**Vai trò:** ADMIN, TEACHER, STUDENT. **Tác nhân tự động:** Hệ thống.

**Loại đề:** Bài tập (luyện tập, làm nhiều lần, mở ngay khi giáo viên xuất bản) và Bài kiểm tra (làm 1 lần trong khung giờ quy định, kết thúc thì xuất file báo cáo điểm và thống kê điểm). Trong mã nguồn Bài tập là `QUIZ`, Bài kiểm tra là `EXAM`.

**Loại câu hỏi:** một đáp án đúng, đúng/sai (một mệnh đề). Cả hai đều được chấm tự động.

**Giờ:** hiển thị theo giờ Việt Nam, UTC+7 (BR-31), tính theo giờ máy chủ (BR-13).

## Spec 1 – Tài khoản

### Yêu cầu 1: Đăng nhập, đăng ký, quản lý tài khoản
**User story:** Là người dùng, tôi muốn có tài khoản an toàn để dùng đúng chức năng của mình.
1. WHEN người dùng nhập đúng tên đăng nhập và mật khẩu, THE Hệ thống SHALL đăng nhập theo vai trò và cho phép đăng xuất. (FR-01)
2. WHEN học sinh đăng ký, THE Hệ thống SHALL cho tạo tên đăng nhập (có thể là mã học sinh do nhà trường cấp) và mật khẩu, rồi tạo tài khoản STUDENT. (FR-02)
3. IF tên đăng nhập đã tồn tại, THEN THE Hệ thống SHALL báo "Tên đăng nhập đã được sử dụng". (BR-30)
4. THE Hệ thống SHALL chỉ cho ADMIN tạo tài khoản (giáo viên, học sinh hoặc quản trị), khóa, mở khóa, đặt lại mật khẩu, đổi vai trò. Học sinh vẫn tự đăng ký được (FR-02); ADMIN tạo thêm cho trường hợp nhà trường cấp sẵn tài khoản. (FR-03)
5. IF tài khoản bị khóa, THEN THE Hệ thống SHALL từ chối đăng nhập và giữ nguyên dữ liệu. (BR-30)
6. WHERE có chức năng hồ sơ, THE Hệ thống SHALL cho đổi mật khẩu và họ tên. (FR-04, nên có)
7. IF người dùng truy cập chức năng hoặc dữ liệu không thuộc quyền, THEN THE Hệ thống SHALL từ chối. ADMIN không được sửa điểm hay câu hỏi; giáo viên không được xem đề của người khác. (NFR-04)

## Spec 2 – Ngân hàng câu hỏi

### Yêu cầu 2: Quản lý câu hỏi
**User story:** Là giáo viên, tôi muốn quản lý câu hỏi của mình để dùng tạo đề.
1. THE Hệ thống SHALL cho thêm, sửa, xóa câu hỏi hai loại. (FR-05)
2. IF câu một đáp án không có đúng 4 phương án và đúng 1 đáp án đúng, THEN THE Hệ thống SHALL từ chối lưu. (BR-01)
3. IF câu đúng/sai chưa chọn đáp án, THEN THE Hệ thống SHALL từ chối lưu.
4. THE Hệ thống SHALL yêu cầu môn, chương, mức độ (nhận biết, thông hiểu, vận dụng). (FR-06)
5. THE Hệ thống SHALL cho tìm kiếm, lọc theo môn, chương, mức độ. (FR-07)
6. WHERE có chức năng nhập Excel, THE Hệ thống SHALL nhập câu hỏi theo mẫu và báo dòng lỗi. (FR-08, nên có)
7. IF câu hỏi đã nằm trong đề đã xuất bản, THEN THE Hệ thống SHALL chặn sửa, xóa và gợi ý nhân bản. (BR-04)
8. WHEN giáo viên xóa câu chỉ nằm trong đề nháp, THE Hệ thống SHALL gỡ câu khỏi các đề đó và thông báo. (BR-04)

## Spec 3 – Tạo và quản lý đề (bài tập, bài kiểm tra)

### Yêu cầu 3: Tạo đề
**User story:** Là giáo viên, tôi muốn tạo đề nhanh và đúng thang điểm.
1. THE Hệ thống SHALL cho đặt tiêu đề, kiểu (bài tập/bài kiểm tra), thời lượng, giờ mở, giờ đóng, số lần làm, cách lấy điểm (cao nhất, lần cuối, trung bình), bước làm tròn (0,1; 0,25; 0,5), trộn câu, trộn đáp án, xem đáp án, xem điểm ngay, chống gian lận và cách xử lý khi vượt ngưỡng. (FR-09)
2. WHERE kiểu là bài kiểm tra, THE Hệ thống SHALL bắt buộc giờ mở, giờ đóng, đặt 1 lần làm và mặc định bật chống gian lận. (BR-11)
3. THE Hệ thống SHALL cho chọn câu bằng tay. (FR-10)
4. WHEN giáo viên bốc ngẫu nhiên theo mức độ, THE Hệ thống SHALL chọn một lần, mọi học sinh cùng bộ câu, không lặp. (FR-11, BR-08)
5. IF thiếu câu ở một mức độ, THEN THE Hệ thống SHALL báo số câu thiếu và không tạo đề. (BR-08)
6. THE Hệ thống SHALL cho đặt điểm từng câu hoặc chia đều 10 điểm, làm tròn 2 chữ số, câu cuối nhận phần chênh lệch. (FR-12, BR-05)
7. THE Hệ thống SHALL cho xem trước đề như học sinh. (FR-13)

### Yêu cầu 4: Xuất bản, đóng, nhân bản
**User story:** Là giáo viên, tôi muốn kiểm soát vòng đời đề.
1. IF đề không có câu hoặc tổng điểm khác 10, THEN THE Hệ thống SHALL chặn xuất bản và báo tổng hiện tại. (BR-05)
2. WHEN giáo viên xuất bản, THE Hệ thống SHALL sinh mã 6 ký tự in hoa và số, không trùng. (FR-14, BR-07)
3. WHILE đề đã xuất bản và chưa đóng, THE Hệ thống SHALL chỉ cho sửa tiêu đề và lùi giờ đóng. (BR-06)
4. WHILE đề đã đóng, THE Hệ thống SHALL không cho mở lại. (BR-06)
5. WHEN giáo viên đóng sớm, THE Hệ thống SHALL hỏi xác nhận kèm số người đang làm, rồi tự nộp các bài. (FR-15, BR-25)
6. WHERE có chức năng nhân bản, THE Hệ thống SHALL tạo bản nháp mới từ đề. (FR-16, nên có)
7. IF đề đã có người làm, THEN THE Hệ thống SHALL chỉ cho lưu trữ khi không còn đang mở, không cho xóa. (BR-24)
8. THE Hệ thống SHALL chuyển trạng thái một chiều: Nháp → Chờ mở → Đang mở → Đã đóng → Đã công bố, tự động theo giờ. Bài tập chuyển thẳng sang Đang mở khi xuất bản. (BR-09, BR-34)

## Spec 4 – Làm bài và nộp bài

### Yêu cầu 5: Vào thi
**User story:** Là học sinh, tôi muốn vào thi bằng mã và biết rõ điều kiện làm bài.
1. WHEN học sinh nhập mã hợp lệ, THE Hệ thống SHALL hiển thị số câu, thời lượng, số lần còn lại, số phút thực còn nếu vào muộn. (FR-17, BR-10)
2. IF mã sai hoặc bài đang nháp/lưu trữ, THEN THE Hệ thống SHALL báo "Mã vào thi không đúng". (BR-09)
3. IF chưa đến giờ mở, THEN THE Hệ thống SHALL báo "Bài mở lúc …". (BR-09)
4. IF bài đã đóng, THEN THE Hệ thống SHALL báo "Bài đã kết thúc" và dẫn tới kết quả nếu có. (BR-09)
5. IF đã hết lượt, THEN THE Hệ thống SHALL báo và dẫn tới trang kết quả. (BR-11)
6. WHEN học sinh bắt đầu, THE Hệ thống SHALL tạo lượt làm, trộn và lưu cố định thứ tự câu, phương án. (FR-18, BR-14)
7. IF đã có lượt đang làm, THEN THE Hệ thống SHALL tiếp tục lượt đó, không tạo mới. (BR-12)

### Yêu cầu 6: Trong khi làm bài
**User story:** Là học sinh, tôi muốn làm bài thuận tiện và không mất câu trả lời.
1. THE Hệ thống SHALL hiển thị câu hỏi, chuyển câu, bảng số câu đã làm/chưa làm. (FR-19)
2. WHERE có đánh dấu, THE Hệ thống SHALL cho đánh dấu câu xem lại. (FR-20, nên có)
3. THE Hệ thống SHALL đặt hạn nộp = giá trị sớm hơn giữa (bắt đầu + thời lượng) và giờ đóng. (BR-10)
4. WHEN giáo viên lùi giờ đóng, THE Hệ thống SHALL tính lại hạn nộp, không vượt bắt đầu + thời lượng. (BR-10)
5. WHILE đang làm, THE Hệ thống SHALL đếm ngược theo giờ máy chủ, sai lệch tối đa 2 giây. (FR-21, BR-13, NFR-03)
6. WHEN học sinh chọn hoặc gõ, THE Hệ thống SHALL tự lưu trong dưới 1 giây khi có mạng. (FR-22, NFR-01)
7. WHILE mất mạng, THE Hệ thống SHALL cảnh báo "Mất kết nối" và gửi lại khi có mạng. (BR-16)
8. WHEN học sinh tải lại trang hoặc đổi máy, THE Hệ thống SHALL khôi phục đúng lượt, thứ tự và câu đã lưu. (FR-23)
9. WHEN bài được mở trên thiết bị thứ hai, THE Hệ thống SHALL khóa lưu ở thiết bị cũ và nêu lý do. (BR-15)
10. WHILE đang làm, THE Hệ thống SHALL không gửi đáp án đúng xuống trình duyệt. (NFR-04)
11. WHERE bật chống gian lận, THE Hệ thống SHALL ghi và cảnh báo mỗi lần rời màn hình, chặn sao chép. (FR-26, BR-17)
12. IF rời màn hình quá 3 lần, THEN THE Hệ thống SHALL tự nộp hoặc chỉ ghi nhận theo cài đặt. (BR-17)

### Yêu cầu 7: Nộp bài
**User story:** Là học sinh, tôi muốn bài luôn được ghi nhận khi kết thúc.
1. WHEN học sinh bấm nộp, THE Hệ thống SHALL hỏi xác nhận kèm số câu chưa làm và vẫn cho nộp. (FR-24, BR-26)
2. WHEN hết giờ hoặc đề đóng, THE Hệ thống SHALL tự nộp các câu đã lưu, kể cả khi trình duyệt đã đóng. (FR-25, BR-25)
3. IF câu trả lời đến sau hạn quá 30 giây, THEN THE Hệ thống SHALL từ chối. (BR-16)
4. IF tài khoản bị khóa khi đang làm, THEN THE Hệ thống SHALL ngừng lưu và tự nộp. (BR-27)
5. THE Hệ thống SHALL chuyển lượt làm một chiều: Đang làm → Đã nộp → Đã chấm.

## Spec 5 – Chấm điểm và kết quả

### Yêu cầu 8: Chấm điểm
**User story:** Là giáo viên, tôi muốn bài được chấm tự động.
1. WHEN bài được nộp, THE Hệ thống SHALL chấm tất cả các câu: đúng được trọn điểm, sai hoặc trống được 0. (FR-27, BR-18, BR-26)
2. THE Hệ thống SHALL tính tổng điểm trong khoảng 0–10, làm tròn theo bước đã chọn. (BR-19)

### Yêu cầu 9: Công bố, xem kết quả, thống kê
**User story:** Là giáo viên và học sinh, tôi muốn xem kết quả đúng thời điểm.
1. IF đề chưa đóng hoặc còn lượt chưa chấm xong, THEN THE Hệ thống SHALL chặn công bố. (FR-29, BR-23)
2. WHILE đề chưa công bố, THE Hệ thống SHALL ẩn điểm với học sinh. (BR-22)
3. WHERE bài tập bật xem điểm ngay, THE Hệ thống SHALL hiện điểm khi chấm xong. (BR-22)
4. THE Hệ thống SHALL cho xem lịch sử bài làm; đáp án chỉ hiện khi giáo viên bật. Bài kiểm tra: sau khi đóng và công bố. (FR-30, BR-22)
5. IF bài tập giới hạn số lần, THEN THE Hệ thống SHALL chỉ hiện đáp án khi hết lượt hoặc bài đã đóng. Bài tập không giới hạn số lần theo Yêu cầu 11. (BR-28, BR-35)
6. THE Hệ thống SHALL lấy điểm chính thức theo cài đặt: cao nhất, lần cuối hoặc trung bình. (BR-21)
7. THE Hệ thống SHALL thống kê số đã nộp, điểm trung bình, cao nhất, thấp nhất, phổ điểm, tỉ lệ đúng từng câu. (FR-31)
8. IF chưa ai nộp, THEN THE Hệ thống SHALL hiện "Chưa có bài nộp". (FR-31)
9. THE Hệ thống SHALL cho giáo viên xem từng bài làm và số lần rời màn hình. (FR-32)
10. WHERE có xuất Excel, THE Hệ thống SHALL xuất bảng điểm; với bài kiểm tra theo Yêu cầu 11. (FR-33, FR-39)
11. THE Hệ thống SHALL không bao giờ xóa lượt làm và câu trả lời. (BR-24)

### Yêu cầu 10: Tổng quan và học sinh của giáo viên
**User story:** Là giáo viên, tôi muốn xem tổng quan các đề của mình và quản lý học sinh mình dạy theo lớp.
1. WHEN giáo viên đăng nhập, THE Hệ thống SHALL mở trang tổng quan: số đề theo trạng thái, số lượt nộp, số lượt đang làm, số học sinh, điểm trung bình, tỉ lệ đạt, phổ điểm, hoạt động 14 ngày, đề sắp mở/đóng, đề chờ công bố, lượt nộp mới nhất. (FR-34)
2. THE Hệ thống SHALL cho giáo viên tạo, đổi tên, xóa lớp của mình và thêm học sinh vào lớp bằng tên đăng nhập (dán nhiều tên một lần). (FR-35)
3. IF tên đăng nhập không tồn tại, không phải học sinh hoặc đã có trong lớp, THEN THE Hệ thống SHALL bỏ qua tên đó và báo lại từng nhóm. (BR-32)
4. THE Hệ thống SHALL coi "học sinh của tôi" là học sinh trong các lớp của giáo viên cộng với học sinh đã làm đề của giáo viên đó. (BR-33)
5. THE Hệ thống SHALL cho giáo viên xem từng học sinh: lớp, số đề đã làm, điểm chính thức từng đề, lần nộp gần nhất, số lần bị nộp tự động vì rời màn hình; chỉ tính trên đề của chính giáo viên đó. (FR-36, BR-33, NFR-04)
6. WHEN giáo viên xóa lớp hoặc gỡ học sinh khỏi lớp, THE Hệ thống SHALL chỉ xóa danh sách lớp, không xóa tài khoản và bài làm. (BR-32, BR-24)

## Spec 6 – Bài tập và bài kiểm tra

### Yêu cầu 11: Phân biệt bài tập và bài kiểm tra
**User story:** Là giáo viên, tôi muốn tách bài tập cho học sinh luyện nhiều lần với bài kiểm tra làm một lần theo giờ, để mỗi loại có luật riêng và mỗi bài kiểm tra xong có sẵn file điểm.
1. THE Hệ thống SHALL gọi hai loại đề là "Bài tập" và "Bài kiểm tra" trên mọi màn hình và file xuất. (FR-37)
2. WHEN giáo viên xuất bản bài tập, THE Hệ thống SHALL mở bài ngay, không dùng giờ mở; giờ đóng là hạn chót, không bắt buộc. (BR-34)
3. THE Hệ thống SHALL cho học sinh làm bài tập nhiều lần: mặc định không giới hạn, giáo viên có thể đặt từ 1 đến 20 lần; điểm chính thức theo cách tính đã chọn, mặc định lần cao nhất. (FR-38, BR-21, BR-34)
4. WHERE bài tập không giới hạn số lần và giáo viên bật xem đáp án, THE Hệ thống SHALL hiện đáp án sau mỗi lượt đã chấm. (BR-35)
5. THE Hệ thống SHALL chỉ cho làm bài kiểm tra 1 lần, trong khung giờ mở và giờ đóng. (BR-11)
6. WHEN bài kiểm tra kết thúc (đã đóng hoặc đã công bố), THE Hệ thống SHALL cho giáo viên tải file báo cáo điểm và file thống kê điểm dạng Excel. (FR-39)
7. IF bài kiểm tra chưa kết thúc, THEN THE Hệ thống SHALL không xuất hai file và báo "Bài kiểm tra chưa kết thúc, chưa xuất được báo cáo". (BR-36)
8. WHERE đề là bài tập, THE Hệ thống SHALL cho tải hai file bất cứ lúc nào, số liệu tính đến lúc tải. (FR-39)
9. THE Hệ thống SHALL đưa vào file báo cáo điểm thông tin đề và mỗi học sinh đã nộp một dòng: tên đăng nhập, họ tên, lớp, số lượt, giờ nộp, lý do nộp, số lần rời màn hình, điểm chính thức, xếp loại. (FR-39)
10. THE Hệ thống SHALL đưa vào file thống kê điểm: số bài nộp, điểm trung bình, trung vị, độ lệch chuẩn, cao nhất, thấp nhất, tỉ lệ đạt (≥ 5), phổ điểm 10 khoảng, số học sinh theo xếp loại và tỉ lệ đúng từng câu. (FR-39)
11. WHEN hệ thống được nâng cấp, THE Hệ thống SHALL giữ nguyên đề và lượt làm cũ: đề cũ loại "kiểm tra" thành Bài tập, đề cũ loại "thi" thành Bài kiểm tra, số lần làm đã đặt giữ nguyên.

## Yêu cầu phi chức năng
1. THE Hệ thống SHALL chịu 100 học sinh đồng thời, lưu một câu dưới 1 giây. (NFR-01)
2. THE Hệ thống SHALL không mất câu đã lưu khi mất mạng, tải lại trang, khởi động lại máy chủ. (NFR-02)
3. THE Hệ thống SHALL giữ sai lệch đồng hồ tối đa 2 giây. (NFR-03)
4. THE Hệ thống SHALL băm mật khẩu và kiểm tra quyền ở mọi yêu cầu. (NFR-04)
5. THE Hệ thống SHALL chạy trên Chrome, Edge, Firefox, Safari và màn hình từ 360 px. (NFR-05)
6. THE Hệ thống SHALL có giao diện tiếng Việt, học sinh dùng được không cần hướng dẫn. (NFR-06)
7. THE Hệ thống SHALL ghi thời điểm bắt đầu, nộp và mỗi lần rời màn hình. (NFR-07)
