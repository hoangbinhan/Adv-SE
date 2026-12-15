import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { api, download, errorMessage } from '@/api/client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface ImportResult {
  imported: number;
  errors: { row: number; message: string }[];
}

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');
  const upload = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('file', file!);
      return api<ImportResult>('/questions/import', { method: 'POST', body: fd });
    },
    onSuccess: (r) => {
      setResult(r);
      qc.invalidateQueries({ queryKey: ['questions'] });
      qc.invalidateQueries({ queryKey: ['curriculum'] });
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const close = () => {
    setFile(null);
    setResult(null);
    setError('');
    onClose();
  };
  return (
    <Dialog open={open} onClose={close} title="Nhập câu hỏi từ Excel">
      <div className="flex flex-col gap-3 text-sm">
        <p>
          Dùng file mẫu: mỗi dòng một câu. Cột <b>Loại</b> là SC (một đáp án) hoặc TF (đúng/sai); cột <b>Đáp án</b> là A–D hoặc Đúng/Sai. Mã chương, bài, mức độ
          xem ở trang tính thứ hai của file mẫu.
        </p>
        <Button variant="outline" className="self-start" onClick={() => download('/questions/import/template', 'mau-nhap-cau-hoi.xlsx')}>
          <Download className="h-4 w-4" /> Tải file mẫu
        </Button>
        <Input type="file" accept=".xlsx" className="py-2" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); setError(''); }} />
        {error && <Alert kind="error">{error}</Alert>}
        {result && (
          <Alert kind={result.errors.length ? 'warning' : 'success'}>
            <p>Đã nhập {result.imported} câu{result.errors.length ? `, ${result.errors.length} dòng lỗi:` : '.'}</p>
            {result.errors.length > 0 && (
              <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-4">
                {result.errors.map((e) => <li key={e.row}>Dòng {e.row}: {e.message}</li>)}
              </ul>
            )}
          </Alert>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={close}>Đóng</Button>
          <Button disabled={!file} loading={upload.isPending} onClick={() => upload.mutate()}>Nhập câu hỏi</Button>
        </div>
      </div>
    </Dialog>
  );
}
