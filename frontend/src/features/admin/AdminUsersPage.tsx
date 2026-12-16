import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Plus, Unlock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '@/api/client';
import type { Role, User } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { Empty, PageHeader, Spinner } from '@/components/ui/misc';
import { Table, Td, Th } from '@/components/ui/table';
import { formatVN, ROLE_LABEL } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

export function AdminUsersPage() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const [locking, setLocking] = useState<User | null>(null);
  const users = useQuery({
    queryKey: ['users', q, role],
    queryFn: () => api<User[]>(`/admin/users?q=${encodeURIComponent(q)}&role=${role}`),
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => api<User>(`/admin/users/${id}`, { method: 'PATCH', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
    onError: (e) => toast(errorMessage(e), 'error'),
  });

  return (
    <div>
      <PageHeader title="Quản lý tài khoản" description="Tạo tài khoản giáo viên, khóa hoặc mở khóa và đặt lại mật khẩu.">
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Tạo tài khoản giáo viên
        </Button>
      </PageHeader>
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_200px]">
        <Input placeholder="Tìm theo tên đăng nhập hoặc họ tên" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Mọi vai trò</option>
          <option value="ADMIN">Quản trị</option>
          <option value="TEACHER">Giáo viên</option>
          <option value="STUDENT">Học sinh</option>
        </Select>
      </div>
      <Card>
        {users.isLoading ? (
          <Spinner />
        ) : !users.data?.length ? (
          <div className="p-4"><Empty>Không có tài khoản phù hợp</Empty></div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Tên đăng nhập</Th>
                <Th>Họ tên</Th>
                <Th>Vai trò</Th>
                <Th>Trạng thái</Th>
                <Th>Ngày tạo</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {users.data.map((u) => (
                <tr key={u.id}>
                  <Td className="font-medium">{u.username}</Td>
                  <Td>{u.fullName}</Td>
                  <Td>
                    <Select
                      aria-label="Vai trò"
                      className="h-9 w-36"
                      value={u.role}
                      disabled={u.id === me?.id}
                      onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value as Role } }, { onSuccess: () => toast('Đã đổi vai trò') })}
                    >
                      {Object.entries(ROLE_LABEL).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </Select>
                  </Td>
                  <Td>{u.locked ? <Badge className="bg-red-100 text-red-700">Đã khóa</Badge> : <Badge className="bg-green-100 text-green-700">Hoạt động</Badge>}</Td>
                  <Td className="whitespace-nowrap">{formatVN(u.createdAt)}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" onClick={() => setResetting(u)}>Đặt lại mật khẩu</Button>
                      {u.id !== me?.id && (
                        <Button
                          size="sm"
                          variant={u.locked ? 'outline' : 'destructive'}
                          onClick={() => (u.locked ? update.mutate({ id: u.id, body: { locked: false } }, { onSuccess: () => toast('Đã mở khóa') }) : setLocking(u))}
                        >
                          {u.locked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                          {u.locked ? 'Mở khóa' : 'Khóa'}
                        </Button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <CreateUserDialog open={creating} onClose={() => setCreating(false)} />
      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />
      <ConfirmDialog
        open={!!locking}
        title="Khóa tài khoản?"
        confirmLabel="Khóa tài khoản"
        destructive
        loading={update.isPending}
        onClose={() => setLocking(null)}
        onConfirm={() =>
          update.mutate({ id: locking!.id, body: { locked: true } }, { onSuccess: () => { toast('Đã khóa tài khoản'); setLocking(null); } })
        }
      >
        <p><b>{locking?.fullName}</b> sẽ không đăng nhập được. Nếu đang làm bài, bài sẽ được nộp ngay.</p>
      </ConfirmDialog>
    </div>
  );
}

function CreateUserDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState({ username: '', fullName: '', password: '', role: 'TEACHER' });
  const [error, setError] = useState('');
  const create = useMutation({
    mutationFn: () => api('/admin/users', { method: 'POST', body: form }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      toast('Đã tạo tài khoản');
      setForm({ username: '', fullName: '', password: '', role: 'TEACHER' });
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    create.mutate();
  };
  return (
    <Dialog open={open} onClose={onClose} title="Tạo tài khoản">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Họ và tên"><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></Field>
        <Field label="Tên đăng nhập"><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required pattern="[A-Za-z0-9_.]{3,32}" /></Field>
        <Field label="Mật khẩu" hint="Ít nhất 6 ký tự"><Input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} /></Field>
        <Field label="Vai trò">
          <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="TEACHER">Giáo viên</option>
            <option value="STUDENT">Học sinh</option>
            <option value="ADMIN">Quản trị</option>
          </Select>
        </Field>
        <Button type="submit" loading={create.isPending}>Tạo tài khoản</Button>
      </form>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onClose }: { user: User | null; onClose: () => void }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const reset = useMutation({
    mutationFn: () => api(`/admin/users/${user!.id}`, { method: 'PATCH', body: { password } }),
    onSuccess: () => {
      toast('Đã đặt lại mật khẩu');
      setPassword('');
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });
  return (
    <Dialog open={!!user} onClose={onClose} title={`Đặt lại mật khẩu cho ${user?.username ?? ''}`}>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); setError(''); reset.mutate(); }}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Mật khẩu mới" hint="Ít nhất 6 ký tự"><Input value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /></Field>
        <Button type="submit" loading={reset.isPending}>Lưu mật khẩu</Button>
      </form>
    </Dialog>
  );
}
