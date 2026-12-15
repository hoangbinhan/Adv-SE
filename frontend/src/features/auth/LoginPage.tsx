import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '@/api/client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { homeFor, useAuth } from '@/lib/auth';

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <p className="mb-2 text-center text-sm font-semibold text-blue-800">Hệ thống thi trực tuyến</p>
        <h1 className="mb-4 text-center text-2xl font-semibold">{title}</h1>
        <Card>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  if (user) return <Navigate to={from ?? homeFor(user.role)} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await login(username, password);
      nav(from ?? homeFor(u.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Đăng nhập">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Tên đăng nhập">
          <Input autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </Field>
        <Field label="Mật khẩu">
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <Button type="submit" loading={loading}>
          Đăng nhập
        </Button>
        <p className="text-center text-sm text-slate-600">
          Học sinh chưa có tài khoản?{' '}
          <Link to="/register" className="font-medium text-blue-700 hover:underline">
            Đăng ký
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
