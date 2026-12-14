import { useCallback, useEffect, useRef, useState } from 'react';

export type TimerMode = 'focus' | 'short-break' | 'long-break';

export const TIMER_DURATIONS_SEC: Record<TimerMode, number> = {
  focus: 25 * 60,
  'short-break': 5 * 60,
  'long-break': 15 * 60,
};

export const TIMER_LABELS: Record<TimerMode, string> = {
  focus: 'Focus Session',
  'short-break': 'Short Break',
  'long-break': 'Long Break',
};

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.12, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.46);
    });
  } catch {
    // Ignore audio context errors when autoplay is blocked
  }
}

export interface PendingTimerCompletion {
  mode: TimerMode;
  durationMinutes: number;
  completedAt: number;
}

export function useFocusTimer() {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(TIMER_DURATIONS_SEC.focus);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completionNotice, setCompletionNotice] =
    useState<PendingTimerCompletion | null>(null);

  const endTimestampRef = useRef<number | null>(null);

  const switchMode = useCallback((nextMode: TimerMode) => {
    setIsRunning(false);
    endTimestampRef.current = null;
    setMode(nextMode);
    setSecondsLeft(TIMER_DURATIONS_SEC[nextMode]);
  }, []);

  const start = useCallback(() => {
    if (secondsLeft <= 0) {
      const fresh = TIMER_DURATIONS_SEC[mode];
      setSecondsLeft(fresh);
      endTimestampRef.current = Date.now() + fresh * 1000;
    } else {
      endTimestampRef.current = Date.now() + secondsLeft * 1000;
    }
    setCompletionNotice(null);
    setIsRunning(true);
  }, [mode, secondsLeft]);

  const pause = useCallback(() => {
    if (endTimestampRef.current) {
      const rem = Math.max(0, Math.ceil((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
    }
    endTimestampRef.current = null;
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    endTimestampRef.current = null;
    setSecondsLeft(TIMER_DURATIONS_SEC[mode]);
    setCompletionNotice(null);
  }, [mode]);

  const dismissCompletion = useCallback(() => {
    setCompletionNotice(null);
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      if (!endTimestampRef.current) return;
      const rem = Math.max(0, Math.ceil((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem <= 0) {
        setIsRunning(false);
        endTimestampRef.current = null;
        playCompletionChime();
        setCompletionNotice({
          mode,
          durationMinutes: Math.round(TIMER_DURATIONS_SEC[mode] / 60),
          completedAt: Date.now(),
        });
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [isRunning, mode]);

  const totalSeconds = TIMER_DURATIONS_SEC[mode];
  const progressPercent = ((totalSeconds - secondsLeft) / totalSeconds) * 100;

  return {
    mode,
    secondsLeft,
    totalSeconds,
    progressPercent,
    isRunning,
    completionNotice,
    switchMode,
    start,
    pause,
    reset,
    dismissCompletion,
  };
}
