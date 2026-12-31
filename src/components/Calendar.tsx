import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CheckCircle2, Target, Flame } from 'lucide-react';
import { cn, getTodayISO, getDaysInMonth, getFirstDayOfMonth, addDays } from '../utils/helpers';
import { useGymStore } from '../store';
import { Card } from './ui/Card';
import { Button } from './ui/Button';

export const Calendar: React.FC = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { gymDays, getStreak, getTotalGymDays, getGymDaysInYear, markGymDay, unmarkGymDay } = useGymStore();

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
  const yearDays = getGymDaysInYear(year);

  const getDayStatus = (dateStr: string) => {
    const day = gymDays.find((d) => d.date === dateStr);
    if (!day) return 'empty';
    return day.hasWorkout ? 'workout' : 'marked';
  };

  const handleDayClick = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const status = getDayStatus(dateStr);

    if (status === 'workout' || status === 'marked') {
      unmarkGymDay(dateStr);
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
      case 'marked':
        variantClasses = 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
        break;
      default:
        if (isToday) {
          variantClasses = 'bg-blue-500 text-white shadow-lg';
        } else if (isFuture) {
          variantClasses = 'text-gray-400 dark:text-gray-600 cursor-not-allowed';
        } else {
          variantClasses = 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer';
        }
    }

    if (isFuture) {
      return (
        <div className={cn(baseClasses, variantClasses)} aria-disabled="true">
          <span>{day}</span>
        </div>
      );
    }

    return (
      <button
        onClick={() => handleDayClick(day)}
        className={cn(baseClasses, variantClasses, isToday && 'ring-2 ring-blue-500')}
        aria-label={dateStr}
        aria-pressed={status === 'workout'}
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
            <div className="w-4 h-4 bg-blue-100 dark:bg-blue-900/30 rounded border border-blue-300 dark:border-blue-700" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Planned</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-500 rounded" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Today</span>
          </div>
        </div>
      </Card>

      {/* Year Heatmap */}
      <Card padding="lg">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Year Overview</h3>
        <div className="overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {Array.from({ length: 53 }, (_, i) => {
              const weekStart = new Date(year, 0, 1 + i * 7);
              const weekEnd = new Date(weekStart.getTime() + 6 * 86400000);
              const weekStr = `${year}-W${String(i + 1).padStart(2, '0')}`;

              const weekDays = yearDays.filter((d) => {
                const dDate = new Date(d.date);
                return dDate >= weekStart && dDate <= weekEnd && d.hasWorkout;
              }).length;

              const intensity = weekDays === 0 ? 0 : weekDays === 1 ? 1 : weekDays === 2 ? 2 : weekDays === 3 ? 3 : 4;

              const colors = [
                'bg-gray-100 dark:bg-gray-800',
                'bg-green-200 dark:bg-green-900/30',
                'bg-green-400 dark:bg-green-600',
                'bg-green-600 dark:bg-green-500',
                'bg-green-800 dark:bg-green-400',
              ];

              return (
                <div
                  key={weekStr}
                  className={cn(
                    'w-3 h-3 rounded-sm transition-colors',
                    colors[intensity]
                  )}
                  title={`Week ${i + 1}: ${weekDays} gym day${weekDays !== 1 ? 's' : ''}`}
                />
              );
            })}
          </div>
        </div>
        <div className="flex items-center justify-between mt-3 text-xs text-gray-500 dark:text-gray-400">
          <span>Less</span>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-sm bg-gray-100 dark:bg-gray-800" />
            <div className="w-3 h-3 rounded-sm bg-green-200 dark:bg-green-900/30" />
            <div className="w-3 h-3 rounded-sm bg-green-400 dark:bg-green-600" />
            <div className="w-3 h-3 rounded-sm bg-green-600 dark:bg-green-500" />
            <div className="w-3 h-3 rounded-sm bg-green-800 dark:bg-green-400" />
            <span>More</span>
          </div>
        </div>
      </Card>
    </div>
  );
};