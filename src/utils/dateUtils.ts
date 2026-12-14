/**
 * Local-timezone safe ISO date utilities (YYYY-MM-DD).
 * Avoids `new Date("YYYY-MM-DD")` UTC shifting bugs.
 */

export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return formatLocalDateISO(new Date());
}

export function parseISODate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [yStr, mStr, dStr] = dateStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function isValidISODate(dateStr: string): boolean {
  return parseISODate(dateStr) !== null;
}

export function isFutureISODate(dateStr: string, todayISO = getTodayISO()): boolean {
  if (!isValidISODate(dateStr)) return false;
  return dateStr > todayISO;
}

export function shiftISODate(dateStr: string, deltaDays: number): string {
  const dt = parseISODate(dateStr);
  if (!dt) return getTodayISO();
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDateISO(dt);
}

export function daysBetweenISO(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

export function formatDisplayDate(dateStr: string, includeYear = false): string {
  const dt = parseISODate(dateStr);
  if (!dt) return dateStr;
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
}

export function formatShortWeekday(dateStr: string): string {
  const dt = parseISODate(dateStr);
  if (!dt) return '';
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatMonthLabel(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortMonthYear(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return yearMonth;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });
}

export function getLastNDaysISO(n: number, endDateISO = getTodayISO()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(shiftISODate(endDateISO, -i));
  }
  return result;
}

export function getMonthCalendarCells(year: number, monthIndex: number): Array<{
  dateISO: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: Array<{ dateISO: string; dayNumber: number; isCurrentMonth: boolean }> = [];

  // Leading days from previous month
  for (let i = startWeekday - 1; i >= 0; i--) {
    const dt = new Date(year, monthIndex, -i);
    cells.push({
      dateISO: formatLocalDateISO(dt),
      dayNumber: dt.getDate(),
      isCurrentMonth: false,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex, d);
    cells.push({
      dateISO: formatLocalDateISO(dt),
      dayNumber: d,
      isCurrentMonth: true,
    });
  }

  // Trailing days to complete weeks (42 cells max or nearest multiple of 7)
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const trailing = 7 - remainder;
    for (let d = 1; d <= trailing; d++) {
      const dt = new Date(year, monthIndex + 1, d);
      cells.push({
        dateISO: formatLocalDateISO(dt),
        dayNumber: d,
        isCurrentMonth: false,
      });
    }
  }

  return cells;
}

export function formatMinutesAsHours(minutes: number): string {
  const hrs = minutes / 60;
  return `${hrs.toFixed(1)}h`;
}

export function formatDurationReadable(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
