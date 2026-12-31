import type { ExerciseProgress, ProgressDataPoint } from '../types';
import { parseISODate } from './helpers';

/** Generate chart data for exercise progress */
export interface ChartDataPoint {
  date: string;
  value: number;
  label: string;
}

/** Get chart data for weight progression */
export function getWeightChartData(progress: ExerciseProgress): ChartDataPoint[] {
  return progress.dataPoints.map((point) => ({
    date: point.date,
    value: point.maxWeight,
    label: `${point.maxWeight} ${point.maxWeight === 1 ? 'kg' : 'kg'}`,
  }));
}

/** Get chart data for volume progression */
export function getVolumeChartData(progress: ExerciseProgress): ChartDataPoint[] {
  return progress.dataPoints.map((point) => ({
    date: point.date,
    value: point.totalVolume,
    label: `${point.totalVolume} kg·reps`,
  }));
}

/** Get chart data for 1RM progression */
export function getOneRMChartData(progress: ExerciseProgress): ChartDataPoint[] {
  return progress.dataPoints.map((point) => ({
    date: point.date,
    value: point.estimated1RM,
    label: `${point.estimated1RM} kg (est. 1RM)`,
  }));
}

/** Get chart data for reps progression */
export function getRepsChartData(progress: ExerciseProgress): ChartDataPoint[] {
  return progress.dataPoints.map((point) => ({
    date: point.date,
    value: point.maxReps,
    label: `${point.maxReps} reps`,
  }));
}

/** Calculate trend (improving, stable, declining) */
export function calculateTrend(dataPoints: ProgressDataPoint[], metric: keyof ProgressDataPoint): 'up' | 'down' | 'stable' {
  if (dataPoints.length < 2) return 'stable';

  const recent = dataPoints.slice(-5); // Last 5 workouts
  const values = recent.map((p) => p[metric] as number);

  // Simple linear regression slope
  const n = values.length;
  const x = Array.from({ length: n }, (_, i) => i);
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * values[i], 0);
  const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

  if (slope > 0.5) return 'up';
  if (slope < -0.5) return 'down';
  return 'stable';
}

/** Get weekly volume data for heatmap */
export interface WeeklyVolumeData {
  week: string; // YYYY-Www
  volume: number;
  workouts: number;
}

export function getWeeklyVolumeData(workouts: { date: string; exercises: { sets: { weight: number; reps: number; completed: boolean }[] }[] }[]): WeeklyVolumeData[] {
  const weekMap = new Map<string, { volume: number; workouts: Set<string> }>();

  for (const workout of workouts) {
    if (!workout.exercises) continue;

    const date = parseISODate(workout.date);
    const week = getISOWeekString(date);

    let workoutVolume = 0;
    for (const exercise of workout.exercises) {
      for (const set of exercise.sets) {
        if (set.completed || set.weight > 0 || set.reps > 0) {
          workoutVolume += (set.weight || 0) * (set.reps || 0);
        }
      }
    }

    if (!weekMap.has(week)) {
      weekMap.set(week, { volume: 0, workouts: new Set() });
    }

    const weekData = weekMap.get(week)!;
    weekData.volume += workoutVolume;
    weekData.workouts.add(workout.date);
  }

  return Array.from(weekMap.entries())
    .map(([week, data]) => ({
      week,
      volume: Math.round(data.volume),
      workouts: data.workouts.size,
    }))
    .sort((a, b) => a.week.localeCompare(b.week));
}

/** Get monthly gym frequency */
export interface MonthlyFrequency {
  month: string; // YYYY-MM
  count: number;
}

export function getMonthlyFrequency(gymDays: { date: string; hasWorkout: boolean }[]): MonthlyFrequency[] {
  const monthMap = new Map<string, number>();

  for (const day of gymDays) {
    if (!day.hasWorkout) continue;
    const month = day.date.slice(0, 7); // YYYY-MM
    monthMap.set(month, (monthMap.get(month) || 0) + 1);
  }

  return Array.from(monthMap.entries())
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

/** Get muscle group distribution */
export interface MuscleGroupVolume {
  muscleGroup: string;
  volume: number;
  percentage: number;
}

export function getMuscleGroupDistribution(
  workouts: { exercises: { muscleGroups: string[]; sets: { weight: number; reps: number; completed: boolean }[] }[] }[]
): MuscleGroupVolume[] {
  const groupVolumes = new Map<string, number>();
  let totalVolume = 0;

  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      let exerciseVolume = 0;
      for (const set of exercise.sets) {
        if (set.completed || set.weight > 0 || set.reps > 0) {
          exerciseVolume += (set.weight || 0) * (set.reps || 0);
        }
      }

      for (const group of exercise.muscleGroups) {
        groupVolumes.set(group, (groupVolumes.get(group) || 0) + exerciseVolume);
        totalVolume += exerciseVolume;
      }
    }
  }

  return Array.from(groupVolumes.entries())
    .map(([muscleGroup, volume]) => ({
      muscleGroup,
      volume: Math.round(volume),
      percentage: totalVolume > 0 ? Math.round((volume / totalVolume) * 100) : 0,
    }))
    .sort((a, b) => b.volume - a.volume);
}

/** Helper for ISO week string */
function getISOWeekString(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}