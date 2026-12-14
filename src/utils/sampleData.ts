import { AttendanceRecord, StudySession } from '../types/study';
import { getTodayISO, shiftISODate } from './dateUtils';

export function createSampleSessions(todayISO = getTodayISO()): StudySession[] {
  const now = Date.now();
  const entries: Array<Omit<StudySession, 'id' | 'date' | 'createdAt' | 'isSample'> & { offsetDays: number }> = [
    {
      offsetDays: 0,
      subject: 'Data Structures',
      durationMinutes: 90,
      confidence: 4,
      notes: 'Binary search trees and AVL rotations practice',
    },
    {
      offsetDays: 0,
      subject: 'Calculus II',
      durationMinutes: 60,
      confidence: 3,
      notes: 'Integration by parts problem set',
    },
    {
      offsetDays: -1,
      subject: 'Organic Chemistry',
      durationMinutes: 75,
      confidence: 2,
      notes: 'Stereochemistry & SN1/SN2 mechanisms review',
    },
    {
      offsetDays: -1,
      subject: 'Data Structures',
      durationMinutes: 60,
      confidence: 5,
      notes: 'Graph BFS and shortest path implementation',
    },
    {
      offsetDays: -2,
      subject: 'Calculus II',
      durationMinutes: 80,
      confidence: 3,
      notes: 'Improper integrals and convergence tests',
    },
    {
      offsetDays: -4,
      subject: 'Physics: Electromagnetism',
      durationMinutes: 70,
      confidence: 3,
      notes: 'Gauss law and electric flux derivations',
    },
    {
      offsetDays: -5,
      subject: 'World History',
      durationMinutes: 50,
      confidence: 4,
      notes: 'Industrial revolution primary source readings',
    },
    {
      offsetDays: -6,
      subject: 'Organic Chemistry',
      durationMinutes: 65,
      confidence: 2,
      notes: 'Alkene addition reactions flashcards',
    },
    {
      offsetDays: -8,
      subject: 'Data Structures',
      durationMinutes: 110,
      confidence: 4,
      notes: 'Dynamic programming memoization drills',
    },
    {
      offsetDays: -10,
      subject: 'Calculus II',
      durationMinutes: 95,
      confidence: 4,
      notes: 'Taylor series approximations',
    },
    {
      offsetDays: -12,
      subject: 'Physics: Electromagnetism',
      durationMinutes: 85,
      confidence: 3,
      notes: 'Capacitors and dielectrics lab prep',
    },
    {
      offsetDays: -15,
      subject: 'World History',
      durationMinutes: 60,
      confidence: 5,
      notes: 'Essay outline on post-war reconstruction',
    },
  ];

  return entries.map((item, idx) => ({
    id: `sample-session-${idx + 1}-${now}`,
    date: shiftISODate(todayISO, item.offsetDays),
    subject: item.subject,
    durationMinutes: item.durationMinutes,
    confidence: item.confidence,
    notes: item.notes,
    createdAt: now - idx * 60000,
    isSample: true,
  }));
}

export function createSampleAttendance(todayISO = getTodayISO()): Record<string, AttendanceRecord> {
  const records: Record<string, AttendanceRecord> = {};
  const now = Date.now();

  for (let offset = -14; offset <= 0; offset++) {
    const dateISO = shiftISODate(todayISO, offset);
    const [y, m, d] = dateISO.split('-').map(Number);
    const weekday = new Date(y, m - 1, d).getDay();

    if (weekday === 0) {
      records[dateISO] = {
        date: dateISO,
        status: 'holiday',
        note: 'Sunday break',
        isSample: true,
        updatedAt: now,
      };
    } else if (offset === -6) {
      records[dateISO] = {
        date: dateISO,
        status: 'absent',
        note: 'Missed morning lecture',
        isSample: true,
        updatedAt: now,
      };
    } else if (offset === -11) {
      records[dateISO] = {
        date: dateISO,
        status: 'holiday',
        note: 'Campus study day',
        isSample: true,
        updatedAt: now,
      };
    } else {
      records[dateISO] = {
        date: dateISO,
        status: 'present',
        isSample: true,
        updatedAt: now,
      };
    }
  }

  return records;
}
