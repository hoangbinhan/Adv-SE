import { BarChart3, ClipboardCheck, Timer } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '@/api/client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Logo } from '@/components/Logo';
import { homeFor, useAuth } from '@/lib/auth';

const POINTS = [
  { icon: ClipboardCheck, title: 'Tạo đề nhanh', text: 'Chọn câu từ ngân hàng hoặc bốc ngẫu nhiên theo mức độ.' },
  { icon: Timer, title: 'Làm bài an toàn', text: 'Tự lưu từng câu, đồng hồ theo máy chủ, tự nộp khi hết giờ.' },
  { icon: BarChart3, title: 'Chấm điểm tự động', text: 'Xem điểm, phổ điểm và tỉ lệ đúng từng câu ngay sau khi nộp.' },
];

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-12 text-white lg:flex lg:flex-col">
        <div aria-hidden className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />
        <Logo light />
        <div className="relative mt-auto mb-auto max-w-md">
          <h2 className="text-3xl leading-tight font-bold tracking-tight">Thi và kiểm tra trực tuyến, gọn trong một nơi</h2>
          <p className="mt-3 text-indigo-100">Dành cho giáo viên ra đề và học sinh làm bài trên mọi thiết bị.</p>
          <ul className="mt-10 flex flex-col gap-5">
            {POINTS.map((p) => (
              <li key={p.title} className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                  <p.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">{p.title}</span>
                  <span className="block text-sm text-indigo-100">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-indigo-200">Đồ án Công nghệ phần mềm nâng cao · SDD with Kiro</p>
      </aside>
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Logo className="mb-8 lg:hidden" />
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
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
    <AuthShell title="Đăng nhập" subtitle="Chào mừng bạn quay lại. Nhập tài khoản để tiếp tục.">
      <form className="flex flex-col gap-4" onSubmit={submit}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Tên đăng nhập">
          <Input autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </Field>
        <Field label="Mật khẩu">
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <Button type="submit" size="lg" loading={loading}>
          Đăng nhập
        </Button>
        <p className="text-center text-sm text-slate-600">
          Học sinh chưa có tài khoản?{' '}
          <Link to="/register" className="font-medium text-indigo-700 hover:underline">
            Đăng ký
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
