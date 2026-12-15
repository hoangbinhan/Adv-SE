import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, FileSpreadsheet, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, errorMessage } from '@/api/client';
import type { Question } from '@/api/types';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { PageHeader } from '@/components/ui/misc';
import { useToast } from '@/lib/toast';
import { ImportDialog } from './ImportDialog';
import { FilterBar, QuestionCard, QuestionList, useFilters } from './QuestionBrowser';
import { QuestionFormDialog } from './QuestionFormDialog';

export function QuestionBankPage() {
  const { f, setF, page, setPage } = useFilters();
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState<Question | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Question | null>(null);
  const [importing, setImporting] = useState(false);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['questions'] });
    qc.invalidateQueries({ queryKey: ['curriculum'] });
  };
  const clone = useMutation({
    mutationFn: (id: string) => api<Question>(`/questions/${id}/clone`, { method: 'POST' }),
    onSuccess: (q) => {
      refresh();
      toast('Đã nhân bản thành câu của bạn');
      setEditing(q);
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<{ removedFromExams: { title: string }[] }>(`/questions/${id}`, { method: 'DELETE' }),
    onSuccess: (r) => {
      refresh();
      setDeleting(null);
      toast(r.removedFromExams.length ? `Đã xóa câu hỏi và gỡ khỏi ${r.removedFromExams.length} đề nháp` : 'Đã xóa câu hỏi');
    },
    onError: (e) => {
      setDeleting(null);
      toast(errorMessage(e), 'error');
    },
  });

  return (
    <div>
      <PageHeader title="Ngân hàng câu hỏi" description="Câu của bạn và ngân hàng chung, lọc theo chương, bài và mức độ.">
        <Button variant="outline" onClick={() => setImporting(true)}>
          <FileSpreadsheet className="h-4 w-4" /> Nhập Excel
        </Button>
        <Button onClick={() => setEditing(null)}>
          <Plus className="h-4 w-4" /> Thêm câu hỏi
        </Button>
      </PageHeader>
      <div className="mb-4">
        <FilterBar f={f} setF={setF} />
      </div>
      <QuestionList
        f={f}
        page={page}
        setPage={setPage}
        render={(q) => (
          <QuestionCard
            key={q.id}
            q={q}
            actions={
              <>
                <Button size="sm" variant="ghost" onClick={() => clone.mutate(q.id)} loading={clone.isPending && clone.variables === q.id}>
                  <Copy className="h-4 w-4" /> Nhân bản
                </Button>
                {q.ownerId && (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(q)}>
                      <Pencil className="h-4 w-4" /> Sửa
                    </Button>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleting(q)}>
                      <Trash2 className="h-4 w-4" /> Xóa
                    </Button>
                  </>
                )}
              </>
            }
          />
        )}
      />
      <QuestionFormDialog open={editing !== undefined} question={editing} defaultTopicId={f.topicId} onClose={() => setEditing(undefined)} />
      <ImportDialog open={importing} onClose={() => setImporting(false)} />
      <ConfirmDialog
        open={!!deleting}
        title="Xóa câu hỏi?"
        confirmLabel="Xóa câu hỏi"
        destructive
        loading={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => remove.mutate(deleting!.id)}
      >
        Câu hỏi sẽ bị xóa khỏi ngân hàng và gỡ khỏi các đề còn Nháp. Câu đã nằm trong đề đã xuất bản thì không xóa được.
      </ConfirmDialog>
    </div>
  );
}
