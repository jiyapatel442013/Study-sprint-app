import {
  AttendanceRecord,
  AttendanceStats,
  BadgeInfo,
  DashboardMetrics,
  LevelDefinition,
  LevelProgress,
  SmartAlert,
  StudySession,
  SubjectSummary,
} from '../types/study';
import {
  daysBetweenISO,
  formatDisplayDate,
  formatShortMonthYear,
  getLastNDaysISO,
  getTodayISO,
  parseISODate,
  shiftISODate,
} from './dateUtils';

export const LEVELS: LevelDefinition[] = [
  { level: 1, name: 'Beginner', minHours: 0, nextHours: 10, description: 'Building the study habit' },
  { level: 2, name: 'Learner', minHours: 10, nextHours: 25, description: 'Steady foundational focus' },
  { level: 3, name: 'Dedicated', minHours: 25, nextHours: 50, description: 'Consistent weekly momentum' },
  { level: 4, name: 'Achiever', minHours: 50, nextHours: 100, description: 'Strong academic discipline' },
  { level: 5, name: 'Scholar', minHours: 100, nextHours: 200, description: 'Deep mastery across subjects' },
  { level: 6, name: 'Mastermind', minHours: 200, nextHours: 500, description: 'Elite long-term stamina' },
  { level: 7, name: 'Legend', minHours: 500, nextHours: null, description: 'Unmatched study commitment' },
];

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });
}

export function calculateLevelProgress(totalHours: number): LevelProgress {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (totalHours >= lvl.minHours) {
      current = lvl;
    }
  }
  const nextIdx = LEVELS.findIndex((l) => l.level === current.level) + 1;
  const next = nextIdx < LEVELS.length ? LEVELS[nextIdx] : null;

  if (!next) {
    return {
      current,
      next: null,
      totalHours,
      progressPercent: 100,
      hoursToNext: 0,
    };
  }

  const span = next.minHours - current.minHours;
  const earnedInTier = Math.max(0, totalHours - current.minHours);
  const progressPercent = Math.min(100, Math.max(0, (earnedInTier / span) * 100));
  const hoursToNext = Math.max(0, next.minHours - totalHours);

  return {
    current,
    next,
    totalHours,
    progressPercent,
    hoursToNext,
  };
}

export function calculateStreaks(
  sessions: StudySession[],
  todayISO = getTodayISO()
): { currentStreakDays: number; longestStreakDays: number } {
  if (sessions.length === 0) {
    return { currentStreakDays: 0, longestStreakDays: 0 };
  }

  const uniqueDates = Array.from(
    new Set(sessions.map((s) => s.date).filter((d) => d <= todayISO))
  ).sort();

  if (uniqueDates.length === 0) {
    return { currentStreakDays: 0, longestStreakDays: 0 };
  }

  let longest = 1;
  let running = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    if (daysBetweenISO(uniqueDates[i - 1], uniqueDates[i]) === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else {
      running = 1;
    }
  }

  // Current active streak (must include today or yesterday)
  const dateSet = new Set(uniqueDates);
  let anchor = todayISO;
  if (!dateSet.has(todayISO)) {
    const yesterday = shiftISODate(todayISO, -1);
    if (dateSet.has(yesterday)) {
      anchor = yesterday;
    } else {
      return { currentStreakDays: 0, longestStreakDays: longest };
    }
  }

  let current = 0;
  let cursor = anchor;
  while (dateSet.has(cursor)) {
    current += 1;
    cursor = shiftISODate(cursor, -1);
  }

  return { currentStreakDays: current, longestStreakDays: longest };
}

export function calculateBadges(
  sessions: StudySession[],
  totalHours: number,
  last7DaysHours: number,
  weeklyGoalHours: number,
  longestStreakDays: number
): BadgeInfo[] {
  const hasSession = sessions.length >= 1;
  const goalMet = weeklyGoalHours > 0 && last7DaysHours >= weeklyGoalHours;

  return [
    {
      id: 'first-step',
      name: 'First Step',
      description: 'Log your very first study session.',
      requirementLabel: '1 session logged',
      unlocked: hasSession,
      progressText: hasSession ? '1 / 1 session' : '0 / 1 session',
      progressPercent: hasSession ? 100 : 0,
    },
    {
      id: 'consistency-star',
      name: 'Consistency Star',
      description: 'Study on 7 consecutive calendar days.',
      requirementLabel: '7-day streak',
      unlocked: longestStreakDays >= 7,
      progressText: `${Math.min(7, longestStreakDays)} / 7 days`,
      progressPercent: Math.min(100, (longestStreakDays / 7) * 100),
    },
    {
      id: 'bookworm',
      name: 'Bookworm',
      description: 'Accumulate 50 total study hours.',
      requirementLabel: '50 cumulative hrs',
      unlocked: totalHours >= 50,
      progressText: `${Math.min(50, totalHours).toFixed(1)} / 50 hrs`,
      progressPercent: Math.min(100, (totalHours / 50) * 100),
    },
    {
      id: 'diamond-mind',
      name: 'Diamond Mind',
      description: 'Accumulate 200 total study hours.',
      requirementLabel: '200 cumulative hrs',
      unlocked: totalHours >= 200,
      progressText: `${Math.min(200, totalHours).toFixed(1)} / 200 hrs`,
      progressPercent: Math.min(100, (totalHours / 200) * 100),
    },
    {
      id: 'goal-crusher',
      name: 'Goal Crusher',
      description: 'Complete your weekly study goal.',
      requirementLabel: `${weeklyGoalHours}h weekly target`,
      unlocked: goalMet,
      progressText: `${last7DaysHours.toFixed(1)} / ${weeklyGoalHours} hrs`,
      progressPercent:
        weeklyGoalHours > 0 ? Math.min(100, (last7DaysHours / weeklyGoalHours) * 100) : 0,
    },
    {
      id: 'study-legend',
      name: 'Study Legend',
      description: 'Accumulate 500 total study hours.',
      requirementLabel: '500 cumulative hrs',
      unlocked: totalHours >= 500,
      progressText: `${Math.min(500, totalHours).toFixed(1)} / 500 hrs`,
      progressPercent: Math.min(100, (totalHours / 500) * 100),
    },
  ];
}

export function buildSubjectSummaries(
  sessions: StudySession[],
  todayISO = getTodayISO()
): SubjectSummary[] {
  if (sessions.length === 0) return [];

  const grouped = new Map<
    string,
    {
      displayName: string;
      totalMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      lastDate: string;
    }
  >();

  let grandTotalMinutes = 0;

  for (const s of sessions) {
    const cleanName = s.subject.trim();
    const key = cleanName.toLowerCase();
    grandTotalMinutes += s.durationMinutes;

    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, {
        displayName: cleanName,
        totalMinutes: s.durationMinutes,
        sessionCount: 1,
        confidenceSum: s.confidence,
        lastDate: s.date,
      });
    } else {
      existing.totalMinutes += s.durationMinutes;
      existing.sessionCount += 1;
      existing.confidenceSum += s.confidence;
      if (s.date > existing.lastDate) {
        existing.lastDate = s.date;
        existing.displayName = cleanName;
      }
    }
  }

  return Array.from(grouped.values())
    .map((entry) => {
      const totalHours = entry.totalMinutes / 60;
      const avgConfidence = entry.confidenceSum / entry.sessionCount;
      const daysSince = Math.max(0, daysBetweenISO(entry.lastDate, todayISO));
      const sharePercent =
        grandTotalMinutes > 0 ? (entry.totalMinutes / grandTotalMinutes) * 100 : 0;

      return {
        subject: entry.displayName,
        totalMinutes: entry.totalMinutes,
        totalHours,
        sessionCount: entry.sessionCount,
        avgConfidence,
        lastStudiedDate: entry.lastDate,
        daysSinceLastStudied: daysSince,
        sharePercent,
      };
    })
    .sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export function calculateDashboardMetrics(
  sessions: StudySession[],
  weeklyGoalHours: number,
  todayISO = getTodayISO()
): DashboardMetrics {
  const weekStartISO = shiftISODate(todayISO, -6); // Today + previous 6 calendar days = 7 days

  let todayMinutes = 0;
  let last7DaysMinutes = 0;
  let totalMinutes = 0;

  for (const s of sessions) {
    totalMinutes += s.durationMinutes;
    if (s.date === todayISO) {
      todayMinutes += s.durationMinutes;
    }
    if (s.date >= weekStartISO && s.date <= todayISO) {
      last7DaysMinutes += s.durationMinutes;
    }
  }

  const todayHours = todayMinutes / 60;
  const last7DaysHours = last7DaysMinutes / 60;
  const totalHours = totalMinutes / 60;

  const safeGoal = Math.max(1, weeklyGoalHours);
  const weeklyProgressPercent = Math.min(100, (last7DaysHours / safeGoal) * 100);
  const weeklyHoursRemaining = Math.max(0, safeGoal - last7DaysHours);

  const subjectBreakdown = buildSubjectSummaries(sessions, todayISO);

  // Weakest subject: lowest average confidence; tie-break by older last studied date then lower hours
  let weakestSubject: SubjectSummary | null = null;
  let strongestSubject: SubjectSummary | null = null;
  if (subjectBreakdown.length > 0) {
    const byConfidence = [...subjectBreakdown].sort((a, b) => {
      if (Math.abs(a.avgConfidence - b.avgConfidence) > 0.001) {
        return a.avgConfidence - b.avgConfidence;
      }
      if (a.daysSinceLastStudied !== b.daysSinceLastStudied) {
        return b.daysSinceLastStudied - a.daysSinceLastStudied;
      }
      return a.totalMinutes - b.totalMinutes;
    });
    weakestSubject = byConfidence[0];
    strongestSubject = byConfidence[byConfidence.length - 1];
  }

  // Dynamic Smart Alerts (always computed live from current state)
  const alerts: SmartAlert[] = [];

  if (weeklyHoursRemaining > 0) {
    alerts.push({
      id: 'weekly-target-remaining',
      type: 'weekly-target-remaining',
      severity: 'info',
      title: `${weeklyHoursRemaining.toFixed(1)} hrs left for weekly target`,
      message: `You have logged ${last7DaysHours.toFixed(1)} of ${safeGoal} hours in the last 7 days.`,
      remainingHours: weeklyHoursRemaining,
    });
  } else {
    const extra = last7DaysHours - safeGoal;
    alerts.push({
      id: 'weekly-target-met',
      type: 'weekly-target-met',
      severity: 'success',
      title: 'Weekly study target reached',
      message:
        extra > 0.05
          ? `You hit your ${safeGoal}h target and added ${extra.toFixed(1)} bonus hours this week.`
          : `You hit your ${safeGoal}h weekly goal right on target.`,
      remainingHours: 0,
    });
  }

  const neglected = subjectBreakdown
    .filter((sub) => sub.daysSinceLastStudied >= 3)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

  for (const sub of neglected) {
    alerts.push({
      id: `neglect-${sub.subject.toLowerCase()}`,
      type: 'neglected-subject',
      severity: 'warning',
      title: `${sub.subject} paused for ${sub.daysSinceLastStudied} days`,
      message: `Last studied on ${formatDisplayDate(sub.lastStudiedDate)}. Schedule a short review session to keep momentum.`,
      subject: sub.subject,
      daysSince: sub.daysSinceLastStudied,
    });
  }

  const { currentStreakDays, longestStreakDays } = calculateStreaks(sessions, todayISO);
  const levelProgress = calculateLevelProgress(totalHours);
  const badges = calculateBadges(
    sessions,
    totalHours,
    last7DaysHours,
    safeGoal,
    longestStreakDays
  );

  return {
    todayHours,
    todayMinutes,
    last7DaysHours,
    last7DaysMinutes,
    totalHours,
    totalMinutes,
    totalSessions: sessions.length,
    weeklyGoalHours: safeGoal,
    weeklyProgressPercent,
    weeklyHoursRemaining,
    subjectBreakdown,
    weakestSubject,
    strongestSubject,
    alerts,
    levelProgress,
    badges,
    currentStreakDays,
    longestStreakDays,
  };
}

export function calculateAttendanceStats(records: AttendanceRecord[]): AttendanceStats {
  let present = 0;
  let absent = 0;
  let holiday = 0;

  for (const rec of records) {
    if (rec.status === 'present') present += 1;
    else if (rec.status === 'absent') absent += 1;
    else if (rec.status === 'holiday') holiday += 1;
  }

  const workingDays = present + absent;
  const percentage = workingDays > 0 ? (present / workingDays) * 100 : null;

  return {
    present,
    absent,
    holiday,
    totalMarked: records.length,
    workingDays,
    percentage,
  };
}

export interface DailySeriesPoint {
  dateISO: string;
  label: string;
  totalMinutes: number;
  totalHours: number;
  bySubject: Record<string, number>; // subject -> minutes
}

export function buildDailyAnalytics(
  sessions: StudySession[],
  days = 14,
  endDateISO = getTodayISO()
): DailySeriesPoint[] {
  const dateList = getLastNDaysISO(days, endDateISO);
  const map = new Map<string, DailySeriesPoint>();

  for (const d of dateList) {
    map.set(d, {
      dateISO: d,
      label: formatDisplayDate(d),
      totalMinutes: 0,
      totalHours: 0,
      bySubject: {},
    });
  }

  for (const s of sessions) {
    const bucket = map.get(s.date);
    if (!bucket) continue;
    bucket.totalMinutes += s.durationMinutes;
    bucket.totalHours = bucket.totalMinutes / 60;
    const subj = s.subject.trim();
    bucket.bySubject[subj] = (bucket.bySubject[subj] || 0) + s.durationMinutes;
  }

  return dateList.map((d) => map.get(d)!);
}

export interface PeriodSeriesPoint {
  key: string;
  label: string;
  subLabel: string;
  totalMinutes: number;
  totalHours: number;
  sessionCount: number;
}

export function buildWeeklyAnalytics(
  sessions: StudySession[],
  weeks = 8,
  todayISO = getTodayISO()
): PeriodSeriesPoint[] {
  const points: PeriodSeriesPoint[] = [];

  for (let w = weeks - 1; w >= 0; w--) {
    const endISO = shiftISODate(todayISO, -w * 7);
    const startISO = shiftISODate(endISO, -6);

    let totalMinutes = 0;
    let sessionCount = 0;
    for (const s of sessions) {
      if (s.date >= startISO && s.date <= endISO) {
        totalMinutes += s.durationMinutes;
        sessionCount += 1;
      }
    }

    points.push({
      key: `${startISO}_${endISO}`,
      label: w === 0 ? 'This Week' : formatDisplayDate(startISO),
      subLabel: `${formatDisplayDate(startISO)} – ${formatDisplayDate(endISO)}`,
      totalMinutes,
      totalHours: totalMinutes / 60,
      sessionCount,
    });
  }

  return points;
}

export function buildMonthlyAnalytics(
  sessions: StudySession[],
  months = 6,
  todayISO = getTodayISO()
): PeriodSeriesPoint[] {
  const todayDate = parseISODate(todayISO) || new Date();
  const baseYear = todayDate.getFullYear();
  const baseMonth = todayDate.getMonth();

  const points: PeriodSeriesPoint[] = [];

  for (let offset = months - 1; offset >= 0; offset--) {
    const dt = new Date(baseYear, baseMonth - offset, 1);
    const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;

    let totalMinutes = 0;
    let sessionCount = 0;
    for (const s of sessions) {
      if (s.date.startsWith(ym)) {
        totalMinutes += s.durationMinutes;
        sessionCount += 1;
      }
    }

    points.push({
      key: ym,
      label: formatShortMonthYear(ym),
      subLabel: dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      totalMinutes,
      totalHours: totalMinutes / 60,
      sessionCount,
    });
  }

  return points;
}
