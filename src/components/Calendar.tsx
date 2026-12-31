import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CheckCircle2, Target, Flame } from 'lucide-react';
import { cn, getTodayISO, getDaysInMonth, getFirstDayOfMonth, addDays } from '../utils/helpers';
import { useGymStore } from '../store';
import { Card } from './ui/Card';
import { Button } from './ui/Button';

interface CalendarProps {
  view?: 'both' | 'month' | 'year';
}

export const Calendar: React.FC<CalendarProps> = ({ view = 'both' }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { gymDays, getStreak, getTotalGymDays, markGymDay, planGymDay, unmarkGymDay } = useGymStore();

  const today = getTodayISO();
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth(); // 0-indexed
  const monthName = currentMonth.toLocaleString('default', { month: 'long' });

  const daysInMonth = getDaysInMonth(year, month + 1);
  const firstDayOfMonth = getFirstDayOfMonth(year, month + 1); // 0 = Sunday

  // Adjust for Monday start (0 = Monday, 6 = Sunday)
  const firstDayMonday = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  const streak = getStreak();
  const totalThisYear = getTotalGymDays(year);
  const heatmapStart = useMemo(() => {
    const januaryFirst = new Date(year, 0, 1);
    const mondayOffset = (januaryFirst.getDay() + 6) % 7;
    return new Date(year, 0, 1 - mondayOffset);
  }, [year]);

  const heatmapGrid = useMemo(() => {
    return Array.from({ length: 371 }, (_, index) => {
      const date = new Date(heatmapStart);
      date.setDate(heatmapStart.getDate() + index);
      if (date.getFullYear() !== year) return null;

      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const day = gymDays.find((item) => item.date === dateStr);
      return {
        dateStr,
        isToday: dateStr === today,
        isWorkout: day?.hasWorkout === true,
        isPlanned: day?.planned === true,
      };
    });
  }, [year, gymDays, heatmapStart, today]);

  const monthLabels = useMemo(() => {
    return Array.from({ length: 12 }, (_, month) => {
      const first = new Date(year, month, 1);
      const diff = Math.round((first.getTime() - heatmapStart.getTime()) / 86400000);
      return {
        label: first.toLocaleString('default', { month: 'short' }),
        column: Math.floor(diff / 7) + 1,
      };
    });
  }, [year, heatmapStart]);

  const getDayStatus = (dateStr: string) => {
    const day = gymDays.find((d) => d.date === dateStr);
    if (!day) return 'empty';
    if (day.hasWorkout) return 'workout';
    if (day.planned) return 'planned';
    return 'empty';
  };

  const handleDayClick = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const status = getDayStatus(dateStr);

    if (status === 'workout') {
      unmarkGymDay(dateStr);
    } else if (status === 'planned') {
      unmarkGymDay(dateStr);
    } else if (dateStr > today) {
      planGymDay(dateStr);
    } else if (dateStr === today) {
      planGymDay(dateStr);
    } else {
      markGymDay(dateStr);
    }
  };

  const renderDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = dateStr === today;
    const isFuture = dateStr > today;
    const status = getDayStatus(dateStr);

    const baseClasses = 'relative aspect-square flex flex-col items-center justify-center text-sm font-medium transition-all duration-200 rounded-lg';

    let variantClasses = '';
    let indicator = null;

    switch (status) {
      case 'workout':
        variantClasses = 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
        indicator = <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />;
        break;
      case 'planned':
        variantClasses = 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
        break;
      default:
        if (isToday) {
          variantClasses = 'bg-blue-500 text-white shadow-lg';
        } else if (isFuture) {
          variantClasses = 'text-gray-600 dark:text-gray-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 cursor-pointer';
        } else {
          variantClasses = 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer';
        }
    }

    return (
      <button
        onClick={() => handleDayClick(day)}
        className={cn(baseClasses, variantClasses, isToday && 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-gray-900')}
        aria-label={dateStr}
        aria-pressed={status === 'workout' || status === 'planned'}
      >
        <span>{day}</span>
        {indicator && <span className="mt-1">{indicator}</span>}
      </button>
    );
  };

  // Generate calendar grid
  const weeks = useMemo(() => {
    const weeks: (number | null)[][] = [];
    let week: (number | null)[] = [];

    // Add leading empty days
    for (let i = 0; i < firstDayMonday; i++) {
      week.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      week.push(day);
      if (week.length === 7) {
        weeks.push(week);
        week = [];
      }
    }

    // Add trailing empty days
    while (week.length > 0 && week.length < 7) {
      week.push(null);
    }
    if (week.length > 0) weeks.push(week);

    return weeks;
  }, [year, month, daysInMonth, firstDayMonday]);

  return (
    <div className="space-y-6">
      {(view === 'both' || view === 'month') && (
        <>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
              <Flame className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{streak}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Day Streak</p>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{totalThisYear}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Gym Days This Year</p>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <Target className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                {Math.round((totalThisYear / (year === new Date().getFullYear() ? Math.max(1, Math.ceil((Date.now() - new Date(year, 0, 1).getTime()) / 86400000 / 7)) : 52)) * 100)}%
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Weekly Consistency</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Calendar */}
      <Card padding="lg">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(addDays(currentMonth, -31))} aria-label="Previous month">
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-4">
            <CalendarIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              {monthName} {year}
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(addDays(currentMonth, 31))} aria-label="Next month">
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
            <div key={day} className="text-center text-xs font-medium text-gray-500 dark:text-gray-400 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="contents">
              {week.map((day, dayIndex) => (
                <div key={dayIndex} className="min-h-[80px]">
                  {day ? renderDay(day) : <div className="aspect-square" />}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-100 dark:bg-green-900/30 rounded border border-green-300 dark:border-green-700" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Workout completed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-amber-100 dark:bg-amber-900/30 rounded border border-amber-300 dark:border-amber-700" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Gym planned</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Today</span>
          </div>
        </div>
      </Card>
        </>
      )}

      {/* Year Activity */}
      {(view === 'both' || view === 'year') && (
      <Card padding="lg" className="system-panel">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-[var(--sl-border)]">
          <div>
            <p className="sl-eyebrow">Annual Log</p>
            <h3 className="mt-1 text-sm font-semibold uppercase tracking-[0.1em] text-[var(--sl-text)]">
              {year} Attendance Matrix
            </h3>
          </div>
          <span className="font-mono text-xs text-[var(--sl-muted)] tabular-nums">{totalThisYear} DAYS</span>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[690px]">
            <div
              className="grid mb-2 ml-9"
              style={{ gridTemplateColumns: 'repeat(53, 12px)', columnGap: '3px' }}
            >
              {monthLabels.map(({ label, column }) => (
                <div
                  key={label}
                  className="font-mono text-[10px] uppercase text-[var(--sl-muted)]"
                  style={{ gridColumn: `${column} / span 3` }}
                >
                  {label}
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <div
                className="grid shrink-0 font-mono text-[10px] text-[var(--sl-muted)]"
                style={{ gridTemplateRows: 'repeat(7, 12px)', rowGap: '3px' }}
              >
                {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((label, index) => (
                  <span key={index} className="leading-[12px]">{label}</span>
                ))}
              </div>
              <div
                className="grid"
                style={{
                  gridTemplateRows: 'repeat(7, 12px)',
                  gridAutoFlow: 'column',
                  gridAutoColumns: '12px',
                  columnGap: '3px',
                  rowGap: '3px',
                }}
              >
                {heatmapGrid.map((item, index) => {
                  if (!item) return <div key={index} />;
                  const cellClass = item.isToday
                    ? item.isWorkout
                      ? 'bg-[#55aef2] ring-1 ring-[#e6edf5] ring-offset-1 ring-offset-[var(--sl-surface)]'
                      : item.isPlanned
                        ? 'bg-[#2a67a8] ring-1 ring-[#e6edf5] ring-offset-1 ring-offset-[var(--sl-surface)]'
                        : 'bg-[#193b61] ring-1 ring-[#55aef2] ring-offset-1 ring-offset-[var(--sl-surface)]'
                    : item.isWorkout
                      ? 'bg-[#55aef2] dark:bg-[#55aef2]'
                      : item.isPlanned
                        ? 'bg-[#94bbe0] dark:bg-[#244e7d]'
                        : 'bg-[#e3eaf2] dark:bg-[#101c2d]';
                  const label = item.isWorkout
                    ? 'Session completed'
                    : item.isPlanned
                      ? 'Session planned'
                      : item.isToday
                        ? 'Today'
                        : 'Rest / No log';
                  return (
                    <div
                      key={item.dateStr}
                      className={cn('w-3 h-3 rounded-[1px] transition-colors', cellClass)}
                      title={`${item.dateStr}: ${label}`}
                      aria-label={`${item.dateStr}: ${label}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-5 mt-5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--sl-muted)]">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-[1px] bg-[#193b61] ring-1 ring-[#55aef2]" />
            <span>Today</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-[1px] bg-[#55aef2]" />
            <span>Cleared</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-[1px] bg-[#244e7d]" />
            <span>Planned</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-[1px] bg-[#e3eaf2] dark:bg-[#101c2d]" />
            <span>No Log</span>
          </div>
        </div>
      </Card>
      )}
    </div>
  );
};