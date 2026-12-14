export type ThemeMode = 'light' | 'dark';

export type AppView =
  | 'dashboard'
  | 'sessions'
  | 'analytics'
  | 'attendance'
  | 'focus'
  | 'ai';

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD (local date)
  subject: string;
  durationMinutes: number;
  confidence: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  createdAt: number;
  isSample?: boolean;
}

export type AttendanceStatus = 'present' | 'absent' | 'holiday';

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
  isSample?: boolean;
  updatedAt: number;
}

export interface SubjectSummary {
  subject: string;
  totalMinutes: number;
  totalHours: number;
  sessionCount: number;
  avgConfidence: number;
  lastStudiedDate: string;
  daysSinceLastStudied: number;
  sharePercent: number;
}

export interface SmartAlert {
  id: string;
  type: 'neglected-subject' | 'weekly-target-remaining' | 'weekly-target-met';
  severity: 'warning' | 'info' | 'success';
  title: string;
  message: string;
  subject?: string;
  daysSince?: number;
  remainingHours?: number;
}

export interface LevelDefinition {
  level: number;
  name: string;
  minHours: number;
  nextHours: number | null;
  description: string;
}

export interface LevelProgress {
  current: LevelDefinition;
  next: LevelDefinition | null;
  totalHours: number;
  progressPercent: number;
  hoursToNext: number;
}

export type BadgeId =
  | 'first-step'
  | 'consistency-star'
  | 'bookworm'
  | 'diamond-mind'
  | 'goal-crusher'
  | 'study-legend';

export interface BadgeInfo {
  id: BadgeId;
  name: string;
  description: string;
  requirementLabel: string;
  unlocked: boolean;
  progressText: string;
  progressPercent: number;
}

export interface DashboardMetrics {
  todayHours: number;
  todayMinutes: number;
  last7DaysHours: number;
  last7DaysMinutes: number;
  totalHours: number;
  totalMinutes: number;
  totalSessions: number;
  weeklyGoalHours: number;
  weeklyProgressPercent: number;
  weeklyHoursRemaining: number;
  subjectBreakdown: SubjectSummary[];
  weakestSubject: SubjectSummary | null;
  strongestSubject: SubjectSummary | null;
  alerts: SmartAlert[];
  levelProgress: LevelProgress;
  badges: BadgeInfo[];
  currentStreakDays: number;
  longestStreakDays: number;
}

export interface AttendanceStats {
  present: number;
  absent: number;
  holiday: number;
  totalMarked: number;
  workingDays: number;
  percentage: number | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  highlights?: Array<{ label: string; value: string }>;
}
