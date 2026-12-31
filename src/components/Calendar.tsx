import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CheckCircle2, Target, Flame } from 'lucide-react';
import { cn, getTodayISO, getDaysInMonth, getFirstDayOfMonth, addDays, formatDate, parseISODate } from '../utils/helpers';
import { useGymStore } from '../store';
import { Card } from './ui/Card';
import { Button } from './ui/Button';

interface CalendarProps {
  view?: 'both' | 'month' | 'year';
}

interface DayActivity {
  dateStr: string;
  workoutCount: number;
  setCount: number;
  volume: number;
  hasWorkout: boolean;
  planned: boolean;
  level: 0 | 1 | 2 | 3 | 4;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getIntensityLevel(workoutCount: number, setCount: number, volume: number, hasManualMark: boolean): 0 | 1 | 2 | 3 | 4 {
  if (workoutCount === 0 && !hasManualMark) return 0;
  if (workoutCount === 0 && hasManualMark) return 1;
  // Scale gradient cleanly by number of workouts AND session volume/sets
  if (workoutCount >= 3 || setCount >= 22 || volume >= 8000) return 4;
  if (workoutCount === 2 || setCount >= 12 || volume >= 4000) return 3;
  if (setCount >= 5 || volume >= 1000) return 2;
  return 1;
}

function computeMaxStreak(sortedActiveDates: string[]): number {
  if (sortedActiveDates.length === 0) return 0;
  let maxStreak = 1;
  let run = 1;
  for (let i = 1; i < sortedActiveDates.length; i++) {
    const prev = parseISODate(sortedActiveDates[i - 1]);
    const curr = parseISODate(sortedActiveDates[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays === 1) {
      run++;
      if (run > maxStreak) maxStreak = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }
  return maxStreak;
}

export const Calendar: React.FC<CalendarProps> = ({ view = 'both' }) => {
  const today = getTodayISO();
  const currentCalendarYear = new Date().getFullYear();

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedYear, setSelectedYear] = useState<number>(currentCalendarYear);

  const { workouts, gymDays, getStreak, getTotalGymDays, markGymDay, planGymDay, unmarkGymDay } = useGymStore();

  const monthYear = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthName = currentMonth.toLocaleString('default', { month: 'long' });

  const daysInMonth = getDaysInMonth(monthYear, month + 1);
  const firstDayOfMonth = getFirstDayOfMonth(monthYear, month + 1);
  const firstDayMonday = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  const streak = getStreak();
  const totalThisMonthYear = getTotalGymDays(monthYear);

  // Build live per-date activity map combining real completed workouts AND manual gymDay entries
  const activityMap = useMemo(() => {
    const map = new Map<string, DayActivity>();

    const ensure = (dateStr: string): DayActivity => {
      let entry = map.get(dateStr);
      if (!entry) {
        entry = {
          dateStr,
          workoutCount: 0,
          setCount: 0,
          volume: 0,
          hasWorkout: false,
          planned: false,
          level: 0,
        };
        map.set(dateStr, entry);
      }
      return entry;
    };

    const manualMarkedDates = new Set<string>();
    for (const day of gymDays) {
      const entry = ensure(day.date);
      if (day.hasWorkout) {
        entry.hasWorkout = true;
        manualMarkedDates.add(day.date);
      }
      if (day.planned && !entry.hasWorkout) {
        entry.planned = true;
      }
    }

    for (const w of workouts) {
      if (!w.completed) continue;
      const entry = ensure(w.date);
      entry.hasWorkout = true;
      entry.planned = false;
      entry.workoutCount += 1;

      for (const ex of w.exercises) {
        for (const s of ex.sets) {
          if (s.completed || s.weight > 0 || s.reps > 0) {
            entry.setCount += 1;
            entry.volume += (s.weight || 0) * (s.reps || 0);
          }
        }
      }
    }

    for (const [dateStr, entry] of map.entries()) {
      entry.level = getIntensityLevel(
        entry.workoutCount,
        entry.setCount,
        entry.volume,
        manualMarkedDates.has(dateStr)
      );
    }

    return map;
  }, [workouts, gymDays]);

  // All available years in dropdown (current year + any year with logged data)
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentCalendarYear]);
    for (const dateStr of activityMap.keys()) {
      const y = Number(dateStr.slice(0, 4));
      if (!Number.isNaN(y) && y > 2000 && y < 2100) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [activityMap, currentCalendarYear]);

  // Stats for selectedYear (LeetCode header metrics)
  const yearStats = useMemo(() => {
    const prefix = `${selectedYear}-`;
    let totalWorkoutsCount = 0;
    const activeDates: string[] = [];

    for (const [dateStr, entry] of activityMap.entries()) {
      if (!dateStr.startsWith(prefix) || !entry.hasWorkout) continue;
      activeDates.push(dateStr);
      totalWorkoutsCount += Math.max(1, entry.workoutCount);
    }

    activeDates.sort();
    return {
      totalWorkoutsCount,
      activeDays: activeDates.length,
      maxStreak: computeMaxStreak(activeDates),
    };
  }, [activityMap, selectedYear]);

  // Build 12 separate month blocks matching LeetCode's exact spacing & centered labels
  const monthBlocks = useMemo(() => {
    return MONTH_NAMES.map((label, mIdx) => {
      const totalDays = new Date(selectedYear, mIdx + 1, 0).getDate();
      // Sunday = 0 .. Saturday = 6 (matches LeetCode screenshot layout)
      const firstWeekday = new Date(selectedYear, mIdx, 1).getDay();
      const cells: (DayActivity | null)[] = [];

      for (let i = 0; i < firstWeekday; i++) {
        cells.push(null);
      }

      for (let d = 1; d <= totalDays; d++) {
        const dateStr = `${selectedYear}-${String(mIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const existing = activityMap.get(dateStr);
        cells.push(
          existing ?? {
            dateStr,
            workoutCount: 0,
            setCount: 0,
            volume: 0,
            hasWorkout: false,
            planned: false,
            level: 0,
          }
        );
      }

      // Pad trailing cells to full week columns so every month grid is rectangular
      while (cells.length % 7 !== 0) {
        cells.push(null);
      }

      const columns = cells.length / 7;
      return { label, monthIndex: mIdx, cells, columns };
    });
  }, [selectedYear, activityMap]);

  const getDayStatus = (dateStr: string) => {
    const entry = activityMap.get(dateStr);
    if (!entry) return 'empty';
    if (entry.hasWorkout) return 'workout';
    if (entry.planned) return 'planned';
    return 'empty';
  };

  const handleDayClick = (dateStr: string) => {
    const status = getDayStatus(dateStr);
    if (status === 'workout' || status === 'planned') {
      unmarkGymDay(dateStr);
    } else if (dateStr >= today) {
      planGymDay(dateStr);
    } else {
      markGymDay(dateStr);
    }
  };

  const renderMonthViewDay = (day: number) => {
    const dateStr = formatDate(new Date(monthYear, month, day));
    const isToday = dateStr === today;
    const isFuture = dateStr > today;
    const status = getDayStatus(dateStr);

    const baseClasses =
      'relative aspect-square flex flex-col items-center justify-center text-sm font-medium transition-colors duration-150 rounded-[2px] border';

    let variantClasses = '';
    let indicator = null;

    switch (status) {
      case 'workout':
        variantClasses = 'bg-[#55aef2]/20 border-[#55aef2]/50 text-[#edf6ff]';
        indicator = <CheckCircle2 className="w-3.5 h-3.5 text-[#55aef2]" />;
        break;
      case 'planned':
        variantClasses = 'bg-[#244e7d]/25 border-[#3c7cb8]/50 text-[#9fcbf2]';
        break;
      default:
        if (isToday) {
          variantClasses = 'bg-[#143659] border-[#55aef2] text-[#f0f7ff]';
        } else if (isFuture) {
          variantClasses = 'border-transparent text-[var(--sl-muted)] hover:bg-[var(--sl-surface-2)] cursor-pointer';
        } else {
          variantClasses = 'border-transparent text-[var(--sl-muted)] hover:bg-[var(--sl-surface-2)] cursor-pointer';
        }
    }

    return (
      <button
        onClick={() => handleDayClick(dateStr)}
        className={cn(baseClasses, variantClasses, isToday && 'ring-1 ring-[#85c9fa]')}
        aria-label={dateStr}
        aria-pressed={status === 'workout' || status === 'planned'}
      >
        <span>{day}</span>
        {indicator && <span className="mt-1">{indicator}</span>}
      </button>
    );
  };

  const weeks = useMemo(() => {
    const list: (number | null)[][] = [];
    let week: (number | null)[] = [];
    for (let i = 0; i < firstDayMonday; i++) week.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      week.push(day);
      if (week.length === 7) {
        list.push(week);
        week = [];
      }
    }
    while (week.length > 0 && week.length < 7) week.push(null);
    if (week.length > 0) list.push(week);
    return list;
  }, [daysInMonth, firstDayMonday]);

  const getLevelClass = (cell: DayActivity): string => {
    if (cell.planned && !cell.hasWorkout) {
      return 'bg-[#173654] border border-[#3a7cb8]';
    }
    switch (cell.level) {
      case 4:
        return 'bg-[#7cd1ff] shadow-[0_0_6px_rgba(124,209,255,0.45)]';
      case 3:
        return 'bg-[#3b98e6]';
      case 2:
        return 'bg-[#1e6eb0]';
      case 1:
        return 'bg-[#14436b]';
      default:
        return 'bg-[#e3eaf2] dark:bg-[#141f2f]';
    }
  };

  const formatTooltip = (cell: DayActivity): string => {
    const dateLabel = parseISODate(cell.dateStr).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    if (cell.hasWorkout) {
      const count = Math.max(1, cell.workoutCount);
      const volText = cell.volume > 0 ? ` · ${Math.round(cell.volume).toLocaleString()} vol` : '';
      const setsText = cell.setCount > 0 ? ` · ${cell.setCount} sets` : '';
      return `${count} workout${count !== 1 ? 's' : ''}${setsText}${volText} on ${dateLabel}`;
    }
    if (cell.planned) return `Planned session on ${dateLabel}`;
    return `No workouts on ${dateLabel}`;
  };

  return (
    <div className="space-y-6">
      {(view === 'both' || view === 'month') && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card padding="md" className="system-stat-card">
              <div className="flex items-center gap-3">
                <Flame className="w-5 h-5 text-[var(--sl-danger)]" />
                <div>
                  <p className="text-2xl font-semibold text-[var(--sl-text)] tabular-nums">{streak}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sl-muted)]">Day Streak</p>
                </div>
              </div>
            </Card>
            <Card padding="md" className="system-stat-card">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-[var(--sl-accent)]" />
                <div>
                  <p className="text-2xl font-semibold text-[var(--sl-text)] tabular-nums">{totalThisMonthYear}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sl-muted)]">Active Days ({monthYear})</p>
                </div>
              </div>
            </Card>
            <Card padding="md" className="system-stat-card">
              <div className="flex items-center gap-3">
                <Target className="w-5 h-5 text-[var(--sl-accent)]" />
                <div>
                  <p className="text-2xl font-semibold text-[var(--sl-text)] tabular-nums">
                    {Math.round(
                      (totalThisMonthYear /
                        (monthYear === currentCalendarYear
                          ? Math.max(1, Math.ceil((Date.now() - new Date(monthYear, 0, 1).getTime()) / 86400000 / 7))
                          : 52)) *
                        100
                    )}
                    %
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sl-muted)]">Weekly Consistency</p>
                </div>
              </div>
            </Card>
          </div>

          <Card padding="lg" className="system-panel">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-[var(--sl-border)]">
              <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(addDays(currentMonth, -31))} aria-label="Previous month">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-2.5">
                <CalendarIcon className="w-4 h-4 text-[var(--sl-accent)]" />
                <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--sl-text)]">
                  {monthName} {monthYear}
                </h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(addDays(currentMonth, 31))} aria-label="Next month">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                <div key={day} className="text-center font-mono text-[10px] uppercase text-[var(--sl-muted)] py-1.5">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="contents">
                  {week.map((day, dayIndex) => (
                    <div key={dayIndex} className="min-h-[68px]">
                      {day ? renderMonthViewDay(day) : <div className="aspect-square" />}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {/* LeetCode-style Annual Activity Heatmap (separated month blocks + multi-level gradient) */}
      {(view === 'both' || view === 'year') && (
        <Card padding="lg" className="system-panel sl-reticle">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
            <div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl font-bold text-[var(--sl-text)] tabular-nums leading-none">
                  {yearStats.totalWorkoutsCount}
                </span>
                <span className="text-sm text-[var(--sl-muted)]">
                  workout{yearStats.totalWorkoutsCount !== 1 ? 's' : ''} in {selectedYear}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--sl-muted)]">
                <span>
                  Total active days:{' '}
                  <strong className="font-semibold text-[var(--sl-text)] tabular-nums">{yearStats.activeDays}</strong>
                </span>
                <span>
                  Max streak:{' '}
                  <strong className="font-semibold text-[var(--sl-text)] tabular-nums">{yearStats.maxStreak}</strong>
                </span>
                {selectedYear === currentCalendarYear && (
                  <span>
                    Current streak:{' '}
                    <strong className="font-semibold text-[var(--sl-accent)] tabular-nums">{streak}</strong>
                  </span>
                )}
              </div>
            </div>

            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="Select year"
              className="self-start rounded-[2px] border border-[var(--sl-border)] bg-[var(--sl-surface-2)] text-[var(--sl-text)] font-mono text-xs px-3 py-1.5 focus:outline-none focus:border-[var(--sl-accent)] cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex items-start justify-between gap-3 min-w-[780px]">
              {monthBlocks.map((block) => (
                <div key={block.label} className="flex flex-col items-center gap-2 shrink-0">
                  <div
                    className="grid"
                    style={{
                      gridTemplateRows: 'repeat(7, 11px)',
                      gridAutoFlow: 'column',
                      gridAutoColumns: '11px',
                      gap: '3px',
                    }}
                  >
                    {block.cells.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`empty-${block.monthIndex}-${idx}`} className="w-[11px] h-[11px]" />;
                      }
                      const isToday = cell.dateStr === today;
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          onClick={() => handleDayClick(cell.dateStr)}
                          title={formatTooltip(cell)}
                          aria-label={formatTooltip(cell)}
                          className={cn(
                            'w-[11px] h-[11px] rounded-[2px] transition-transform duration-100 hover:scale-125 focus:outline-none',
                            getLevelClass(cell),
                            isToday && 'ring-1 ring-[#e6edf5] ring-offset-1 ring-offset-[var(--sl-surface)]'
                          )}
                        />
                      );
                    })}
                  </div>
                  <span className="font-mono text-[11px] text-[var(--sl-muted)] tracking-[0.04em]">
                    {block.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--sl-border)] flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--sl-muted)]">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="w-[10px] h-[10px] rounded-[2px] bg-[#173654] border border-[#3a7cb8]" />
                <span>Planned</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-[10px] h-[10px] rounded-[2px] bg-[#141f2f] ring-1 ring-[#e6edf5]" />
                <span>Today</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="w-[10px] h-[10px] rounded-[2px] bg-[#e3eaf2] dark:bg-[#141f2f]" />
              <span className="w-[10px] h-[10px] rounded-[2px] bg-[#14436b]" />
              <span className="w-[10px] h-[10px] rounded-[2px] bg-[#1e6eb0]" />
              <span className="w-[10px] h-[10px] rounded-[2px] bg-[#3b98e6]" />
              <span className="w-[10px] h-[10px] rounded-[2px] bg-[#7cd1ff]" />
              <span>More</span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
