import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from '@/api/client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { homeFor, useAuth } from '@/lib/auth';
import { AuthShell } from './LoginPage';

export function RegisterPage() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ username: '', fullName: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('Mật khẩu nhập lại không khớp');
    setError('');
    setLoading(true);
    try {
      await register({ username: form.username, fullName: form.fullName, password: form.password });
      nav('/join', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Đăng ký học sinh" subtitle="Tạo tài khoản để vào thi bằng mã đề giáo viên gửi.">
      <form className="flex flex-col gap-4" onSubmit={submit}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Họ và tên">
          <Input autoFocus value={form.fullName} onChange={set('fullName')} required maxLength={100} />
        </Field>
        <Field label="Tên đăng nhập" hint="3–32 ký tự: chữ, số, dấu chấm, gạch dưới">
          <Input autoComplete="username" value={form.username} onChange={set('username')} required pattern="[A-Za-z0-9_.]{3,32}" />
        </Field>
        <Field label="Mật khẩu" hint="Ít nhất 6 ký tự">
          <Input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required minLength={6} />
        </Field>
        <Field label="Nhập lại mật khẩu">
          <Input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
        </Field>
        <Button type="submit" size="lg" loading={loading}>
          Tạo tài khoản
        </Button>
        <p className="text-center text-sm text-slate-600">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-medium text-indigo-700 hover:underline">
            Đăng nhập
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
