import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  Bot,
  CalendarCheck,
  Database,
  LayoutDashboard,
  Moon,
  Plus,
  Sun,
  Timer,
  Trash2,
} from 'lucide-react';
import {
  AppView,
  AttendanceRecord,
  AttendanceStatus,
  StudySession,
  ThemeMode,
} from './types/study';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useFocusTimer } from './hooks/useFocusTimer';
import { createSampleAttendance, createSampleSessions } from './utils/sampleData';
import {
  calculateDashboardMetrics,
  sortSessionsNewestFirst,
} from './utils/studyCalculations';
import { getTodayISO } from './utils/dateUtils';
import { DashboardView } from './components/DashboardView';
import { StudyLogView } from './components/StudyLogView';
import { AnalyticsView } from './components/AnalyticsView';
import { AttendanceView } from './components/AttendanceView';
import { FocusAndRanksView } from './components/FocusAndRanksView';
import { SprintAiView } from './components/SprintAiView';
import { SessionModal } from './components/SessionModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';

const STORAGE_KEYS = {
  SESSIONS: 'studysprint_sessions_v1',
  ATTENDANCE: 'studysprint_attendance_v1',
  WEEKLY_GOAL: 'studysprint_weekly_goal_v1',
  THEME: 'studysprint_theme_v1',
  SAMPLE_INITIALIZED: 'studysprint_sample_initialized_v1',
};

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'sessions', label: 'Study Log', shortLabel: 'Log', icon: BookOpenCheck },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Charts', icon: BarChart3 },
  { id: 'attendance', label: 'Attendance', shortLabel: 'Attend', icon: CalendarCheck },
  { id: 'focus', label: 'Focus & Ranks', shortLabel: 'Focus', icon: Timer },
  { id: 'ai', label: 'Sprint AI', shortLabel: 'AI', icon: Bot },
];

export default function App() {
  const [theme, setTheme] = useLocalStorage<ThemeMode>(STORAGE_KEYS.THEME, () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  });

  // Initialize optional sample data only once on a fresh browser profile
  const [sessions, setSessions] = useLocalStorage<StudySession[]>(
    STORAGE_KEYS.SESSIONS,
    () => {
      try {
        const alreadyInit = window.localStorage.getItem(STORAGE_KEYS.SAMPLE_INITIALIZED);
        if (alreadyInit) return [];
        window.localStorage.setItem(STORAGE_KEYS.SAMPLE_INITIALIZED, 'true');
        return createSampleSessions(getTodayISO());
      } catch {
        return createSampleSessions(getTodayISO());
      }
    }
  );

  const [attendanceRecords, setAttendanceRecords] = useLocalStorage<
    Record<string, AttendanceRecord>
  >(STORAGE_KEYS.ATTENDANCE, () => {
    try {
      const existingSessions = window.localStorage.getItem(STORAGE_KEYS.SESSIONS);
      const alreadyInit = window.localStorage.getItem(STORAGE_KEYS.SAMPLE_INITIALIZED);
      // Match first-boot sample initialization
      if (!existingSessions || alreadyInit === 'true') {
        return createSampleAttendance(getTodayISO());
      }
      return {};
    } catch {
      return createSampleAttendance(getTodayISO());
    }
  });

  const [weeklyGoalHours, setWeeklyGoalHours] = useLocalStorage<number>(
    STORAGE_KEYS.WEEKLY_GOAL,
    18
  );

  const [activeView, setActiveView] = useState<AppView>('dashboard');

  // Study Log filter states (hoisted so dashboard links can jump directly to filtered subject)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [dateFromFilter, setDateFromFilter] = useState('');
  const [dateToFilter, setDateToFilter] = useState('');

  // Modal state
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [deletingSession, setDeletingSession] = useState<StudySession | null>(null);

  // Persistent Focus Timer across views
  const focusTimer = useFocusTimer();

  // Sync `.dark` class onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const sortedSessions = useMemo(
    () => sortSessionsNewestFirst(sessions),
    [sessions]
  );

  const todayISO = getTodayISO();

  const metrics = useMemo(
    () => calculateDashboardMetrics(sortedSessions, weeklyGoalHours, todayISO),
    [sortedSessions, weeklyGoalHours, todayISO]
  );

  const uniqueSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sortedSessions) {
      const clean = s.subject.trim();
      const key = clean.toLowerCase();
      if (!map.has(key)) map.set(key, clean);
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [sortedSessions]);

  const hasSampleData = useMemo(
    () =>
      sessions.some((s) => s.isSample) ||
      Object.values(attendanceRecords).some((r) => r.isSample),
    [sessions, attendanceRecords]
  );

  const handleSaveSession = (data: {
    id?: string;
    date: string;
    subject: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    notes?: string;
  }) => {
    if (data.id) {
      setSessions((prev) =>
        prev.map((item) =>
          item.id === data.id
            ? {
                ...item,
                date: data.date,
                subject: data.subject,
                durationMinutes: data.durationMinutes,
                confidence: data.confidence,
                notes: data.notes,
              }
            : item
        )
      );
    } else {
      const newSession: StudySession = {
        id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: data.date,
        subject: data.subject,
        durationMinutes: data.durationMinutes,
        confidence: data.confidence,
        notes: data.notes,
        createdAt: Date.now(),
        isSample: false,
      };
      setSessions((prev) => [newSession, ...prev]);
    }
  };

  const handleConfirmDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((item) => item.id !== id));
    setDeletingSession(null);
  };

  const handleUpsertAttendance = (
    dateISO: string,
    status: AttendanceStatus,
    note?: string
  ) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [dateISO]: {
        date: dateISO,
        status,
        note,
        isSample: false,
        updatedAt: Date.now(),
      },
    }));
  };

  const handleRemoveAttendance = (dateISO: string) => {
    setAttendanceRecords((prev) => {
      const next = { ...prev };
      delete next[dateISO];
      return next;
    });
  };

  const handleRemoveSampleData = () => {
    setSessions((prev) => prev.filter((s) => !s.isSample));
    setAttendanceRecords((prev) => {
      const next: Record<string, AttendanceRecord> = {};
      for (const [dateKey, rec] of Object.entries(prev)) {
        if (!rec.isSample) {
          next[dateKey] = rec;
        }
      }
      return next;
    });
  };

  const handleLoadSampleData = () => {
    const sampleSessions = createSampleSessions(getTodayISO());
    const sampleAttendance = createSampleAttendance(getTodayISO());

    setSessions((prev) => [...prev.filter((s) => !s.isSample), ...sampleSessions]);
    setAttendanceRecords((prev) => {
      const userEntries: Record<string, AttendanceRecord> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!v.isSample) userEntries[k] = v;
      }
      return { ...sampleAttendance, ...userEntries };
    });
  };

  const handleFilterBySubject = (subject: string) => {
    setSelectedSubjectFilter(subject);
    setSearchQuery('');
    setDateFromFilter('');
    setDateToFilter('');
    setActiveView('sessions');
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedSubjectFilter('all');
    setDateFromFilter('');
    setDateToFilter('');
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Study<span className="text-indigo-600 dark:text-indigo-400">Sprint</span>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          {hasSampleData ? (
            <button
              type="button"
              onClick={handleRemoveSampleData}
              className="w-full h-10 px-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-950/50 flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Remove Sample Data</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLoadSampleData}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
            >
              <Database className="w-3.5 h-3.5 shrink-0" />
              <span>Load Demo Data</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Bar (compact on mobile <= 52px to stay well inside 15% mobile sticky cap) */}
        <header className="sticky top-0 z-20 h-13 md:h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className="md:hidden text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              Study<span className="text-indigo-600 dark:text-indigo-400">Sprint</span>
            </button>
            <span className="hidden md:inline text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {activeNavMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {focusTimer.isRunning && activeView !== 'focus' && (
              <button
                type="button"
                onClick={() => setActiveView('focus')}
                className="h-9 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap shrink-0"
              >
                {String(Math.floor(focusTimer.secondsLeft / 60)).padStart(2, '0')}:
                {String(focusTimer.secondsLeft % 60).padStart(2, '0')}
              </button>
            )}

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setIsSessionModalOpen(true);
              }}
              className="h-9 md:h-10 px-3.5 md:px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Log Session</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {/* Optional Sample Data Notice Banner */}
          {hasSampleData && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs">
              <p className="text-amber-900 dark:text-amber-200">
                <span className="font-semibold">Demo Mode Active:</span> Fictional entries labeled{' '}
                <span className="font-semibold">Sample</span> are shown for demonstration. Removing sample data keeps all your genuine entries intact.
              </p>
              <button
                type="button"
                onClick={handleRemoveSampleData}
                className="font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2 hover:text-amber-950 dark:hover:text-amber-100 whitespace-nowrap shrink-0"
              >
                Remove Sample Data
              </button>
            </div>
          )}

          {!hasSampleData && sessions.length === 0 && Object.keys(attendanceRecords).length === 0 && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <p className="text-slate-600 dark:text-slate-400">
                Starting with a clean workspace. Log your first session or load optional sample data to explore charts and alerts.
              </p>
              <button
                type="button"
                onClick={handleLoadSampleData}
                className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
              >
                Load Sample Data
              </button>
            </div>
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              metrics={metrics}
              recentSessions={sortedSessions}
              onOpenAddModal={() => {
                setEditingSession(null);
                setIsSessionModalOpen(true);
              }}
              onEditSession={(s) => {
                setEditingSession(s);
                setIsSessionModalOpen(true);
              }}
              onDeleteSession={(s) => setDeletingSession(s)}
              onUpdateWeeklyGoal={(hrs) => setWeeklyGoalHours(hrs)}
              onNavigate={setActiveView}
              onFilterBySubject={handleFilterBySubject}
            />
          )}

          {activeView === 'sessions' && (
            <StudyLogView
              sessions={sortedSessions}
              subjects={uniqueSubjects}
              searchQuery={searchQuery}
              selectedSubject={selectedSubjectFilter}
              dateFrom={dateFromFilter}
              dateTo={dateToFilter}
              onSearchChange={setSearchQuery}
              onSubjectChange={setSelectedSubjectFilter}
              onDateFromChange={setDateFromFilter}
              onDateToChange={setDateToFilter}
              onClearFilters={handleClearFilters}
              onOpenAddModal={() => {
                setEditingSession(null);
                setIsSessionModalOpen(true);
              }}
              onEditSession={(s) => {
                setEditingSession(s);
                setIsSessionModalOpen(true);
              }}
              onDeleteSession={(s) => setDeletingSession(s)}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              sessions={sortedSessions}
              weeklyGoalHours={weeklyGoalHours}
            />
          )}

          {activeView === 'attendance' && (
            <AttendanceView
              records={attendanceRecords}
              onUpsertAttendance={handleUpsertAttendance}
              onRemoveAttendance={handleRemoveAttendance}
            />
          )}

          {activeView === 'focus' && (
            <FocusAndRanksView
              mode={focusTimer.mode}
              secondsLeft={focusTimer.secondsLeft}
              progressPercent={focusTimer.progressPercent}
              isRunning={focusTimer.isRunning}
              completionNotice={focusTimer.completionNotice}
              onSwitchMode={focusTimer.switchMode}
              onStart={focusTimer.start}
              onPause={focusTimer.pause}
              onReset={focusTimer.reset}
              onDismissCompletion={focusTimer.dismissCompletion}
              onSaveCompletedFocus={(data) => handleSaveSession(data)}
              existingSubjects={uniqueSubjects}
              levelProgress={metrics.levelProgress}
              badges={metrics.badges}
              currentStreakDays={metrics.currentStreakDays}
              longestStreakDays={metrics.longestStreakDays}
            />
          )}

          {activeView === 'ai' && (
            <SprintAiView
              sessions={sortedSessions}
              attendanceRecords={attendanceRecords}
              metrics={metrics}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (compact h-14 = 56px, combined with h-13 top bar <= 108px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-6 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium tracking-tight leading-none">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <SessionModal
        isOpen={isSessionModalOpen}
        editingSession={editingSession}
        existingSubjects={uniqueSubjects}
        onClose={() => {
          setIsSessionModalOpen(false);
          setEditingSession(null);
        }}
        onSave={handleSaveSession}
      />

      <DeleteConfirmModal
        session={deletingSession}
        onCancel={() => setDeletingSession(null)}
        onConfirm={handleConfirmDeleteSession}
      />
    </div>
  );
}
