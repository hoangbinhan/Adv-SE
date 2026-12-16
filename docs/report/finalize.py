"""Last step of the report build: clean the LibreOffice round-trip output.

Usage: python3 finalize.py in.docx out.docx
- puts <w:sectPr> back at the end of <w:pPr> (schema order),
- turns on updateFields so Word refreshes page numbers on open,
- drops autoHyphenation added by LibreOffice,
- writes no folder entries into the zip.
"""
import re
import sys
import zipfile

src, dst = sys.argv[1], sys.argv[2]
zin = zipfile.ZipFile(src)
zout = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for it in zin.infolist():
    if it.filename.endswith('/'):
        continue
    d = zin.read(it.filename)
    if it.filename == 'word/document.xml':
        s = d.decode('utf-8')
        s = re.sub(r'<w:pPr>(<w:sectPr\b.*?</w:sectPr>)(.*?)</w:pPr>',
                   lambda m: '<w:pPr>' + m.group(2) + m.group(1) + '</w:pPr>', s, flags=re.S)
        d = s.encode('utf-8')
    elif it.filename == 'word/settings.xml':
        d = re.sub(rb'<w:updateFields [^>]*/>', b'', d)
        d = re.sub(rb'<w:autoHyphenation [^>]*/>', b'', d)
        d = d.replace(b'<w:compat>', b'<w:updateFields w:val="true"/><w:compat>', 1)
    zout.writestr(it, d)
zout.close()
print('wrote', dst)
