import React, { useState } from 'react';
import { SubjectSummary } from '../../types/study';
import { DailySeriesPoint, PeriodSeriesPoint } from '../../utils/studyCalculations';

const SUBJECT_COLORS = [
  '#4F46E5', // Indigo 600
  '#F43F5E', // Coral / Rose 500
  '#6366F1', // Indigo 500
  '#FB7185', // Coral Light
  '#0EA5E9', // Sky 500
  '#8B5CF6', // Violet 500
  '#14B8A6', // Teal 500
  '#F59E0B', // Amber 500
];

export function getSubjectColor(index: number): string {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
}

interface SubjectBarChartProps {
  subjects: SubjectSummary[];
  onSelectSubject?: (subject: string) => void;
}

export const SubjectBarChart: React.FC<SubjectBarChartProps> = ({
  subjects,
  onSelectSubject,
}) => {
  if (subjects.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Log a study session to see subject distribution.
      </div>
    );
  }

  const maxMinutes = Math.max(...subjects.map((s) => s.totalMinutes), 1);

  return (
    <div className="space-y-3.5" role="list" aria-label="Subject-wise study hours">
      {subjects.map((sub, idx) => {
        const widthPct = Math.max(4, (sub.totalMinutes / maxMinutes) * 100);
        const color = getSubjectColor(idx);
        const isLowConf = sub.avgConfidence < 3;

        return (
          <div
            key={sub.subject}
            role="listitem"
            className="group"
          >
            <div className="flex items-baseline justify-between gap-3 mb-1.5">
              {onSelectSubject ? (
                <button
                  type="button"
                  onClick={() => onSelectSubject(sub.subject)}
                  className="text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 text-left truncate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                >
                  {sub.subject}
                </button>
              ) : (
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                  {sub.subject}
                </span>
              )}
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {sub.totalHours.toFixed(1)}h
                </span>
                <span aria-hidden="true">·</span>
                <span>{sub.sharePercent.toFixed(0)}%</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    isLowConf
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  Conf {sub.avgConfidence.toFixed(1)}/5
                </span>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300 ease-out"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface TrendChartPoint {
  key: string;
  label: string;
  subLabel: string;
  hours: number;
  sessionCount?: number;
}

interface TrendBarChartProps {
  title: string;
  data: TrendChartPoint[];
  accent?: 'indigo' | 'coral';
  goalLineHours?: number;
}

export const TrendBarChart: React.FC<TrendBarChartProps> = ({
  title,
  data,
  accent = 'indigo',
  goalLineHours,
}) => {
  const [activeKey, setActiveKey] = useState<string | null>(
    data.length > 0 ? data[data.length - 1].key : null
  );

  const selectedPoint =
    data.find((d) => d.key === activeKey) ?? data[data.length - 1] ?? null;

  const maxVal = Math.max(
    ...data.map((d) => d.hours),
    goalLineHours ?? 0,
    1
  );
  // Nice rounded Y ceiling
  const yCeiling = maxVal <= 2 ? 2 : maxVal <= 5 ? 5 : Math.ceil(maxVal / 5) * 5;
  const barColor = accent === 'coral' ? '#F43F5E' : '#4F46E5';
  const barMuted = accent === 'coral' ? 'rgba(244, 63, 94, 0.72)' : 'rgba(79, 70, 229, 0.78)';

  const svgWidth = 640;
  const svgHeight = 220;
  const padLeft = 36;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const barStep = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.min(34, Math.max(10, barStep * 0.56));

  const ticks = [0, yCeiling * 0.5, yCeiling];

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {selectedPoint && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {selectedPoint.subLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {selectedPoint.hours.toFixed(1)}h
            </span>
            {selectedPoint.sessionCount !== undefined && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {selectedPoint.sessionCount} session
                  {selectedPoint.sessionCount === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[380px] h-56 select-none"
          role="img"
          aria-label={title}
        >
          {/* Horizontal grid lines */}
          {ticks.map((t) => {
            const y = padTop + plotH - (t / yCeiling) * plotH;
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                  strokeDasharray={t === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {t % 1 === 0 ? `${t}h` : `${t.toFixed(1)}h`}
                </text>
              </g>
            );
          })}

          {/* Optional Goal dashed line */}
          {goalLineHours !== undefined && goalLineHours > 0 && goalLineHours <= yCeiling && (
            <g>
              <line
                x1={padLeft}
                y1={padTop + plotH - (goalLineHours / yCeiling) * plotH}
                x2={svgWidth - padRight}
                y2={padTop + plotH - (goalLineHours / yCeiling) * plotH}
                stroke="#F43F5E"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text
                x={svgWidth - padRight}
                y={padTop + plotH - (goalLineHours / yCeiling) * plotH - 5}
                textAnchor="end"
                className="fill-rose-500 text-[10px] font-medium"
              >
                Goal {goalLineHours}h
              </text>
            </g>
          )}

          {/* Bars */}
          {data.map((d, idx) => {
            const cx = padLeft + idx * barStep + barStep / 2;
            const rawH = (d.hours / yCeiling) * plotH;
            const barH = d.hours > 0 ? Math.max(4, rawH) : 2;
            const x = cx - barW / 2;
            const y = padTop + plotH - barH;
            const isSelected = selectedPoint?.key === d.key;

            // Show every label when <= 8 points, else alternate labels cleanly
            const showLabel =
              data.length <= 8 || idx % 2 === 0 || idx === data.length - 1;

            return (
              <g
                key={d.key}
                className="cursor-pointer"
                onMouseEnter={() => setActiveKey(d.key)}
                onClick={() => setActiveKey(d.key)}
              >
                {/* Invisible wider hit zone */}
                <rect
                  x={padLeft + idx * barStep}
                  y={padTop}
                  width={barStep}
                  height={plotH + padBottom}
                  fill="transparent"
                />
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={4}
                  fill={d.hours === 0 ? 'currentColor' : isSelected ? barColor : barMuted}
                  className={
                    d.hours === 0
                      ? 'text-slate-200 dark:text-slate-800 transition-opacity'
                      : 'transition-opacity'
                  }
                  opacity={selectedPoint && !isSelected && d.hours > 0 ? 0.65 : 1}
                />
                {showLabel && (
                  <text
                    x={cx}
                    y={svgHeight - 10}
                    textAnchor="middle"
                    className={`text-[10px] ${
                      isSelected
                        ? 'fill-slate-900 dark:fill-slate-100 font-semibold'
                        : 'fill-slate-500 dark:fill-slate-400'
                    }`}
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

interface DailySubjectBreakdownChartProps {
  dailyData: DailySeriesPoint[];
  selectedDateISO: string;
  onSelectDate: (dateISO: string) => void;
}

export const DailySubjectBreakdownChart: React.FC<DailySubjectBreakdownChartProps> = ({
  dailyData,
  selectedDateISO,
  onSelectDate,
}) => {
  // Collect all subjects appearing in the window
  const subjectTotals = new Map<string, number>();
  for (const day of dailyData) {
    for (const [subj, mins] of Object.entries(day.bySubject)) {
      subjectTotals.set(subj, (subjectTotals.get(subj) || 0) + mins);
    }
  }
  const allSubjects = Array.from(subjectTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  const maxMinutes = Math.max(...dailyData.map((d) => d.totalMinutes), 60);
  const selectedDay =
    dailyData.find((d) => d.dateISO === selectedDateISO) ?? dailyData[dailyData.length - 1];

  const selectedEntries = selectedDay
    ? Object.entries(selectedDay.bySubject).sort((a, b) => b[1] - a[1])
    : [];

  return (
    <div className="space-y-5">
      {/* Stacked vertical bars per day */}
      <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 items-end h-44 pt-4">
        {dailyData.map((day) => {
          const isSelected = day.dateISO === selectedDateISO;
          const totalHeightPct =
            day.totalMinutes > 0 ? Math.max(8, (day.totalMinutes / maxMinutes) * 100) : 0;

          return (
            <button
              key={day.dateISO}
              type="button"
              onClick={() => onSelectDate(day.dateISO)}
              className={`group flex flex-col items-center h-full justify-end rounded-lg p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isSelected
                  ? 'bg-indigo-50 dark:bg-indigo-950/50'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
              title={`${day.label}: ${day.totalHours.toFixed(1)}h`}
            >
              <div className="w-full flex-1 flex flex-col justify-end items-center">
                {day.totalMinutes > 0 ? (
                  <div
                    className="w-full max-w-[20px] rounded-md overflow-hidden flex flex-col-reverse"
                    style={{ height: `${totalHeightPct}%` }}
                  >
                    {allSubjects.map((subj, idx) => {
                      const mins = day.bySubject[subj] || 0;
                      if (mins === 0) return null;
                      const segPct = (mins / day.totalMinutes) * 100;
                      return (
                        <div
                          key={subj}
                          style={{
                            height: `${segPct}%`,
                            backgroundColor: getSubjectColor(idx),
                          }}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="w-full max-w-[20px] h-1 rounded bg-slate-200 dark:bg-slate-800" />
                )}
              </div>
              <span
                className={`mt-1.5 text-[10px] tabular-nums ${
                  isSelected
                    ? 'font-semibold text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {day.dateISO.slice(8)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Subject Breakdown */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Breakdown for {selectedDay?.label}
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            Total: {selectedDay ? selectedDay.totalHours.toFixed(2) : '0.00'} hrs
          </span>
        </div>

        {selectedEntries.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No study sessions recorded on {selectedDay?.label}.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {selectedEntries.map(([subj, mins]) => {
              const colorIdx = allSubjects.indexOf(subj);
              const color = getSubjectColor(colorIdx >= 0 ? colorIdx : 0);
              return (
                <div
                  key={subj}
                  className="flex items-center justify-between gap-3 py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {subj}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                    {mins}m ({(mins / 60).toFixed(1)}h)
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      {allSubjects.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2">
          {allSubjects.map((subj, idx) => (
            <div key={subj} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: getSubjectColor(idx) }}
              />
              <span>{subj}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export function toTrendPoints(points: PeriodSeriesPoint[]): TrendChartPoint[] {
  return points.map((p) => ({
    key: p.key,
    label: p.label,
    subLabel: p.subLabel,
    hours: p.totalHours,
    sessionCount: p.sessionCount,
  }));
}
