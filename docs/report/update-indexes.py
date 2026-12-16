"""Fill the table of contents, list of figures and list of tables with LibreOffice,
then save the result as .docx and .pdf.

Usage: python3 update-indexes.py input.docx output.docx output.pdf
"""
import os
import subprocess
import sys
import time

import uno
from com.sun.star.beans import PropertyValue


def prop(name, value):
    p = PropertyValue()
    p.Name, p.Value = name, value
    return p


def main(src, out_docx, out_pdf):
    port = 2002
    proc = subprocess.Popen([
        'soffice', '--headless', '--invisible', '--nologo', '--norestore',
        f'--accept=socket,host=127.0.0.1,port={port};urp;',
    ])
    try:
        local = uno.getComponentContext()
        resolver = local.ServiceManager.createInstanceWithContext('com.sun.star.bridge.UnoUrlResolver', local)
        ctx = None
        for _ in range(60):
            try:
                ctx = resolver.resolve(f'uno:socket,host=127.0.0.1,port={port};urp;StarOffice.ComponentContext')
                break
            except Exception:
                time.sleep(0.5)
        desktop = ctx.ServiceManager.createInstanceWithContext('com.sun.star.frame.Desktop', ctx)
        doc = desktop.loadComponentFromURL(uno.systemPathToFileUrl(os.path.abspath(src)), '_blank', 0, (prop('Hidden', True),))
        # Two passes: page numbers shift once the indexes have their real length.
        for _ in range(2):
            idx = doc.getDocumentIndexes()
            for i in range(idx.getCount()):
                idx.getByIndex(i).update()
            doc.getTextFields().refresh()
        doc.storeToURL(uno.systemPathToFileUrl(os.path.abspath(out_docx)), (prop('FilterName', 'MS Word 2007 XML'),))
        doc.storeToURL(uno.systemPathToFileUrl(os.path.abspath(out_pdf)), (prop('FilterName', 'writer_pdf_Export'),))
        doc.close(True)
    finally:
        try:
            desktop.terminate()
        except Exception:
            pass
        time.sleep(1)
        proc.terminate()


if __name__ == '__main__':
    main(*sys.argv[1:4])
