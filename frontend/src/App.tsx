import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { Role } from '@/api/types';
import { Layout } from '@/components/Layout';
import { Spinner } from '@/components/ui/misc';
import { AdminUsersPage } from '@/features/admin/AdminUsersPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProfilePage } from '@/features/auth/ProfilePage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { AttemptResultPage } from '@/features/student/AttemptResultPage';
import { JoinPage } from '@/features/student/JoinPage';
import { MyResultsPage } from '@/features/student/MyResultsPage';
import { TakeExamPage } from '@/features/student/TakeExamPage';
import { DashboardPage } from '@/features/teacher/DashboardPage';
import { ExamEditorPage } from '@/features/teacher/ExamEditorPage';
import { ExamListPage } from '@/features/teacher/ExamListPage';
import { ExamResultsPage } from '@/features/teacher/ExamResultsPage';
import { QuestionBankPage } from '@/features/teacher/QuestionBankPage';
import { StudentsPage } from '@/features/teacher/StudentsPage';
import { homeFor, useAuth } from '@/lib/auth';

/** Only shows the page to a signed-in user with one of the roles (the API checks again on every call). */
function Protected({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}

function Home() {
  const { user, ready } = useAuth();
  if (!ready) return <Spinner />;
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<Home />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin/users" element={<Protected roles={['ADMIN']}><AdminUsersPage /></Protected>} />
        <Route path="/teacher" element={<Protected roles={['TEACHER']}><DashboardPage /></Protected>} />
        <Route path="/teacher/students" element={<Protected roles={['TEACHER']}><StudentsPage /></Protected>} />
        <Route path="/teacher/exams" element={<Protected roles={['TEACHER']}><ExamListPage /></Protected>} />
        <Route path="/teacher/exams/:id" element={<Protected roles={['TEACHER']}><ExamEditorPage /></Protected>} />
        <Route path="/teacher/exams/:id/results" element={<Protected roles={['TEACHER']}><ExamResultsPage /></Protected>} />
        <Route path="/teacher/questions" element={<Protected roles={['TEACHER']}><QuestionBankPage /></Protected>} />
        <Route path="/join" element={<Protected roles={['STUDENT']}><JoinPage /></Protected>} />
        <Route path="/attempts/:id" element={<Protected roles={['STUDENT']}><TakeExamPage /></Protected>} />
        <Route path="/me/results" element={<Protected roles={['STUDENT']}><MyResultsPage /></Protected>} />
        <Route path="/me/attempts/:id" element={<Protected roles={['STUDENT']}><AttemptResultPage /></Protected>} />
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  );
}
