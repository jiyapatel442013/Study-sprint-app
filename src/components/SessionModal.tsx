import React, { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { StudySession } from '../types/study';
import { getTodayISO, isFutureISODate, isValidISODate } from '../utils/dateUtils';

interface SessionModalProps {
  isOpen: boolean;
  editingSession: StudySession | null;
  existingSubjects: string[];
  prefillDuration?: number;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    date: string;
    subject: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    notes?: string;
  }) => void;
}

const CONFIDENCE_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Struggling',
  2: 'Uncertain',
  3: 'Moderate',
  4: 'Confident',
  5: 'Mastered',
};

export const SessionModal: React.FC<SessionModalProps> = ({
  isOpen,
  editingSession,
  existingSubjects,
  prefillDuration,
  onClose,
  onSave,
}) => {
  const [date, setDate] = useState(getTodayISO());
  const [subject, setSubject] = useState('');
  const [durationStr, setDurationStr] = useState('45');
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingSession) {
      setDate(editingSession.date);
      setSubject(editingSession.subject);
      setDurationStr(String(editingSession.durationMinutes));
      setConfidence(editingSession.confidence);
      setNotes(editingSession.notes ?? '');
    } else {
      setDate(getTodayISO());
      setSubject('');
      setDurationStr(prefillDuration ? String(prefillDuration) : '45');
      setConfidence(3);
      setNotes('');
    }
    setError(null);
  }, [isOpen, editingSession, prefillDuration]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const todayISO = getTodayISO();

    if (!date.trim()) {
      setError('Please select a study date.');
      return;
    }
    if (!isValidISODate(date)) {
      setError('Please enter a valid calendar date.');
      return;
    }
    if (isFutureISODate(date, todayISO)) {
      setError('Future dates are not allowed. Choose today or an earlier date.');
      return;
    }

    const cleanSubject = subject.trim();
    if (!cleanSubject) {
      setError('Subject name cannot be blank.');
      return;
    }
    if (cleanSubject.length > 60) {
      setError('Subject name must be 60 characters or fewer.');
      return;
    }

    if (!durationStr.trim()) {
      setError('Please enter the study duration in minutes.');
      return;
    }
    const parsedDuration = Number(durationStr);
    if (!Number.isFinite(parsedDuration) || !Number.isInteger(parsedDuration)) {
      setError('Duration must be a whole number of minutes.');
      return;
    }
    if (parsedDuration <= 0) {
      setError('Duration must be greater than 0 minutes.');
      return;
    }
    if (parsedDuration > 960) {
      setError('Single session duration cannot exceed 960 minutes (16 hours).');
      return;
    }

    onSave({
      id: editingSession?.id,
      date,
      subject: cleanSubject,
      durationMinutes: parsedDuration,
      confidence,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2
            id="session-modal-title"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {editingSession ? 'Edit Study Session' : 'Log Study Session'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="session-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Date
              </label>
              <input
                id="session-date"
                type="date"
                max={getTodayISO()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setError(null);
                }}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label
                htmlFor="session-duration"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Duration (minutes)
              </label>
              <input
                id="session-duration"
                type="number"
                min={1}
                max={960}
                step={1}
                placeholder="e.g. 45"
                value={durationStr}
                onChange={(e) => {
                  setDurationStr(e.target.value);
                  setError(null);
                }}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="session-subject"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Subject
            </label>
            <input
              id="session-subject"
              type="text"
              placeholder="e.g. Calculus II, Data Structures"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setError(null);
              }}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
            {existingSubjects.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {existingSubjects.slice(0, 8).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => {
                      setSubject(sub);
                      setError(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${
                      subject.trim().toLowerCase() === sub.toLowerCase()
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Confidence Rating (1–5)
              </span>
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {confidence}/5 · {CONFIDENCE_LABELS[confidence]}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as const).map((rating) => {
                const active = confidence === rating;
                return (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setConfidence(rating)}
                    className={`h-11 rounded-xl text-sm font-semibold tabular-nums border transition-colors ${
                      active
                        ? rating <= 2
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {rating}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="session-notes"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Topic or Notes (optional)
            </label>
            <input
              id="session-notes"
              type="text"
              placeholder="Chapters covered or key takeaways"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-11 px-6 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
            >
              {editingSession ? 'Save Changes' : 'Save Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
