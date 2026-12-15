import { BookOpen, ClipboardList, GraduationCap, LogOut, Menu, UserCircle, Users } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ROLE_LABEL } from '@/lib/format';
import { Logo } from '@/components/Logo';
import { Avatar } from '@/components/ui/misc';
import { homeFor, useAuth } from '@/lib/auth';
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
            cn('flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors', isActive ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')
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
          cn('flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors', isActive ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')
        }
      >
        <UserCircle className="h-4 w-4" />
        Hồ sơ
      </NavLink>
    </>
  );
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <NavLink to={user ? homeFor(user.role) : '/'} aria-label="Trang chủ">
            <Logo />
          </NavLink>
          <nav className="ml-6 hidden flex-1 items-center gap-1 md:flex">{nav}</nav>
          <div className="ml-auto hidden items-center gap-2 md:flex">
            <span className="flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1 ring-1 ring-slate-200">
              <Avatar name={user?.fullName} />
              <span className="leading-tight">
                <span className="block max-w-40 truncate text-sm font-medium text-slate-800">{user?.fullName}</span>
                <span className="block text-xs text-slate-500">{user ? ROLE_LABEL[user.role] : ''}</span>
              </span>
            </span>
            <button type="button" onClick={logout} className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          </div>
          <button type="button" aria-label="Mở menu" className="ml-auto rounded-lg p-2 hover:bg-slate-100 md:hidden" onClick={() => setOpen((v) => !v)}>
            <Menu className="h-5 w-5" />
          </button>
        </div>
        {open && (
          <div className="flex flex-col gap-1 border-t border-slate-100 bg-white p-3 md:hidden">
            <div className="mb-2 flex items-center gap-2.5 px-3">
              <Avatar name={user?.fullName} />
              <span className="leading-tight">
                <span className="block text-sm font-medium">{user?.fullName}</span>
                <span className="block text-xs text-slate-500">{user ? ROLE_LABEL[user.role] : ''}</span>
              </span>
            </div>
            {nav}
            <button type="button" onClick={logout} className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-100">
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          </div>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
