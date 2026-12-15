import { BookOpen, ClipboardList, GraduationCap, LogOut, Menu, UserCircle, Users } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ROLE_LABEL } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

const LINKS = {
  ADMIN: [{ to: '/admin/users', label: 'Tài khoản', icon: Users }],
  TEACHER: [
    { to: '/teacher/exams', label: 'Đề thi', icon: ClipboardList },
    { to: '/teacher/questions', label: 'Ngân hàng câu hỏi', icon: BookOpen },
  ],
  STUDENT: [
    { to: '/join', label: 'Vào thi', icon: GraduationCap },
    { to: '/me/results', label: 'Kết quả của tôi', icon: ClipboardList },
  ],
} as const;

export function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const links = user ? LINKS[user.role] : [];
  const nav = (
    <>
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn('flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium', isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-100')
          }
        >
          <l.icon className="h-4 w-4" />
          {l.label}
        </NavLink>
      ))}
      <NavLink
        to="/profile"
        onClick={() => setOpen(false)}
        className={({ isActive }) =>
          cn('flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium', isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-100')
        }
      >
        <UserCircle className="h-4 w-4" />
        Hồ sơ
      </NavLink>
    </>
  );
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <span className="font-semibold text-blue-800">Thi trực tuyến</span>
          <nav className="ml-4 hidden flex-1 items-center gap-1 md:flex">{nav}</nav>
          <div className="ml-auto hidden items-center gap-3 text-sm md:flex">
            <span className="text-slate-600">
              {user?.fullName} · {user ? ROLE_LABEL[user.role] : ''}
            </span>
            <button type="button" onClick={logout} className="flex min-h-10 items-center gap-1 rounded-md px-2 text-slate-600 hover:bg-slate-100">
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          </div>
          <button type="button" aria-label="Mở menu" className="ml-auto rounded-md p-2 hover:bg-slate-100 md:hidden" onClick={() => setOpen((v) => !v)}>
            <Menu className="h-5 w-5" />
          </button>
        </div>
        {open && (
          <div className="flex flex-col gap-1 border-t border-slate-100 p-3 md:hidden">
            <p className="px-3 pb-1 text-xs text-slate-500">
              {user?.fullName} · {user ? ROLE_LABEL[user.role] : ''}
            </p>
            {nav}
            <button type="button" onClick={logout} className="flex min-h-10 items-center gap-2 rounded-md px-3 text-sm text-slate-700 hover:bg-slate-100">
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          </div>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
