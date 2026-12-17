export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';
export type ExamStatus = 'DRAFT' | 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'PUBLISHED';
export type QuestionType = 'SINGLE_CHOICE' | 'TRUE_FALSE';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  locked?: boolean;
  createdAt?: string;
}

export interface Level {
  id: string;
  name: string;
  order: number;
}
export interface Lesson {
  id: string;
  name: string;
  order: number;
  questionCount: number;
}
export interface Topic {
  id: string;
  name: string;
  order: number;
  orientation: string | null;
  gradeName: string | null;
  questionCount: number;
  lessons: Lesson[];
}
export interface Curriculum {
  levels: Level[];
  subjects: { id: string; name: string; topics: Topic[] }[];
}

export interface Option {
  id: string;
  code?: string;
  content: string;
  isCorrect?: boolean;
}
export interface Question {
  id: string;
  type: QuestionType;
  content: string;
  subjectId: string | null;
  topicId: string | null;
  lessonId: string | null;
  levelId: string | null;
  ownerId: string | null;
  source: string | null;
  options: Option[];
  usage?: { id: string; title: string; status: ExamStatus }[];
}

export interface Exam {
  id: string;
  title: string;
  type: 'EXAM' | 'QUIZ';
  durationMinutes: number;
  openAt: string | null;
  closeAt: string | null;
  maxAttempts: number | null; // null = không giới hạn (bài tập)
  scoringMethod: 'HIGHEST' | 'LATEST' | 'AVERAGE';
  roundingStep: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showAnswers: boolean;
  showScoreImmediately: boolean;
  antiCheat: boolean;
  antiCheatAction: 'AUTO_SUBMIT' | 'LOG_ONLY';
  status: ExamStatus;
  archived: boolean;
  code: string | null;
  publishedAt: string | null;
  updatedAt: string;
  _count?: { questions: number; attempts: number };
}

export interface ExamQuestionItem {
  id: string;
  questionId: string;
  position: number;
  points: number;
  missing: boolean;
  content: string | null;
  type: QuestionType | null;
  levelId: string | null;
  topicId: string | null;
  options: Option[];
}

export interface ExamDetail extends Exam {
  attemptCount: number;
  totalPoints: number;
  questions: ExamQuestionItem[];
}

export interface JoinInfo {
  examId: string;
  code: string;
  title: string;
  type: 'EXAM' | 'QUIZ';
  durationMinutes: number;
  effectiveMinutes: number;
  late: boolean;
  closeAt: string | null;
  questionCount: number;
  maxAttempts: number | null; // null = không giới hạn (bài tập)
  attemptsLeft: number | null;
  antiCheat: boolean;
  resume: boolean;
  attemptId: string | null;
}

export interface PaperQuestion {
  number: number;
  examQuestionId: string;
  type: QuestionType;
  content: string;
  points: number;
  options: Option[];
  selectedOptionId: string | null;
  flagged: boolean;
}

export interface Paper {
  attemptId: string;
  examTitle: string;
  examType: 'EXAM' | 'QUIZ';
  antiCheat: boolean;
  antiCheatAction: 'AUTO_SUBMIT' | 'LOG_ONLY';
  blurLimit: number;
  blurCount: number;
  startedAt: string;
  deadlineAt: string;
  serverNow: string;
  sessionToken: string;
  questions: PaperQuestion[];
}

export interface ResultQuestion {
  number: number;
  examQuestionId: string;
  type: QuestionType;
  content: string;
  points: number;
  selectedOptionId: string | null;
  isCorrect: boolean | null;
  pointsAwarded: number | null;
  options: Option[];
}

export interface AttemptResult {
  showScore: boolean;
  showAnswers: boolean;
  attemptId: string;
  examId: string;
  examTitle: string;
  attemptNo: number;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  submitReason: string | null;
  score: number | null;
  rawScore: number | null;
  questions: ResultQuestion[];
}

export interface MyExamResult {
  examId: string;
  title: string;
  type: 'EXAM' | 'QUIZ';
  status: ExamStatus;
  scoringMethod: string;
  officialScore: number | null;
  attempts: {
    attemptId: string;
    attemptNo: number;
    status: string;
    startedAt: string;
    submittedAt: string | null;
    submitReason: string | null;
    score: number | null;
    scoreVisible: boolean;
  }[];
}

export interface ExamStats {
  empty: boolean;
  submitted: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  histogram: number[];
  questions: { examQuestionId: string; position: number; content: string | null; levelId: string | null; correct: number; total: number; rate: number /* percent, one decimal */ }[];
}

export interface AttemptRow {
  attemptId: string;
  student: { id: string; username: string; fullName: string };
  attemptNo: number;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  submitReason: string | null;
  score: number | null;
  blurCount: number;
}

export interface TeacherDashboard {
  totals: { exams: number; byStatus: Record<string, number>; submitted: number; inProgress: number; students: number; antiCheat: number };
  scores: { graded: number; average: number | null; passRate: number | null; histogram: number[] };
  activity: { date: string; count: number }[];
  upcoming: { id: string; title: string; status: string; code: string | null; at: string; kind: 'OPENS' | 'CLOSES' }[];
  awaitingResults: { id: string; title: string; closedAt: string | null }[];
  topExams: { id: string; title: string; status: string; submitted: number; average: number | null }[];
  recent: { attemptId: string; examId: string; examTitle: string; studentName: string; submittedAt: string; submitReason: string | null; score: number | null }[];
  classes: number;
}

export interface Classroom {
  id: string;
  name: string;
  description: string | null;
  memberCount: number;
}

export interface StudentRow {
  id: string;
  username: string;
  fullName: string;
  locked: boolean;
  classes: { id: string; name: string }[];
  examsTaken: number;
  submitted: number;
  average: number | null;
  lastSubmittedAt: string | null;
  antiCheat: number;
}

export interface StudentDetail {
  student: { id: string; username: string; fullName: string; locked: boolean };
  classes: { id: string; name: string }[];
  exams: { examId: string; title: string; status: string; attempts: number; submitted: number; official: number | null; lastSubmittedAt: string | null; antiCheat: number }[];
}

export interface AddMembersResult {
  added: string[];
  notFound: string[];
  notStudent: string[];
  already: string[];
}
