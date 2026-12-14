import React, { useState } from 'react';
import {
  Award,
  BellRing,
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  Gem,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Target,
  Trophy,
} from 'lucide-react';
import { BadgeId, BadgeInfo, LevelProgress } from '../types/study';
import { LEVELS } from '../utils/studyCalculations';
import {
  PendingTimerCompletion,
  TIMER_LABELS,
  TimerMode,
} from '../hooks/useFocusTimer';
import { getTodayISO } from '../utils/dateUtils';

interface FocusAndRanksViewProps {
  mode: TimerMode;
  secondsLeft: number;
  progressPercent: number;
  isRunning: boolean;
  completionNotice: PendingTimerCompletion | null;
  onSwitchMode: (mode: TimerMode) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onDismissCompletion: () => void;
  onSaveCompletedFocus: (data: {
    date: string;
    subject: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
  }) => void;
  existingSubjects: string[];
  levelProgress: LevelProgress;
  badges: BadgeInfo[];
  currentStreakDays: number;
  longestStreakDays: number;
}

const BADGE_ICONS: Record<BadgeId, React.ComponentType<{ className?: string }>> = {
  'first-step': CheckCircle2,
  'consistency-star': Flame,
  bookworm: BookOpen,
  'diamond-mind': Gem,
  'goal-crusher': Target,
  'study-legend': Crown,
};

export const FocusAndRanksView: React.FC<FocusAndRanksViewProps> = ({
  mode,
  secondsLeft,
  progressPercent,
  isRunning,
  completionNotice,
  onSwitchMode,
  onStart,
  onPause,
  onReset,
  onDismissCompletion,
  onSaveCompletedFocus,
  existingSubjects,
  levelProgress,
  badges,
  currentStreakDays,
  longestStreakDays,
}) => {
  const [confirmSubject, setConfirmSubject] = useState(existingSubjects[0] ?? '');
  const [confirmConfidence, setConfirmConfidence] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (Math.min(100, Math.max(0, progressPercent)) / 100) * circumference;

  const isBreak = mode !== 'focus';
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = confirmSubject.trim();
    if (!clean) {
      setConfirmError('Enter or choose a subject to save this study session.');
      return;
    }
    onSaveCompletedFocus({
      date: getTodayISO(),
      subject: clean,
      durationMinutes: completionNotice?.durationMinutes ?? 25,
      confidence: confirmConfidence,
    });
    setConfirmError(null);
    onDismissCompletion();
  };

  return (
    <div className="space-y-6">
      {/* Completion Notification Banner (Never auto-saves without confirmation) */}
      {completionNotice && (
        <section
          role="alert"
          className="bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-2xl p-6 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {TIMER_LABELS[completionNotice.mode]} Complete ({completionNotice.durationMinutes}m)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {completionNotice.mode === 'focus'
                  ? 'Confirm the subject and confidence rating below if you want to add this session to your study log. Nothing is recorded automatically.'
                  : 'Your break has finished. Ready for the next focus block when you are.'}
              </p>

              {completionNotice.mode === 'focus' ? (
                <form onSubmit={handleConfirmSave} className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="timer-confirm-subject"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                      >
                        Subject studied
                      </label>
                      <input
                        id="timer-confirm-subject"
                        type="text"
                        value={confirmSubject}
                        onChange={(e) => {
                          setConfirmSubject(e.target.value);
                          setConfirmError(null);
                        }}
                        placeholder="e.g. Calculus II"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Confidence (1–5)
                      </span>
                      <div className="grid grid-cols-5 gap-1.5">
                        {([1, 2, 3, 4, 5] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setConfirmConfidence(r)}
                            className={`h-10 rounded-lg text-xs font-semibold border transition-colors ${
                              confirmConfidence === r
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  {confirmError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">{confirmError}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                    >
                      Save {completionNotice.durationMinutes}m Session
                    </button>
                    <button
                      type="button"
                      onClick={onDismissCompletion}
                      className="h-10 px-4 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      Dismiss Without Saving
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={onDismissCompletion}
                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    Acknowledge
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Focus Timer + Current Level Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Focus Timer Card */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-between">
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Focus Timer
            </h2>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(
                [
                  { id: 'focus', label: '25m Focus' },
                  { id: 'short-break', label: '5m Short' },
                  { id: 'long-break', label: '15m Long' },
                ] as const
              ).map((item) => {
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSwitchMode(item.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="my-8 relative flex items-center justify-center">
            <svg width="204" height="204" viewBox="0 0 204 204" className="-rotate-90">
              <circle
                cx="102"
                cy="102"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="102"
                cy="102"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                stroke={isBreak ? '#F43F5E' : '#4F46E5'}
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {TIMER_LABELS[mode]}
              </span>
              <span className="mt-1 text-4xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formattedTime}
              </span>
            </div>
          </div>

          <div className="w-full flex items-center justify-center gap-3">
            {!isRunning ? (
              <button
                type="button"
                onClick={onStart}
                className="h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>Start</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPause}
                className="h-11 px-6 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              className="h-11 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Levels Progression Card */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  Study Rank Progression
                </p>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  Level {levelProgress.current.level} — {levelProgress.current.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {levelProgress.totalHours.toFixed(1)} cumulative hours · Streak {currentStreakDays}d
                  (Best {longestStreakDays}d)
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5 tabular-nums">
                <span>Progress in current tier</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {levelProgress.next
                    ? `${levelProgress.hoursToNext.toFixed(1)}h to Lv.${levelProgress.next.level} (${levelProgress.next.name})`
                    : 'Max rank reached'}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-rose-500 transition-all duration-300"
                  style={{ width: `${levelProgress.progressPercent}%` }}
                />
              </div>
            </div>

            {/* All 7 Levels Ladder */}
            <div className="mt-6 divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {LEVELS.map((lvl) => {
                const isCurrent = lvl.level === levelProgress.current.level;
                const isReached = levelProgress.totalHours >= lvl.minHours;
                const rangeLabel =
                  lvl.nextHours !== null
                    ? `${lvl.minHours}–${lvl.nextHours - 1}h`
                    : `${lvl.minHours}+h`;

                return (
                  <div
                    key={lvl.level}
                    className={`py-2.5 flex items-center justify-between gap-3 text-xs ${
                      isCurrent
                        ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                        : isReached
                          ? 'text-slate-700 dark:text-slate-300'
                          : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    <span>
                      Lv.{lvl.level} · {lvl.name}
                      {isCurrent ? ' (Current)' : ''}
                    </span>
                    <span className="tabular-nums font-mono">{rangeLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Achievement Badges Grid */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Achievement Badges
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Automatically unlocked and recalculated from your saved study sessions
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
            <Award className="w-4 h-4" />
            <span>
              {unlockedCount} / {badges.length} Unlocked
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((badge) => {
            const Icon = BADGE_ICONS[badge.id];
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 transition-colors ${
                  badge.unlocked
                    ? 'bg-indigo-50/50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                    : 'bg-slate-50/60 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {badge.unlocked ? (
                      <Icon className="w-5 h-5" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      badge.unlocked
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : badge.requirementLabel}
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {badge.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {badge.description}
                </p>

                <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                    <span>Progress</span>
                    <span>{badge.progressText}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        badge.unlocked ? 'bg-indigo-600' : 'bg-rose-400'
                      }`}
                      style={{ width: `${badge.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
