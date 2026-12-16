---
inclusion: fileMatch
fileMatchPattern: "frontend/src/**"
---

# Quy ước giao diện

- Toàn bộ chữ hiển thị bằng tiếng Việt, câu ngắn, động từ đứng đầu nút ("Vào thi", "Nộp bài", "Xuất bản").
- Mobile-first: bố cục một cột ở 360 px, lưới hai cột từ `md`. Nút bấm cao tối thiểu 40 px.
- Component nền trong `src/components/ui/` theo phong cách shadcn/ui: `Button`, `Input`, `Card`, `Badge`, `Dialog`, `Select`, `Table`, `Alert`.
- Ngày giờ hiển thị qua `formatVN()` (múi giờ Asia/Ho_Chi_Minh, định dạng `dd/MM/yyyy HH:mm`).
- Đồng hồ làm bài dùng `useServerClock()`; không dùng `Date.now()` trực tiếp trong trang làm bài.
- Trạng thái mạng: banner đỏ "Mất kết nối" khi offline hoặc lưu thất bại; hàng đợi lưu gửi lại tự động (BR-16).
- Màu trạng thái đề: Nháp xám, Chờ mở vàng, Đang mở xanh lá, Đã đóng xanh dương, Đã công bố tím.
- Font Be Vietnam Pro đóng gói sẵn (`@fontsource/be-vietnam-pro`), màu chính indigo-700 (`--color-primary`); không viết mã màu rời trong thành phần nền, dùng token trong `index.css` (xem spec `ui-refresh`).
- Mức độ câu hỏi luôn hiện bằng `LevelBadge` (tên đầy đủ, mỗi mức một màu), không hiện mã NB/TH/VD/VDC cho người dùng.
- Trang mới dùng `PageHeader` có dòng mô tả, danh sách rỗng dùng `Empty` có biểu tượng và nút hành động.
- Lưới luôn có cột gốc `grid-cols-1` (Tailwind sinh `minmax(0,1fr)`), cột co giãn viết `minmax(0,1fr)` thay cho `1fr`, để chữ `truncate` không đẩy trang tràn ngang trên điện thoại.
- Nút và nhãn ngắn không xuống dòng (`whitespace-nowrap` trong `Button`, thêm `shrink-0` khi nằm cạnh ô nhập). Thanh điều hướng hiện đủ từ `lg`, dưới `lg` dùng menu.
- Trước khi gộp, chạy rà giao diện ở 360, 768, 1024 và 1366 px: không trang nào được tràn ngang, không nút nào bị gãy chữ.
