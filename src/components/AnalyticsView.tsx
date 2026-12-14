import React, { useMemo, useState } from 'react';
import { StudySession } from '../types/study';
import { getTodayISO, shiftISODate } from '../utils/dateUtils';
import {
  buildDailyAnalytics,
  buildMonthlyAnalytics,
  buildSubjectSummaries,
  buildWeeklyAnalytics,
} from '../utils/studyCalculations';
import {
  DailySubjectBreakdownChart,
  SubjectBarChart,
  TrendBarChart,
  toTrendPoints,
} from './charts/Charts';

type AnalyticsTab = 'daily' | 'weekly' | 'monthly';

interface AnalyticsViewProps {
  sessions: StudySession[];
  weeklyGoalHours: number;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  sessions,
  weeklyGoalHours,
}) => {
  const [tab, setTab] = useState<AnalyticsTab>('daily');
  const todayISO = getTodayISO();
  const [selectedDateISO, setSelectedDateISO] = useState<string>(todayISO);

  const dailySeries = useMemo(
    () => buildDailyAnalytics(sessions, 14, todayISO),
    [sessions, todayISO]
  );

  const weeklySeries = useMemo(
    () => buildWeeklyAnalytics(sessions, 8, todayISO),
    [sessions, todayISO]
  );

  const monthlySeries = useMemo(
    () => buildMonthlyAnalytics(sessions, 6, todayISO),
    [sessions, todayISO]
  );

  // Scoped subject summaries per tab
  const thisWeekSubjects = useMemo(() => {
    const start = shiftISODate(todayISO, -6);
    const scoped = sessions.filter((s) => s.date >= start && s.date <= todayISO);
    return buildSubjectSummaries(scoped, todayISO);
  }, [sessions, todayISO]);

  const thisMonthSubjects = useMemo(() => {
    const ym = todayISO.slice(0, 7);
    const scoped = sessions.filter((s) => s.date.startsWith(ym));
    return buildSubjectSummaries(scoped, todayISO);
  }, [sessions, todayISO]);

  const allTimeSubjects = useMemo(
    () => buildSubjectSummaries(sessions, todayISO),
    [sessions, todayISO]
  );

  // Daily stats
  const dailyStats = useMemo(() => {
    const total14Hours = dailySeries.reduce((acc, d) => acc + d.totalHours, 0);
    const activeDays = dailySeries.filter((d) => d.totalMinutes > 0).length;
    const bestDay = dailySeries.reduce(
      (best, cur) => (cur.totalMinutes > best.totalMinutes ? cur : best),
      dailySeries[0]
    );
    const todayPoint = dailySeries[dailySeries.length - 1];
    return {
      todayHours: todayPoint?.totalHours ?? 0,
      avgDailyHours: total14Hours / dailySeries.length,
      bestDay,
      activeDays,
    };
  }, [dailySeries]);

  // Weekly stats
  const weeklyStats = useMemo(() => {
    const currentWeek = weeklySeries[weeklySeries.length - 1];
    const total8Weeks = weeklySeries.reduce((acc, w) => acc + w.totalHours, 0);
    const bestWeek = weeklySeries.reduce(
      (best, cur) => (cur.totalMinutes > best.totalMinutes ? cur : best),
      weeklySeries[0]
    );
    const goalWeeks = weeklySeries.filter((w) => w.totalHours >= weeklyGoalHours).length;
    return {
      currentWeekHours: currentWeek?.totalHours ?? 0,
      avgWeeklyHours: total8Weeks / weeklySeries.length,
      bestWeek,
      goalWeeks,
    };
  }, [weeklySeries, weeklyGoalHours]);

  // Monthly stats
  const monthlyStats = useMemo(() => {
    const currentMonth = monthlySeries[monthlySeries.length - 1];
    const total6Months = monthlySeries.reduce((acc, m) => acc + m.totalHours, 0);
    const bestMonth = monthlySeries.reduce(
      (best, cur) => (cur.totalMinutes > best.totalMinutes ? cur : best),
      monthlySeries[0]
    );
    const ym = todayISO.slice(0, 7);
    const activeDaysThisMonth = new Set(
      sessions.filter((s) => s.date.startsWith(ym)).map((s) => s.date)
    ).size;

    return {
      currentMonthHours: currentMonth?.totalHours ?? 0,
      currentMonthLabel: currentMonth?.subLabel ?? '',
      avgMonthlyHours: total6Months / monthlySeries.length,
      bestMonth,
      activeDaysThisMonth,
    };
  }, [monthlySeries, sessions, todayISO]);

  return (
    <div className="space-y-6">
      {/* Segmented View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:px-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Study Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between daily, weekly, and monthly study breakdowns
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
          role="tablist"
          aria-label="Analytics timeframe"
        >
          {(['daily', 'weekly', 'monthly'] as const).map((mode) => {
            const active = tab === mode;
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(mode)}
                className={`h-9 px-4 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* DAILY TAB */}
      {tab === 'daily' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Today</p>
              <p className="mt-2 text-2xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {dailyStats.todayHours.toFixed(1)}h
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                14-Day Daily Avg
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {dailyStats.avgDailyHours.toFixed(1)}h
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Peak Day (14d)
              </p>
              <p className="mt-2 text-2xl font-bold text-rose-500 dark:text-rose-400 tabular-nums">
                {dailyStats.bestDay ? `${dailyStats.bestDay.totalHours.toFixed(1)}h` : '0.0h'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {dailyStats.bestDay?.totalMinutes ? dailyStats.bestDay.label : 'No activity'}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active Days (14d)
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {dailyStats.activeDays} / 14
              </p>
            </div>
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <TrendBarChart
              title="Daily Study Duration (Last 14 Days)"
              data={dailySeries.map((d) => ({
                key: d.dateISO,
                label: d.dateISO.slice(5),
                subLabel: d.label,
                hours: d.totalHours,
              }))}
              accent="indigo"
            />
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="mb-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Daily Subject-Wise Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Select any day column to inspect subject minutes for that day
              </p>
            </div>
            <DailySubjectBreakdownChart
              dailyData={dailySeries}
              selectedDateISO={selectedDateISO}
              onSelectDate={setSelectedDateISO}
            />
          </section>
        </div>
      )}

      {/* WEEKLY TAB */}
      {tab === 'weekly' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current 7-Day Window
              </p>
              <p className="mt-2 text-2xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {weeklyStats.currentWeekHours.toFixed(1)}h
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                8-Week Average
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {weeklyStats.avgWeeklyHours.toFixed(1)}h
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Best Week (8w)
              </p>
              <p className="mt-2 text-2xl font-bold text-rose-500 dark:text-rose-400 tabular-nums">
                {weeklyStats.bestWeek ? `${weeklyStats.bestWeek.totalHours.toFixed(1)}h` : '0.0h'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {weeklyStats.bestWeek?.totalMinutes ? weeklyStats.bestWeek.subLabel : 'No data'}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Target Hit (8w)
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {weeklyStats.goalWeeks} / 8
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Goal: {weeklyGoalHours}h/wk
              </p>
            </div>
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <TrendBarChart
              title="Weekly Progress Trends (Last 8 Weeks)"
              data={toTrendPoints(weeklySeries)}
              accent="indigo"
              goalLineHours={weeklyGoalHours}
            />
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
              This Week&apos;s Subject Duration (Last 7 Days)
            </h3>
            <SubjectBarChart subjects={thisWeekSubjects} />
          </section>
        </div>
      )}

      {/* MONTHLY TAB */}
      {tab === 'monthly' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                This Month
              </p>
              <p className="mt-2 text-2xl font-bold text-rose-500 dark:text-rose-400 tabular-nums">
                {monthlyStats.currentMonthHours.toFixed(1)}h
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {monthlyStats.currentMonthLabel}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                6-Month Average
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {monthlyStats.avgMonthlyHours.toFixed(1)}h
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Best Month (6m)
              </p>
              <p className="mt-2 text-2xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {monthlyStats.bestMonth ? `${monthlyStats.bestMonth.totalHours.toFixed(1)}h` : '0.0h'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {monthlyStats.bestMonth?.totalMinutes ? monthlyStats.bestMonth.subLabel : 'No data'}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active Days This Month
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {monthlyStats.activeDaysThisMonth}
              </p>
            </div>
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <TrendBarChart
              title="Monthly Progress Trends (Last 6 Months)"
              data={toTrendPoints(monthlySeries)}
              accent="coral"
            />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                This Month by Subject
              </h3>
              <SubjectBarChart subjects={thisMonthSubjects} />
            </section>
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                All-Time Subject Distribution
              </h3>
              <SubjectBarChart subjects={allTimeSubjects} />
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
