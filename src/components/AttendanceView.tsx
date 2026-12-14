import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Palmtree,
  Trash2,
} from 'lucide-react';
import { AttendanceRecord, AttendanceStatus } from '../types/study';
import {
  formatDisplayDate,
  formatMonthLabel,
  getMonthCalendarCells,
  getTodayISO,
} from '../utils/dateUtils';
import { calculateAttendanceStats } from '../utils/studyCalculations';

interface AttendanceViewProps {
  records: Record<string, AttendanceRecord>;
  onUpsertAttendance: (dateISO: string, status: AttendanceStatus, note?: string) => void;
  onRemoveAttendance: (dateISO: string) => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  records,
  onUpsertAttendance,
  onRemoveAttendance,
}) => {
  const todayISO = getTodayISO();
  const [todayY, todayM] = todayISO.split('-').map(Number);

  const [viewYear, setViewYear] = useState(todayY);
  const [viewMonthIndex, setViewMonthIndex] = useState(todayM - 1);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(todayISO);
  const [noteInput, setNoteInput] = useState<string>(records[todayISO]?.note ?? '');

  const currentYM = `${viewYear}-${String(viewMonthIndex + 1).padStart(2, '0')}`;

  const cells = useMemo(
    () => getMonthCalendarCells(viewYear, viewMonthIndex),
    [viewYear, viewMonthIndex]
  );

  const monthRecords = useMemo(
    () =>
      Object.values(records)
        .filter((r) => r.date.startsWith(currentYM))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [records, currentYM]
  );

  const monthStats = useMemo(
    () => calculateAttendanceStats(monthRecords),
    [monthRecords]
  );

  const overallStats = useMemo(
    () => calculateAttendanceStats(Object.values(records)),
    [records]
  );

  const selectedRecord = records[selectedDateISO];
  const isSelectedFuture = selectedDateISO > todayISO;

  const handleSelectDay = (dateISO: string) => {
    setSelectedDateISO(dateISO);
    setNoteInput(records[dateISO]?.note ?? '');
  };

  const handlePrevMonth = () => {
    if (viewMonthIndex === 0) {
      setViewYear((y) => y - 1);
      setViewMonthIndex(11);
    } else {
      setViewMonthIndex((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonthIndex === 11) {
      setViewYear((y) => y + 1);
      setViewMonthIndex(0);
    } else {
      setViewMonthIndex((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(todayY);
    setViewMonthIndex(todayM - 1);
    handleSelectDay(todayISO);
  };

  const handleMarkStatus = (status: AttendanceStatus) => {
    if (isSelectedFuture && status !== 'holiday') return;
    onUpsertAttendance(selectedDateISO, status, noteInput.trim() || undefined);
  };

  return (
    <div className="space-y-6">
      {/* Top Attendance KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Month Attendance
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {monthStats.percentage !== null ? `${monthStats.percentage.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {monthStats.workingDays > 0
              ? `${monthStats.present} of ${monthStats.workingDays} class days`
              : 'No class days marked'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Present Days (Month)
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {monthStats.present}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            All-time: {overallStats.present} present
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Absent Days (Month)
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-rose-500 dark:text-rose-400 tabular-nums">
            {monthStats.absent}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            All-time: {overallStats.absent} absent
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Holidays (Excluded)
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {monthStats.holiday}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Overall rate:{' '}
            {overallStats.percentage !== null ? `${overallStats.percentage.toFixed(1)}%` : '—'}
          </p>
        </div>
      </div>

      {/* Calendar + Selected Date Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {formatMonthLabel(viewYear, viewMonthIndex)}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tap any date to mark Present, Absent, or Holiday
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleJumpToday}
                className="h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {WEEKDAY_HEADERS.map((wd) => (
              <div
                key={wd}
                className="text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell) => {
              const rec = records[cell.dateISO];
              const isSelected = cell.dateISO === selectedDateISO;
              const isToday = cell.dateISO === todayISO;

              let statusBadge = '';
              let cellColor =
                'bg-slate-50/70 dark:bg-slate-800/40 text-slate-800 dark:text-slate-200 border-transparent';

              if (rec?.status === 'present') {
                statusBadge = 'P';
                cellColor =
                  'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800';
              } else if (rec?.status === 'absent') {
                statusBadge = 'A';
                cellColor =
                  'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800';
              } else if (rec?.status === 'holiday') {
                statusBadge = 'H';
                cellColor =
                  'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800';
              }

              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  onClick={() => handleSelectDay(cell.dateISO)}
                  className={`min-h-[52px] sm:min-h-[60px] rounded-xl border p-1.5 flex flex-col items-center justify-between transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${cellColor} ${
                    !cell.isCurrentMonth ? 'opacity-40' : ''
                  } ${
                    isSelected
                      ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-1 dark:ring-offset-slate-900'
                      : ''
                  }`}
                >
                  <span
                    className={`text-xs tabular-nums ${
                      isToday ? 'font-bold underline decoration-2 underline-offset-2' : 'font-medium'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  <span className="text-[10px] font-bold tracking-tight h-4 flex items-center">
                    {statusBadge || '·'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium">P = Present</span>
            <span className="font-medium text-rose-600 dark:text-rose-400">A = Absent</span>
            <span className="font-medium text-amber-600 dark:text-amber-400">
              H = Holiday (not counted as absence)
            </span>
          </div>
        </section>

        {/* Date Action & Monthly Report */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatDisplayDate(selectedDateISO, true)}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Current status:{' '}
                  <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                    {selectedRecord ? selectedRecord.status : 'Not marked'}
                  </span>
                  {selectedRecord?.isSample ? ' · Sample' : ''}
                </p>
              </div>
              {selectedRecord && (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveAttendance(selectedDateISO);
                    setNoteInput('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 py-1 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="attendance-note"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Optional note (e.g. Lab cancelled, Public holiday)
              </label>
              <input
                id="attendance-note"
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add a note for this date..."
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {isSelectedFuture && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Future dates can only be scheduled as Holidays. Present and Absent apply to today or past dates.
              </p>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={isSelectedFuture}
                onClick={() => handleMarkStatus('present')}
                className={`h-11 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  selectedRecord?.status === 'present'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-500'
                }`}
              >
                <CalendarCheck className="w-4 h-4 shrink-0" />
                <span>Present</span>
              </button>

              <button
                type="button"
                disabled={isSelectedFuture}
                onClick={() => handleMarkStatus('absent')}
                className={`h-11 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  selectedRecord?.status === 'absent'
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-rose-500'
                }`}
              >
                <CalendarX2 className="w-4 h-4 shrink-0" />
                <span>Absent</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkStatus('holiday')}
                className={`h-11 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  selectedRecord?.status === 'holiday'
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-500'
                }`}
              >
                <Palmtree className="w-4 h-4 shrink-0" />
                <span>Holiday</span>
              </button>
            </div>
          </section>

          {/* Monthly Attendance Report */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Monthly Attendance Report
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {monthRecords.length} record{monthRecords.length === 1 ? '' : 's'}
              </span>
            </div>

            {monthRecords.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No attendance entries marked for {formatMonthLabel(viewYear, viewMonthIndex)}.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                {monthRecords.map((rec) => (
                  <button
                    key={rec.date}
                    type="button"
                    onClick={() => handleSelectDay(rec.date)}
                    className={`w-full text-left px-6 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                      rec.date === selectedDateISO ? 'bg-indigo-50/50 dark:bg-indigo-950/30' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatDisplayDate(rec.date, true)}
                        {rec.isSample ? ' · Sample' : ''}
                      </p>
                      {rec.note && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {rec.note}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize shrink-0 ${
                        rec.status === 'present'
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : rec.status === 'absent'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
