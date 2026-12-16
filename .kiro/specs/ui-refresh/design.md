# Design Document – Làm mới giao diện

## Overview
Chỉ sửa frontend. Phần lớn thay đổi nằm ở thành phần nền (`components/ui/*`, `Layout`, `PageHeader`) nên mọi trang được hưởng cùng lúc; vài trang được chỉnh riêng (đăng nhập, danh sách đề, làm bài, thẻ câu hỏi).

## Architecture
Chỉ frontend (React 19, Vite, Tailwind 4), không đổi API. Ba lớp: token trong `src/index.css` → thành phần nền `components/ui/*`, `components/Layout.tsx` → các trang trong `features/*`. Sửa lớp dưới thì mọi trang ở trên đổi theo.

### Design tokens (`src/index.css`, `@theme`)
| Token | Giá trị | Dùng cho |
|---|---|---|
| `--font-sans` | Be Vietnam Pro (gói `@fontsource/be-vietnam-pro`, 400/500/600/700) | toàn bộ chữ |
| `--color-primary` | `#4338ca` (indigo-700) | nút chính, mục đang chọn, phương án đã chọn |
| `--color-primary-foreground` | `#ffffff` | chữ trên nền chính |
| nền trang | `slate-50` có dải gradient nhạt ở đầu trang | `body` |
| bo góc | thẻ `rounded-xl`, nút và ô nhập `rounded-lg` | |
| bóng | `shadow-sm` + viền `slate-200/80` | thẻ |

Màu chính indigo-700 trên trắng có tương phản khoảng 8:1, đạt Requirement 1.3.

## Components and Interfaces
### Thành phần
- `Layout`: logo (ô vuông màu chính + biểu tượng `GraduationCap`), tên "Thi trực tuyến", nav dạng "pill", ô tài khoản có `Avatar` chữ cái đầu; màn hình hẹp hơn `lg` thì thu nav vào nút mở menu (Requirement 2.2).
- `PageHeader({title, description?, children})`: thêm dòng mô tả.
- `Empty({icon?, title?, children, action?})`: khung trống có biểu tượng và nút.
- `LevelBadge({levelId})`: NB xanh lam, TH xanh ngọc, VD cam, VDC đỏ hồng; tên lấy từ `LEVEL_LABEL` trong `lib/format.ts`.
- `StatCard`: ô số liệu có biểu tượng (dùng ở trang kết quả).
- `AuthShell`: khung hai cột cho đăng nhập và đăng ký (Requirement 3).
- `ExamListPage`: lưới thẻ, dải màu trạng thái bên trái (`EXAM_STATUS[status].accent`).
- `TakeExamPage`: thanh tiến độ, đồng hồ đổi màu theo ngưỡng, phương án dạng thẻ chọn.

## Data Models
Không thay đổi dữ liệu: không đổi schema Prisma, Neo4j hay kiểu dữ liệu API.

## Error Handling
Không thêm mã lỗi. Thông điệp lỗi vẫn lấy từ API và hiện bằng `Alert`; trang trống dùng `Empty`; khi đang tải hiện `Spinner` thay vì để trang trắng.

## Testing Strategy
- `tsc` và `vite build` sạch.
- Chạy lại kịch bản Playwright (học sinh vào thi, làm, tải lại trang, nộp; giáo viên mở danh sách, sửa đề, bốc ngẫu nhiên, xem kết quả) với nhãn nút giữ nguyên (Requirement 6) và chụp màn hình trước/sau.
- E2E backend không đổi.
