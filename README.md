# StudySprint — Smart Study Planner

**StudySprint** is a responsive, offline-capable student productivity dashboard built to help students log study sessions, track academic attendance, analyze daily/weekly/monthly trends, build consistency with levels and badges, and stay focused with a Pomodoro timer.

---

## Features

- **Study Session Tracker**: Log sessions with date, subject, duration (minutes), confidence rating (1–5), and optional notes. Supports editing, deleting, newest-first ordering, and strict client-side validation (rejects blank fields, negative/zero/impossible durations, invalid dates, and future dates).
- **Dynamic Dashboard**: Displays today's study hours, rolling 7-day study hours (today + previous 6 calendar days), cumulative study hours, editable weekly study goal with progress bar, subject-wise study breakdown chart, weakest subject focus based on confidence ratings, and recent sessions.
- **Live Smart Alerts**: Automatically alerts when any subject has not been studied for 3+ days and calculates exact hours remaining to hit the weekly target. Alerts recalculate immediately when sessions or targets change.
- **Search & Filters**: Filter study history by subject, custom date range (`From` / `To`), and keyword search with a one-click `Clear Filters` reset.
- **Daily, Weekly & Monthly Analytics**: Dedicated analytics page with segmented timeframe tabs, interactive SVG bar charts, weekly target reference line, and clickable daily subject-wise breakdown.
- **Attendance Tracker**: Separate attendance calendar supporting `Present`, `Absent`, and `Holiday` states, record editing, monthly attendance reports, and attendance percentage calculation that excludes holidays from absences.
- **Levels & Badges Gamification**: Seven progression tiers (`Beginner` to `Legend` at 500+ hours) and six auto-calculated achievement badges (`First Step`, `Consistency Star`, `Bookworm`, `Diamond Mind`, `Goal Crusher`, `Study Legend`) that recalculate cleanly on edit or deletion with zero duplicates.
- **Sprint AI (Local Assistant)**: Rule-based, on-device study advisor that reads saved browser data to answer questions about weekly progress, weakest subjects, inactivity alerts, attendance, and goal planning—with zero external API calls.
- **Focus Timer**: Pomodoro-style timer with `25m Focus`, `5m Short Break`, and `15m Long Break` modes, Start/Pause/Reset controls, completion chime + visual alert, and explicit user confirmation before logging completed focus time.
- **Light & Dark Mode + Optional Demo Data**: Full dual-theme support and clearly labeled optional sample data that can be removed without deleting genuine user entries.

---

## Technology Stack

- **Frontend Framework**: React 19 with TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (with `@custom-variant dark` class-based theming)
- **Icons**: Lucide React (`lucide-react`)
- **Charts**: Custom responsive inline SVG charts

---

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the development server**:
   ```bash
   npm run dev
   ```
3. **Type-check and lint**:
   ```bash
   npm run lint
   ```
4. **Build for production**:
   ```bash
   npm run build
   ```

---

## Data Storage Explanation

StudySprint is 100% client-side with **no backend, login, or external database**:

- `studysprint_sessions_v1`: Array of saved `StudySession` objects.
- `studysprint_attendance_v1`: Map of `YYYY-MM-DD` keys to `AttendanceRecord` objects (stored separately from study sessions).
- `studysprint_weekly_goal_v1`: Numeric weekly target in hours.
- `studysprint_theme_v1`: User's `'light'` or `'dark'` theme preference.
- `studysprint_sample_initialized_v1`: Tracks first-visit sample data initialization so removed demo data does not reappear on refresh.

All data persists automatically across page refreshes and browser restarts via `window.localStorage` and remains usable offline after initial assets load.

---

## AI Tools Used

- **Sprint AI (In-App)**: Built as a deterministic, local rule-based assistant (`src/utils/sprintAiEngine.ts`) that inspects saved browser data offline. No external LLM API or secret keys are used.
- **Development Assistance**: AI coding assistance was used to scaffold TypeScript modules, Tailwind UI layouts, and calculation helpers.

---

## Libraries Used

| Library | Purpose |
| --- | --- |
| `react` / `react-dom` | UI component architecture and state management |
| `typescript` | Static type safety across models, hooks, and components |
| `tailwindcss` / `@tailwindcss/vite` | Responsive utility-first styling and light/dark theming |
| `lucide-react` | Crisp UI icons across navigation, alerts, timer, and badges |
| `vite` | Fast development server and production bundling |

---

## Screenshots

- **Dashboard View**: Overview KPIs, rolling 7-day weekly goal progress, smart alerts, subject chart, and weakest subject card.
- **Study Log View**: Search bar, subject dropdown, date-range filters, and editable session history.
- **Analytics View**: Daily, Weekly, and Monthly interactive charts and daily subject breakdown.
- **Attendance View**: Monthly calendar with Present/Absent/Holiday markers and percentage report.
- **Focus & Ranks View**: 25/5/15 Focus Timer with confirmation prompt, 7 rank tiers, and 6 achievement badges.
- **Sprint AI View**: Local rule-based chat advisor with quick-prompt buttons and data highlights.
