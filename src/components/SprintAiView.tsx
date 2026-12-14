import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, User } from 'lucide-react';
import { AttendanceRecord, ChatMessage, DashboardMetrics, StudySession } from '../types/study';
import { generateLocalSprintAiReply } from '../utils/sprintAiEngine';

interface SprintAiViewProps {
  sessions: StudySession[];
  attendanceRecords: Record<string, AttendanceRecord>;
  metrics: DashboardMetrics;
}

const SUGGESTED_PROMPTS = [
  'Which subjects need more attention?',
  'How can I reach my weekly goal?',
  'Summarize my weekly performance',
  'How is my attendance and rank?',
];

export const SprintAiView: React.FC<SprintAiViewProps> = ({
  sessions,
  attendanceRecords,
  metrics,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initial = generateLocalSprintAiReply(
      'summary',
      sessions,
      attendanceRecords,
      metrics
    );
    return [
      {
        id: 'welcome-msg',
        role: 'assistant',
        content: `Welcome to Sprint AI — your local rule-based study advisor. ${initial.text}`,
        highlights: initial.highlights,
        timestamp: Date.now(),
      },
    ];
  });
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };

    const reply = generateLocalSprintAiReply(
      trimmed,
      sessions,
      attendanceRecords,
      metrics
    );

    const botMsg: ChatMessage = {
      id: `bot-${Date.now() + 1}`,
      role: 'assistant',
      content: reply.text,
      highlights: reply.highlights,
      timestamp: Date.now() + 1,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col h-[calc(100vh-11.5rem)] min-h-[480px] max-h-[760px] overflow-hidden">
      {/* Header with explicit local-assistant disclosure */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Sprint AI
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Local Rule-Based Assistant · Analyzes your saved browser data offline (no external AI API)
            </p>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isUser
                    ? 'bg-rose-500 text-white'
                    : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/70'
                }`}
              >
                <p>{msg.content}</p>
                {msg.highlights && msg.highlights.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700 flex flex-wrap gap-x-4 gap-y-1.5 text-xs tabular-nums">
                    {msg.highlights.map((h) => (
                      <div key={h.label}>
                        <span className="text-slate-500 dark:text-slate-400">{h.label}: </span>
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {h.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts & Input */}
      <div className="p-4 sm:px-6 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-slate-950/30">
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendQuestion(prompt)}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about weak subjects, weekly goal, progress, or attendance..."
            aria-label="Ask Sprint AI"
            className="flex-1 h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
};
