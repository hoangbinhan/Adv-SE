# Báo cáo tiểu luận

Kết quả: `bao-cao-tieu-luan.docx` và `bao-cao-tieu-luan.pdf`.

Dựng lại (cần Node, LibreOffice, Python 3; sơ đồ cần PlantUML + Graphviz):

```bash
cd docs/report
# 1. Sơ đồ (chỉ khi sửa tệp .puml)
java -jar plantuml.jar -tpng diagrams/*.puml
# 2. Dựng docx từ nội dung trong content-*.js
node build-report.js /tmp/r1.docx
# 3. Cập nhật mục lục, danh mục hình/bảng bằng LibreOffice
python3 update-indexes.py /tmp/r1.docx /tmp/r2.docx /tmp/r2.pdf
# 4. Làm sạch tệp và xuất PDF
python3 finalize.py /tmp/r2.docx bao-cao-tieu-luan.docx
soffice --headless --convert-to pdf bao-cao-tieu-luan.docx
```

Khi mở bằng Word, chọn "Yes" để cập nhật trường (số trang trong mục lục).
