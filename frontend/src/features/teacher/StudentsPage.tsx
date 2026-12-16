import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, GraduationCap, Pencil, Plus, Search, Trash2, UserMinus, UserPlus, Users } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '@/api/client';
import type { AddMembersResult, Classroom, StudentDetail, StudentRow } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Avatar, Empty, PageHeader, Spinner } from '@/components/ui/misc';
import { Table, Td, Th } from '@/components/ui/table';
import { formatScore, formatVN } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { cn } from '@/lib/utils';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export function StudentsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [classId, setClassId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Classroom | 'new' | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Classroom | null>(null);
  const [removing, setRemoving] = useState<StudentRow | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);

  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api<Classroom[]>('/teacher/classes') });
  const students = useQuery({
    queryKey: ['students', classId],
    queryFn: () => api<StudentRow[]>(`/teacher/students${classId ? `?classId=${classId}` : ''}`),
  });
  const current = classes.data?.find((c) => c.id === classId) ?? null;
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['classes'] });
    qc.invalidateQueries({ queryKey: ['students'] });
    qc.invalidateQueries({ queryKey: ['teacher-dashboard'] });
  };

  const del = useMutation({
    mutationFn: (id: string) => api(`/teacher/classes/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast('Đã xóa lớp');
      setDeleting(null);
      setClassId('');
      refresh();
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const remove = useMutation({
    mutationFn: (s: StudentRow) => api(`/teacher/classes/${classId}/members/${s.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast('Đã bỏ học sinh khỏi lớp');
      setRemoving(null);
      refresh();
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });

  const rows = useMemo(() => {
    const q = norm(search.trim());
    return (students.data ?? []).filter((s) => !q || norm(`${s.fullName} ${s.username}`).includes(q));
  }, [students.data, search]);

  return (
    <div>
      <PageHeader title="Học sinh" description="Học sinh trong các lớp của bạn và những người đã làm đề của bạn.">
        <Button variant="outline" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Tạo lớp</Button>
        {current && <Button onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" /> Thêm học sinh</Button>}
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Lớp" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          <ClassButton active={!classId} onClick={() => setClassId('')} icon={Users} label="Tất cả học sinh" />
          {classes.data?.map((c) => (
            <ClassButton key={c.id} active={classId === c.id} onClick={() => setClassId(c.id)} icon={GraduationCap} label={c.name} count={c.memberCount} />
          ))}
          {classes.data && !classes.data.length && (
            <p className="hidden px-3 py-2 text-sm text-slate-500 lg:block">Chưa có lớp. Tạo lớp để gom học sinh lại theo nhóm.</p>
          )}
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          {current && (
            <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{current.name}</h2>
                <p className="text-sm text-slate-500">{current.description || `${current.memberCount} học sinh`}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing(current)}><Pencil className="h-4 w-4" /> Sửa lớp</Button>
                <Button variant="ghost" size="sm" className="text-rose-700 hover:bg-rose-50" onClick={() => setDeleting(current)}><Trash2 className="h-4 w-4" /> Xóa lớp</Button>
              </div>
            </Card>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input aria-label="Tìm học sinh" className="pl-9" placeholder="Tìm theo tên hoặc tên đăng nhập" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {students.isLoading ? (
            <Spinner />
          ) : !rows.length ? (
            <Empty
              icon={Users}
              title={search ? 'Không tìm thấy học sinh' : current ? 'Lớp chưa có học sinh' : 'Chưa có học sinh'}
              action={current && !search ? <Button onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" /> Thêm học sinh</Button> : undefined}
            >
              {!search && !current && 'Học sinh hiện ở đây khi bạn thêm họ vào lớp hoặc khi họ làm đề của bạn.'}
            </Empty>
          ) : (
            <>
              <Card className="hidden overflow-hidden md:block">
                <Table>
                  <thead>
                    <tr>
                      <Th>Học sinh</Th>
                      <Th>Lớp</Th>
                      <Th className="text-right">Đề đã làm</Th>
                      <Th className="text-right">Điểm TB</Th>
                      <Th>Nộp gần nhất</Th>
                      <Th><span className="sr-only">Thao tác</span></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((s) => (
                      <tr key={s.id} className="cursor-pointer hover:bg-slate-50/80" onClick={() => setViewing(s.id)}>
                        <Td>
                          <div className="flex items-center gap-3">
                            <Avatar name={s.fullName} className="h-8 w-8 text-xs" />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900">{s.fullName}</p>
                              <p className="text-xs text-slate-500">{s.username}{s.locked ? ' · đã khóa' : ''}</p>
                            </div>
                          </div>
                        </Td>
                        <Td><ClassTags classes={s.classes} /></Td>
                        <Td className="text-right">{s.examsTaken}</Td>
                        <Td className="text-right font-semibold">{formatScore(s.average)}</Td>
                        <Td className="whitespace-nowrap text-slate-600">
                          {s.lastSubmittedAt ? formatVN(s.lastSubmittedAt) : '—'}
                          {s.antiCheat > 0 && <AntiCheat n={s.antiCheat} />}
                        </Td>
                        <Td className="text-right">
                          {current && (
                            <Button variant="ghost" size="sm" aria-label={`Bỏ ${s.fullName} khỏi lớp`} onClick={(e) => { e.stopPropagation(); setRemoving(s); }}>
                              <UserMinus className="h-4 w-4" />
                            </Button>
                          )}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>

              <ul className="flex flex-col gap-2 md:hidden">
                {rows.map((s) => (
                  <li key={s.id}>
                    <Card className="flex items-start gap-3 p-3">
                      <button type="button" className="flex min-w-0 flex-1 items-start gap-3 text-left" onClick={() => setViewing(s.id)}>
                        <Avatar name={s.fullName} className="h-9 w-9 text-xs" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{s.fullName}</span>
                          <span className="block text-xs text-slate-500">{s.username} · {s.examsTaken} đề · TB {formatScore(s.average)}</span>
                          <span className="mt-1 block"><ClassTags classes={s.classes} /></span>
                        </span>
                      </button>
                      {current && (
                        <Button variant="ghost" size="icon" aria-label={`Bỏ ${s.fullName} khỏi lớp`} onClick={() => setRemoving(s)}>
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      )}
                    </Card>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-slate-500">{rows.length} học sinh. Điểm chỉ tính trên các đề của bạn.</p>
            </>
          )}
        </div>
      </div>

      <ClassDialog
        target={editing}
        onClose={() => setEditing(null)}
        onSaved={(c) => {
          setEditing(null);
          refresh();
          setClassId(c.id);
        }}
      />
      {current && <AddMembersDialog open={adding} classroom={current} onClose={() => setAdding(false)} onDone={refresh} />}
      <StudentDialog id={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={!!deleting}
        title="Xóa lớp?"
        confirmLabel="Xóa lớp"
        destructive
        loading={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      >
        Lớp <b>{deleting?.name}</b> sẽ bị xóa. Tài khoản học sinh và bài làm của họ vẫn giữ nguyên.
      </ConfirmDialog>
      <ConfirmDialog
        open={!!removing}
        title="Bỏ học sinh khỏi lớp?"
        confirmLabel="Bỏ khỏi lớp"
        destructive
        loading={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing)}
        onClose={() => setRemoving(null)}
      >
        <b>{removing?.fullName}</b> sẽ không còn trong lớp {current?.name}. Bài làm của học sinh vẫn giữ nguyên.
      </ConfirmDialog>
    </div>
  );
}

function ClassButton({ active, onClick, icon: Icon, label, count }: { active: boolean; onClick: () => void; icon: typeof Users; label: string; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition-colors lg:w-full lg:rounded-lg lg:border-transparent lg:py-2',
        active ? 'border-indigo-200 bg-indigo-50 font-medium text-indigo-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:bg-transparent',
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate lg:flex-1 lg:text-left">{label}</span>
      {count !== undefined && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{count}</span>}
    </button>
  );
}

const ClassTags = ({ classes }: { classes: { id: string; name: string }[] }) =>
  classes.length ? (
    <span className="flex flex-wrap gap-1">
      {classes.map((c) => <Badge key={c.id} className="bg-slate-100 text-slate-700">{c.name}</Badge>)}
    </span>
  ) : (
    <span className="text-xs text-slate-400">Chưa vào lớp</span>
  );

const AntiCheat = ({ n }: { n: number }) => (
  <span className="inline-flex items-center gap-1 text-xs text-rose-700 [td_&]:ml-2" title="Số lượt bị nộp tự động vì rời màn hình">
    <AlertTriangle className="h-3.5 w-3.5" /> {n}
  </span>
);

function ClassDialog({ target, onClose, onSaved }: { target: Classroom | 'new' | null; onClose: () => void; onSaved: (c: Classroom) => void }) {
  const toast = useToast();
  const isNew = target === 'new';
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  const [openedFor, setOpenedFor] = useState<typeof target>(null);
  if (target !== openedFor) {
    setOpenedFor(target);
    setError('');
    setForm(target && target !== 'new' ? { name: target.name, description: target.description ?? '' } : { name: '', description: '' });
  }
  const save = useMutation({
    mutationFn: () =>
      isNew
        ? api<Classroom>('/teacher/classes', { method: 'POST', body: form })
        : api<Classroom>(`/teacher/classes/${(target as Classroom).id}`, { method: 'PATCH', body: form }),
    onSuccess: (c) => {
      toast(isNew ? 'Đã tạo lớp' : 'Đã lưu lớp');
      onSaved(c);
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    save.mutate();
  };
  return (
    <Dialog
      open={!!target}
      onClose={onClose}
      title={isNew ? 'Tạo lớp' : 'Sửa lớp'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button type="submit" form="class-form" loading={save.isPending}>{isNew ? 'Tạo lớp' : 'Lưu'}</Button>
        </>
      }
    >
      <form id="class-form" className="flex flex-col gap-3" onSubmit={submit}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Tên lớp">
          <Input required maxLength={100} autoFocus placeholder="Ví dụ: 12A1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Ghi chú" hint="Không bắt buộc">
          <Textarea rows={2} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
      </form>
    </Dialog>
  );
}

function AddMembersDialog({ open, classroom, onClose, onDone }: { open: boolean; classroom: Classroom; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<AddMembersResult | null>(null);
  const usernames = text.split(/[\s,;]+/).filter(Boolean);
  const add = useMutation({
    mutationFn: () => api<AddMembersResult>(`/teacher/classes/${classroom.id}/members`, { method: 'POST', body: { usernames } }),
    onSuccess: (r) => {
      setResult(r);
      if (r.added.length) onDone();
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const close = () => {
    setText('');
    setError('');
    setResult(null);
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      title={`Thêm học sinh vào ${classroom.name}`}
      footer={
        result ? (
          <>
            <Button variant="outline" onClick={() => { setResult(null); setText(''); }}>Thêm tiếp</Button>
            <Button onClick={close}>Xong</Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={close}>Hủy</Button>
            <Button type="submit" form="members-form" loading={add.isPending} disabled={!usernames.length}>
              Thêm{usernames.length ? ` ${usernames.length}` : ''} học sinh
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="flex flex-col gap-3 text-sm">
          <ResultGroup tone="positive" title="Đã thêm" names={result.added} />
          <ResultGroup tone="neutral" title="Đã có trong lớp" names={result.already} />
          <ResultGroup tone="negative" title="Không có tài khoản" names={result.notFound} />
          <ResultGroup tone="negative" title="Không phải tài khoản học sinh" names={result.notStudent} />
        </div>
      ) : (
        <form
          id="members-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setError('');
            add.mutate();
          }}
        >
          {error && <Alert kind="error">{error}</Alert>}
          <Field label="Tên đăng nhập" hint="Dán danh sách, mỗi tên một dòng hoặc cách nhau bằng dấu phẩy.">
            <Textarea rows={6} autoFocus placeholder={'hs01\nhs02\nhs03'} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <p className="text-xs text-slate-500">Học sinh cần có tài khoản trước: tự đăng ký, hoặc nhờ quản trị tạo.</p>
        </form>
      )}
    </Dialog>
  );
}

function ResultGroup({ title, names, tone }: { title: string; names: string[]; tone: 'positive' | 'neutral' | 'negative' }) {
  if (!names.length) return null;
  const color = tone === 'positive' ? 'text-emerald-700' : tone === 'negative' ? 'text-rose-700' : 'text-slate-600';
  return (
    <div>
      <p className={cn('font-medium', color)}>{title} ({names.length})</p>
      <p className="mt-1 break-words text-slate-600">{names.join(', ')}</p>
    </div>
  );
}

function StudentDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const q = useQuery({ queryKey: ['student', id], queryFn: () => api<StudentDetail>(`/teacher/students/${id}`), enabled: !!id });
  const d = q.data;
  return (
    <Dialog open={!!id} onClose={onClose} title={d?.student.fullName ?? 'Học sinh'} className="sm:max-w-2xl">
      {!d ? (
        q.isError ? <Alert kind="error">{errorMessage(q.error)}</Alert> : <Spinner />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar name={d.student.fullName} className="h-11 w-11" />
            <div className="min-w-0">
              <p className="text-sm text-slate-500">{d.student.username}{d.student.locked ? ' · tài khoản đã khóa' : ''}</p>
              <div className="mt-1"><ClassTags classes={d.classes} /></div>
            </div>
          </div>
          {d.exams.length ? (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {d.exams.map((e) => (
                <li key={e.examId}>
                  <Link to={`/teacher/exams/${e.examId}/results`} onClick={onClose} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{e.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <StatusBadge status={e.status} />
                        <span>{e.submitted}/{e.attempts} lượt đã nộp · {e.lastSubmittedAt ? formatVN(e.lastSubmittedAt) : 'chưa nộp'}</span>
                        {e.antiCheat > 0 && <AntiCheat n={e.antiCheat} />}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-lg leading-tight font-semibold">{formatScore(e.official)}</span>
                      <span className="text-[11px] text-slate-500">điểm</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">Học sinh chưa làm đề nào của bạn.</p>
          )}
          <p className="text-xs text-slate-500">Điểm là điểm chính thức theo cách tính điểm của từng đề. Chỉ hiện các đề của bạn.</p>
        </div>
      )}
    </Dialog>
  );
}
