# Chữ dính liền: các chỗ cần duyệt tay

Script `neo4j/tools/fix_glued_words.py` không tự sửa các từ dưới đây vì không chắc cách tách. Sửa tay trong `neo4j/seed/question-bank.cypher` (số dòng ở cột đầu) nếu cần.

- dòng 443 (Question.noi_dung): `xuลงdòng`: có chữ của bảng chữ cái khác (lỗi gốc của dữ liệu)
  > Thẻ HTML nào được sử dụng để ngắt dòng (xuลงdòng) trong đoạn văn bản?
- dòng 501 (Question.noi_dung): `cờ围`: có chữ của bảng chữ cái khác (lỗi gốc của dữ liệu)
  > Sự kiện năm 2016 gây chấn động giới công nghệ khi chương trình AlphaGo của Google DeepMind đánh bại đại kiện tướng cờ围(cờ thế giới nào)?
