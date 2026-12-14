import { AttendanceRecord, DashboardMetrics, StudySession } from '../types/study';
import { calculateAttendanceStats } from './studyCalculations';
import { formatDisplayDate, formatDurationReadable } from './dateUtils';

export interface SprintAiResponse {
  text: string;
  highlights?: Array<{ label: string; value: string }>;
}

export function generateLocalSprintAiReply(
  query: string,
  sessions: StudySession[],
  attendanceRecords: Record<string, AttendanceRecord>,
  metrics: DashboardMetrics
): SprintAiResponse {
  const q = query.trim().toLowerCase();

  if (sessions.length === 0) {
    return {
      text:
        'You have not logged any study sessions yet. Add your first study session (or load the optional sample data) and I will analyze your weekly target, weakest subjects, and study streaks using your saved browser data.',
      highlights: [
        { label: 'Sessions Logged', value: '0' },
        { label: 'Weekly Goal', value: `${metrics.weeklyGoalHours}h` },
      ],
    };
  }

  const allAttendance = Object.values(attendanceRecords);
  const attStats = calculateAttendanceStats(allAttendance);
  const neglected = metrics.subjectBreakdown.filter((s) => s.daysSinceLastStudied >= 3);

  // 1. Attention / Weakest subjects / Neglect
  if (
    q.includes('attention') ||
    q.includes('weak') ||
    q.includes('focus on') ||
    q.includes('neglect') ||
    q.includes('behind') ||
    q.includes('struggl') ||
    q.includes('priority')
  ) {
    const parts: string[] = [];
    const highlights: Array<{ label: string; value: string }> = [];

    if (metrics.weakestSubject) {
      parts.push(
        `Your lowest-confidence subject is ${metrics.weakestSubject.subject} with an average confidence of ${metrics.weakestSubject.avgConfidence.toFixed(1)}/5 across ${metrics.weakestSubject.sessionCount} session${metrics.weakestSubject.sessionCount === 1 ? '' : 's'} (${metrics.weakestSubject.totalHours.toFixed(1)}h total).`
      );
      highlights.push({
        label: 'Lowest Confidence',
        value: `${metrics.weakestSubject.subject} (${metrics.weakestSubject.avgConfidence.toFixed(1)}/5)`,
      });
    }

    if (neglected.length > 0) {
      const list = neglected
        .map((n) => `${n.subject} (${n.daysSinceLastStudied} days ago)`)
        .join(', ');
      parts.push(
        `Subjects paused for 3+ days: ${list}. Scheduling a 25-minute review block today will clear these inactivity alerts.`
      );
      highlights.push({
        label: '3+ Day Pause',
        value: `${neglected.length} subject${neglected.length > 1 ? 's' : ''}`,
      });
    } else {
      parts.push('All of your active subjects have been studied within the last 3 days.');
    }

    return { text: parts.join(' '), highlights };
  }

  // 2. Weekly goal / How to reach target
  if (
    q.includes('goal') ||
    q.includes('target') ||
    q.includes('reach') ||
    q.includes('remaining') ||
    q.includes('plan') ||
    q.includes('how much')
  ) {
    if (metrics.weeklyHoursRemaining <= 0) {
      const extra = metrics.last7DaysHours - metrics.weeklyGoalHours;
      return {
        text: `You have already completed your ${metrics.weeklyGoalHours}h weekly goal with ${metrics.last7DaysHours.toFixed(1)} hours logged in the last 7 days (${extra.toFixed(1)}h above target). Keep your momentum steady or focus a light 25-minute session on ${metrics.weakestSubject ? metrics.weakestSubject.subject : 'your weakest topic'}.`,
        highlights: [
          { label: 'Last 7 Days', value: `${metrics.last7DaysHours.toFixed(1)}h` },
          { label: 'Weekly Target', value: `${metrics.weeklyGoalHours}h (Met)` },
        ],
      };
    }

    const rem = metrics.weeklyHoursRemaining;
    const remMinutes = Math.round(rem * 60);
    const pomodoros = Math.ceil(remMinutes / 25);
    const perDay3 = (remMinutes / 3);
    const targetSubject =
      neglected[0]?.subject ?? metrics.weakestSubject?.subject ?? 'your priority subject';

    return {
      text: `You need ${rem.toFixed(1)} more hours (${formatDurationReadable(remMinutes)}) to reach your ${metrics.weeklyGoalHours}h weekly goal. That equals ${pomodoros} Focus Timer blocks of 25 minutes—for example, about ${formatDurationReadable(Math.ceil(perDay3))} per day over the next 3 days. Prioritize ${targetSubject} first.`,
      highlights: [
        { label: 'Hours Remaining', value: `${rem.toFixed(1)}h` },
        { label: '25m Focus Blocks', value: `${pomodoros} blocks` },
        { label: 'Top Priority', value: targetSubject },
      ],
    };
  }

  // 3. Weekly performance summary
  if (
    q.includes('summary') ||
    q.includes('summarise') ||
    q.includes('summarize') ||
    q.includes('weekly') ||
    q.includes('week') ||
    q.includes('report') ||
    q.includes('performance')
  ) {
    const top = metrics.subjectBreakdown[0];
    const avgConf =
      sessions.reduce((acc, s) => acc + s.confidence, 0) / sessions.length;

    const attClause =
      attStats.percentage !== null
        ? ` Attendance stands at ${attStats.percentage.toFixed(1)}% (${attStats.present} present, ${attStats.absent} absent, ${attStats.holiday} holidays excluded).`
        : '';

    return {
      text: `Over the last 7 days (including today), you logged ${metrics.last7DaysHours.toFixed(1)} hours toward your ${metrics.weeklyGoalHours}h target (${metrics.weeklyProgressPercent.toFixed(0)}% complete). Today you studied ${metrics.todayHours.toFixed(1)}h. Across ${sessions.length} total sessions, your most-studied subject is ${top ? `${top.subject} (${top.totalHours.toFixed(1)}h)` : 'none yet'}, with an overall average confidence of ${avgConf.toFixed(1)}/5 and a current streak of ${metrics.currentStreakDays} day${metrics.currentStreakDays === 1 ? '' : 's'}.${attClause}`,
      highlights: [
        { label: 'Last 7 Days', value: `${metrics.last7DaysHours.toFixed(1)} / ${metrics.weeklyGoalHours}h` },
        { label: 'Today', value: `${metrics.todayHours.toFixed(1)}h` },
        { label: 'Active Streak', value: `${metrics.currentStreakDays} days` },
      ],
    };
  }

  // 4. Attendance questions
  if (q.includes('attend') || q.includes('absent') || q.includes('present') || q.includes('holiday')) {
    if (attStats.totalMarked === 0) {
      return {
        text: 'You have not marked any attendance records yet. Open the Attendance tab to mark Present, Absent, or Holiday dates on the monthly calendar.',
      };
    }
    const pctText =
      attStats.percentage !== null ? `${attStats.percentage.toFixed(1)}%` : 'N/A';
    return {
      text: `Your saved attendance rate is ${pctText} across ${attStats.workingDays} class days (${attStats.present} Present, ${attStats.absent} Absent). You also have ${attStats.holiday} Holiday day${attStats.holiday === 1 ? '' : 's'} marked, which are excluded from absence calculations.`,
      highlights: [
        { label: 'Attendance Rate', value: pctText },
        { label: 'Present / Absent', value: `${attStats.present} / ${attStats.absent}` },
        { label: 'Holidays Excluded', value: `${attStats.holiday}` },
      ],
    };
  }

  // 5. Levels & Badges
  if (q.includes('level') || q.includes('badge') || q.includes('rank') || q.includes('xp')) {
    const unlockedCount = metrics.badges.filter((b) => b.unlocked).length;
    const { current, next, hoursToNext } = metrics.levelProgress;
    const nextText = next
      ? `${hoursToNext.toFixed(1)}h more to reach Level ${next.level} (${next.name}).`
      : 'You have reached the highest rank: Legend.';
    return {
      text: `You are currently Level ${current.level} — ${current.name} with ${metrics.totalHours.toFixed(1)} cumulative study hours. ${nextText} You have unlocked ${unlockedCount} of ${metrics.badges.length} badges.`,
      highlights: [
        { label: 'Current Rank', value: `Lv.${current.level} ${current.name}` },
        { label: 'Total Hours', value: `${metrics.totalHours.toFixed(1)}h` },
        { label: 'Badges', value: `${unlockedCount} / ${metrics.badges.length}` },
      ],
    };
  }

  // 6. Default helpful progress overview
  const latest = [...sessions].sort((a, b) => b.date.localeCompare(a.date))[0];
  const alertNote =
    neglected.length > 0
      ? `Heads up: ${neglected[0].subject} has not been studied for ${neglected[0].daysSinceLastStudied} days.`
      : 'No subjects are overdue right now.';

  return {
    text: `Here is your snapshot from saved local data: ${metrics.last7DaysHours.toFixed(1)}h studied in the last 7 days (${metrics.weeklyHoursRemaining > 0 ? `${metrics.weeklyHoursRemaining.toFixed(1)}h left for your ${metrics.weeklyGoalHours}h goal` : 'weekly goal complete'}), ${metrics.totalHours.toFixed(1)}h cumulative at Level ${metrics.levelProgress.current.level} (${metrics.levelProgress.current.name}). Latest session: ${latest.subject} on ${formatDisplayDate(latest.date)}. ${alertNote}`,
    highlights: [
      { label: '7-Day Total', value: `${metrics.last7DaysHours.toFixed(1)}h` },
      { label: 'Cumulative', value: `${metrics.totalHours.toFixed(1)}h` },
      {
        label: 'Weakest Subject',
        value: metrics.weakestSubject ? metrics.weakestSubject.subject : 'None',
      },
    ],
  };
}
