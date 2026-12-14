import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Target,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { AppView, DashboardMetrics, StudySession } from '../types/study';
import { formatDisplayDate, formatDurationReadable } from '../utils/dateUtils';
import { SubjectBarChart } from './charts/Charts';

interface DashboardViewProps {
  metrics: DashboardMetrics;
  recentSessions: StudySession[];
  onOpenAddModal: () => void;
  onEditSession: (session: StudySession) => void;
  onDeleteSession: (session: StudySession) => void;
  onUpdateWeeklyGoal: (hours: number) => void;
  onNavigate: (view: AppView) => void;
  onFilterBySubject: (subject: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  metrics,
  recentSessions,
  onOpenAddModal,
  onEditSession,
  onDeleteSession,
  onUpdateWeeklyGoal,
  onNavigate,
  onFilterBySubject,
}) => {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(metrics.weeklyGoalHours));
  const [goalError, setGoalError] = useState<string | null>(null);

  const handleGoalSave = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(goalInput);
    if (!Number.isFinite(val) || val < 1 || val > 140) {
      setGoalError('Enter a weekly target between 1 and 140 hours.');
      return;
    }
    onUpdateWeeklyGoal(Math.round(val * 10) / 10);
    setGoalError(null);
    setEditingGoal(false);
  };

  const unlockedBadgesCount = metrics.badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Today&apos;s Study
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {metrics.todayHours.toFixed(1)}h
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatDurationReadable(metrics.todayMinutes)} logged today
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Last 7 Days
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {metrics.last7DaysHours.toFixed(1)}h
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Today + previous 6 days
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Cumulative Total
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {metrics.totalHours.toFixed(1)}h
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.totalSessions} session{metrics.totalSessions === 1 ? '' : 's'} ·{' '}
            {metrics.currentStreakDays}d streak
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rank &amp; Badges
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-rose-500 dark:text-rose-400 tabular-nums">
            Lv.{metrics.levelProgress.current.level}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.levelProgress.current.name} · {unlockedBadgesCount}/{metrics.badges.length} badges
          </p>
        </div>
      </div>

      {/* Weekly Goal + Smart Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Weekly Goal Card */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Weekly Study Goal
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Rolling 7-day target (today + 6 prior days)
                </p>
              </div>
              {!editingGoal && (
                <button
                  type="button"
                  onClick={() => {
                    setGoalInput(String(metrics.weeklyGoalHours));
                    setGoalError(null);
                    setEditingGoal(true);
                  }}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 py-1 px-2"
                >
                  Edit Target
                </button>
              )}
            </div>

            {editingGoal ? (
              <form onSubmit={handleGoalSave} className="mt-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={140}
                    step={0.5}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    aria-label="Weekly goal hours"
                    className="w-28 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-sm text-slate-500 dark:text-slate-400">hrs / week</span>
                  <button
                    type="submit"
                    className="ml-auto h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingGoal(false)}
                    className="h-10 px-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                </div>
                {goalError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{goalError}</p>
                )}
              </form>
            ) : (
              <div className="mt-6">
                <div className="flex items-baseline justify-between gap-2 mb-2.5">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                      {metrics.last7DaysHours.toFixed(1)}
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      / {metrics.weeklyGoalHours} hrs
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {metrics.weeklyProgressPercent.toFixed(0)}%
                  </span>
                </div>

                <div
                  className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={Math.round(metrics.weeklyProgressPercent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      metrics.weeklyHoursRemaining <= 0
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-indigo-600 to-rose-500'
                    }`}
                    style={{ width: `${metrics.weeklyProgressPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              <Target className="w-4 h-4 text-indigo-500 shrink-0" />
              {metrics.weeklyHoursRemaining > 0 ? (
                <span>{metrics.weeklyHoursRemaining.toFixed(1)} hrs remaining this week</span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  Weekly target completed
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('focus')}
              className="text-xs font-semibold text-rose-500 hover:text-rose-600 dark:text-rose-400 whitespace-nowrap shrink-0"
            >
              Start Focus Timer
            </button>
          </div>
        </section>

        {/* Smart Alerts Card */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Smart Alerts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live insights from your saved study timeline
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {metrics.alerts.length} active
            </span>
          </div>

          <div className="space-y-3">
            {metrics.alerts.map((alert) => {
              const isWarning = alert.severity === 'warning';
              const isSuccess = alert.severity === 'success';

              return (
                <div
                  key={alert.id}
                  className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border ${
                    isWarning
                      ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/60'
                      : isSuccess
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/60'
                        : 'bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-900/60'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {isWarning ? (
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    ) : isSuccess ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {alert.message}
                      </p>
                    </div>
                  </div>
                  {alert.subject && (
                    <button
                      type="button"
                      onClick={() => onFilterBySubject(alert.subject!)}
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0 mt-0.5"
                    >
                      Inspect
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Subject-Wise Chart & Weakest Subject / Rank Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Subject-Wise Study Time
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click any subject to filter its session history
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Deep Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <SubjectBarChart
            subjects={metrics.subjectBreakdown}
            onSelectSubject={onFilterBySubject}
          />
        </section>

        <div className="lg:col-span-5 space-y-6">
          {/* Weakest Subject Spotlight */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Weakest Subject Focus
              </h2>
              <TrendingDown className="w-4 h-4 text-rose-500 shrink-0" />
            </div>

            {metrics.weakestSubject ? (
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {metrics.weakestSubject.subject}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    Avg Confidence {metrics.weakestSubject.avgConfidence.toFixed(1)} / 5
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{metrics.weakestSubject.totalHours.toFixed(1)} hrs logged</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {metrics.weakestSubject.sessionCount} session
                    {metrics.weakestSubject.sessionCount === 1 ? '' : 's'}
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Based on your self-rated confidence scores, reviewing{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {metrics.weakestSubject.subject}
                  </span>{' '}
                  next will give the highest academic lift.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenAddModal}
                    className="h-9 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
                  >
                    Log Review Session
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterBySubject(metrics.weakestSubject!.subject)}
                    className="h-9 px-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    View Sessions
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Log sessions with confidence ratings (1–5) to pinpoint subjects needing reinforcement.
              </p>
            )}
          </section>

          {/* Level Progress Preview */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Level {metrics.levelProgress.current.level} — {metrics.levelProgress.current.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {metrics.levelProgress.current.description}
                </p>
              </div>
              <Award className="w-5 h-5 text-indigo-500 shrink-0" />
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                <span>{metrics.totalHours.toFixed(1)} cumulative hrs</span>
                {metrics.levelProgress.next ? (
                  <span>
                    {metrics.levelProgress.hoursToNext.toFixed(1)}h to Lv.
                    {metrics.levelProgress.next.level} ({metrics.levelProgress.next.name})
                  </span>
                ) : (
                  <span>Maximum rank achieved</span>
                )}
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${metrics.levelProgress.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {unlockedBadgesCount} of {metrics.badges.length} badges unlocked
              </span>
              <button
                type="button"
                onClick={() => onNavigate('focus')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View Badges &amp; Timer
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Recent Study Sessions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Recent Study Sessions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Newest entries appear first
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="h-9 px-3.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              View All History
            </button>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Session</span>
            </button>
          </div>
        </div>

        {recentSessions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No study sessions logged yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Record your first session to unlock dashboard insights, smart alerts, and badges.
            </p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="mt-4 inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Log First Entry</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentSessions.slice(0, 5).map((s) => (
              <div
                key={s.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {s.subject}
                    </span>
                    {s.isSample && (
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        · Sample
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{formatDisplayDate(s.date, true)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {formatDurationReadable(s.durationMinutes)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        s.confidence <= 2
                          ? 'text-rose-600 dark:text-rose-400 font-medium'
                          : ''
                      }
                    >
                      Confidence {s.confidence}/5
                    </span>
                    {s.notes && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-xs">{s.notes}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onEditSession(s)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    aria-label={`Edit ${s.subject} session`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    aria-label={`Delete ${s.subject} session`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
