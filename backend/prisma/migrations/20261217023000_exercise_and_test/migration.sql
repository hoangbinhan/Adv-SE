-- Bài tập / bài kiểm tra (spec exercise-and-test).
-- maxAttempts NULL = không giới hạn số lần (chỉ bài tập). Giá trị cũ giữ nguyên.
ALTER TABLE "Exam" ALTER COLUMN "maxAttempts" DROP NOT NULL;

-- BR-34: bài tập mở ngay khi xuất bản, nên bỏ giờ mở của bài tập còn Nháp.
-- Bài tập đã xuất bản không đổi để không đổi trạng thái đột ngột.
UPDATE "Exam" SET "openAt" = NULL WHERE "type" = 'QUIZ' AND "status" = 'DRAFT';
