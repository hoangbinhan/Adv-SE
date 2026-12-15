import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '@/api/client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/misc';
import { ROLE_LABEL } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';

export function ProfilePage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'name' | 'pw' | null>(null);

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    setBusy('name');
    setError('');
    try {
      await api('/me', { method: 'PATCH', body: { fullName } });
      await refresh();
      toast('Đã lưu họ tên');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const savePw = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return setError('Mật khẩu nhập lại không khớp');
    setBusy('pw');
    setError('');
    try {
      await api('/me', { method: 'PATCH', body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast('Đã đổi mật khẩu');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Hồ sơ cá nhân" description="Cập nhật họ tên và đổi mật khẩu." />
      {error && <Alert kind="error" className="mb-4">{error}</Alert>}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Thông tin</CardTitle>
          <p className="text-sm text-slate-500">
            {user?.username} · {user ? ROLE_LABEL[user.role] : ''}
          </p>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-3" onSubmit={saveName}>
            <Field label="Họ và tên">
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={100} />
            </Field>
            <Button type="submit" className="self-start" loading={busy === 'name'}>
              Lưu họ tên
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Đổi mật khẩu</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-3" onSubmit={savePw}>
            <Field label="Mật khẩu hiện tại">
              <Input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
            </Field>
            <Field label="Mật khẩu mới" hint="Ít nhất 6 ký tự">
              <Input type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={6} />
            </Field>
            <Field label="Nhập lại mật khẩu mới">
              <Input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
            </Field>
            <Button type="submit" className="self-start" loading={busy === 'pw'}>
              Đổi mật khẩu
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
