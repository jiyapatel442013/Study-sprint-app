import React from 'react';
import { StudySession } from '../types/study';
import { formatDisplayDate, formatDurationReadable } from '../utils/dateUtils';

interface DeleteConfirmModalProps {
  session: StudySession | null;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  session,
  onCancel,
  onConfirm,
}) => {
  if (!session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl">
        <h2
          id="delete-modal-title"
          className="text-base font-bold text-slate-900 dark:text-slate-100"
        >
          Delete Study Session?
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Are you sure you want to remove{' '}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {session.subject}
          </span>{' '}
          ({formatDurationReadable(session.durationMinutes)} on{' '}
          {formatDisplayDate(session.date, true)})? Dashboard totals, alerts, levels, and badges will recalculate automatically.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 px-4 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(session.id)}
            className="h-10 px-5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold transition-colors"
          >
            Delete Session
          </button>
        </div>
      </div>
    </div>
  );
};
