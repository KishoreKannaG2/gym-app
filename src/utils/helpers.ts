/** Generate a unique ID */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/** Format date as local YYYY-MM-DD (avoids UTC off-by-one shifts) */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Get today's local date as YYYY-MM-DD */
export function getTodayISO(): string {
  return formatDate(new Date());
}

/** Parse ISO date string (YYYY-MM-DD) safely as local midnight */
export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!Number.isNaN(y) && !Number.isNaN(m) && !Number.isNaN(d)) {
    return new Date(y, m - 1, d);
  }
  return new Date(dateStr);
}

/** Add days to a date */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Get start of week (Monday) */
export function getStartOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  const diff = result.getDate() - day + (day === 0 ? -6 : 1); // Monday = 1
  result.setDate(diff);
  return result;
}

/** Get end of week (Sunday) */
export function getEndOfWeek(date: Date): Date {
  const start = getStartOfWeek(date);
  return addDays(start, 6);
}

/** Get days in month */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Get first day of month (0 = Sunday, 1 = Monday, etc.) */
export function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay();
}

/** Calculate estimated 1RM using Epley formula */
export function calculate1RM(weight: number, reps: number): number {
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

/** Calculate volume (weight * reps) */
export function calculateVolume(weight: number, reps: number): number {
  return weight * reps;
}

/** Calculate total volume for sets */
export function calculateTotalVolume(sets: { weight: number; reps: number }[]): number {
  return sets.reduce((sum, set) => sum + set.weight * set.reps, 0);
}

/** Format weight based on unit system */
export function formatWeight(weight: number, unitSystem: 'metric' | 'imperial'): string {
  if (unitSystem === 'imperial') {
    return `${weight} lbs`;
  }
  return `${weight} kg`;
}

/** Convert weight between units */
export function convertWeight(weight: number, from: 'metric' | 'imperial', to: 'metric' | 'imperial'): number {
  if (from === to) return weight;
  if (from === 'metric' && to === 'imperial') {
    return Math.round(weight * 2.20462 * 10) / 10; // Round to 1 decimal
  }
  return Math.round(weight / 2.20462 * 10) / 10;
}

/** Format duration in minutes to human readable */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/** Format time as HH:MM */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Get relative time string using local dates */
export function getRelativeTime(dateStr: string): string {
  const date = parseISODate(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000);

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

/** Get muscle group display name */
export function getMuscleGroupName(group: string): string {
  const names: Record<string, string> = {
    chest_upper: 'Upper Chest',
    chest_middle: 'Middle Chest',
    chest_lower: 'Lower Chest',
    back_lats: 'Lats',
    back_rhomboids: 'Rhomboids',
    back_traps: 'Traps',
    back_lower: 'Lower Back',
    shoulders_front: 'Front Delts',
    shoulders_side: 'Side Delts',
    shoulders_rear: 'Rear Delts',
    biceps: 'Biceps',
    triceps: 'Triceps',
    forearms: 'Forearms',
    quadriceps: 'Quads',
    hamstrings: 'Hamstrings',
    glutes: 'Glutes',
    calves: 'Calves',
    abs_upper: 'Upper Abs',
    abs_lower: 'Lower Abs',
    abs_obliques: 'Obliques',
    full_body: 'Full Body',
  };
  return names[group] || group;
}

/** Get category display name */
export function getCategoryName(category: string): string {
  const names: Record<string, string> = {
    chest: 'Chest',
    back: 'Back',
    shoulders: 'Shoulders',
    arms: 'Arms',
    legs: 'Legs',
    core: 'Core',
    cardio: 'Cardio',
    other: 'Other',
  };
  return names[category] || category;
}

/** Get category color */
export function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    chest: 'bg-[#d9464f]',
    back: 'bg-[#55aef2]',
    shoulders: 'bg-slate-500',
    arms: 'bg-[#2f80d8]',
    legs: 'bg-slate-400',
    core: 'bg-slate-600',
    cardio: 'bg-[#c6363f]',
    other: 'bg-slate-500',
  };
  return colors[category] || 'bg-gray-500';
}

/** Debounce function */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/** Class name utility */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

/** Get week number of year */
export function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

/** Get ISO week date string (YYYY-Www) */
export function getISOWeekString(date: Date): string {
  const year = date.getFullYear();
  const week = getWeekNumber(date);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/** Sort workouts by date (newest first) */
export function sortWorkoutsByDate<T extends { date: string }>(workouts: T[]): T[] {
  return [...workouts].sort((a, b) => b.date.localeCompare(a.date));
}

/** Group workouts by date */
export function groupWorkoutsByDate<T extends { date: string }>(workouts: T[]): Record<string, T[]> {
  return workouts.reduce((acc, workout) => {
    if (!acc[workout.date]) acc[workout.date] = [];
    acc[workout.date].push(workout);
    return acc;
  }, {} as Record<string, T[]>);
}