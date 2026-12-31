import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart2,
  Activity,
  Target,
  Dumbbell
} from 'lucide-react';
import { cn, formatWeight } from '../utils/helpers';
import { getWeeklyVolumeData, getMonthlyFrequency, getMuscleGroupDistribution } from '../utils/charts';
import { useGymStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Select } from './ui/Select';
import { Button } from './ui/Button';
import type { ProgressDataPoint } from '../types';

interface ChartDataPoint {
  date: string;
  value: number;
  label: string;
}

export const ProgressCharts: React.FC = () => {
  const { workouts, settings, getAllProgress, getPersonalRecords } = useGymStore();
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [selectedMetric, setSelectedMetric] = useState<'weight' | 'volume' | '1rm' | 'reps'>('weight');
  const [timeRange, setTimeRange] = useState<'all' | '3m' | '6m' | '1y'>('all');

  const completedWorkouts = workouts.filter((w) => w.completed);
  const allProgress = getAllProgress();

  // Default to first exercise with progress
  if (!selectedExerciseId && allProgress.length > 0) {
    setSelectedExerciseId(allProgress[0].exerciseId);
  }

  const selectedProgress = allProgress.find((p) => p.exerciseId === selectedExerciseId);

  // Filter data points by time range
  const filteredDataPoints = useMemo(() => {
    if (!selectedProgress) return [];

    const now = new Date();
    let cutoffDate: Date;

    switch (timeRange) {
      case '3m':
        cutoffDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        break;
      case '6m':
        cutoffDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
        break;
      case '1y':
        cutoffDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        break;
      default:
        return selectedProgress.dataPoints;
    }

    return selectedProgress.dataPoints.filter((p: ProgressDataPoint) => new Date(p.date) >= cutoffDate);
  }, [selectedProgress, timeRange]);

  // Get chart data based on selected metric
  const chartData = useMemo((): ChartDataPoint[] => {
    return filteredDataPoints.map((point: ProgressDataPoint) => {
      let value: number;
      let label: string;

      switch (selectedMetric) {
        case 'weight':
          value = point.maxWeight;
          label = `${point.maxWeight} ${settings.unitSystem === 'metric' ? 'kg' : 'lbs'}`;
          break;
        case 'volume':
          value = point.totalVolume;
          label = `${point.totalVolume} kg·reps`;
          break;
        case '1rm':
          value = point.estimated1RM;
          label = `${point.estimated1RM} ${settings.unitSystem === 'metric' ? 'kg' : 'lbs'} (est. 1RM)`;
          break;
        case 'reps':
          value = point.maxReps;
          label = `${point.maxReps} reps`;
          break;
      }

      return {
        date: point.date,
        value,
        label,
      };
    });
  }, [filteredDataPoints, selectedMetric, settings.unitSystem]);

  // Calculate trend
  const trend = useMemo(() => {
    if (filteredDataPoints.length < 2) return 'stable';

    const recent = filteredDataPoints.slice(-5);
    const values = recent.map((p: ProgressDataPoint) => {
      switch (selectedMetric) {
        case 'weight': return p.maxWeight;
        case 'volume': return p.totalVolume;
        case '1rm': return p.estimated1RM;
        case 'reps': return p.maxReps;
      }
    });

    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const sumX = x.reduce((a: number, b: number) => a + b, 0);
    const sumY = values.reduce((a: number, b: number) => a + b, 0);
    const sumXY = x.reduce((sum: number, xi: number, i: number) => sum + xi * values[i], 0);
    const sumXX = x.reduce((sum: number, xi: number) => sum + xi * xi, 0);
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

    if (slope > 0.5) return 'up';
    if (slope < -0.5) return 'down';
    return 'stable';
  }, [filteredDataPoints, selectedMetric]);

  // Personal records
  const personalRecords = selectedExerciseId ? getPersonalRecords(selectedExerciseId) : { maxWeight: 0, maxReps: 0, maxVolume: 0, estimated1RM: 0 };

  // Weekly volume data
  const weeklyVolume = useMemo(() => getWeeklyVolumeData(completedWorkouts), [completedWorkouts]);

  // Monthly frequency
  const monthlyFreq = useMemo(() => getMonthlyFrequency(
    workouts.flatMap((w) => w.exercises.flatMap(() => ({ date: w.date, hasWorkout: w.completed })))
  ), [workouts]);

  // Muscle group distribution
  const muscleDistribution = useMemo(() => getMuscleGroupDistribution(completedWorkouts), [completedWorkouts]);

  // SVG Chart dimensions
  const chartWidth = 600;
  const chartHeight = 300;
  const padding = { top: 20, right: 30, bottom: 40, left: 60 };
  const innerWidth = chartWidth - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;

  const maxValue = chartData.length > 0 ? Math.max(...chartData.map((d) => d.value)) : 1;
  const minValue = chartData.length > 0 ? Math.min(...chartData.map((d) => d.value)) : 0;
  const valueRange = maxValue - minValue || 1;

  const xScale = (index: number) => padding.left + (index / Math.max(1, chartData.length - 1)) * innerWidth;
  const yScale = (value: number) => padding.top + innerHeight - ((value - minValue) / valueRange) * innerHeight;

  const linePath = chartData.length > 1
    ? `M${chartData.map((d, i) => `${xScale(i)},${yScale(d.value)}`).join(' L')}`
    : '';

  const areaPath = chartData.length > 1
    ? `M${padding.left},${chartHeight - padding.bottom} L${chartData.map((d, i) => `${xScale(i)},${yScale(d.value)}`).join(' L')} L${xScale(chartData.length - 1)},${chartHeight - padding.bottom} Z`
    : '';

  const metricOptions = [
    { value: 'weight', label: 'Max Weight', icon: Dumbbell },
    { value: 'volume', label: 'Volume', icon: BarChart2 },
    { value: '1rm', label: 'Est. 1RM', icon: Target },
    { value: 'reps', label: 'Max Reps', icon: Activity },
  ];

  const timeRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: '1y', label: '1 Year' },
    { value: '6m', label: '6 Months' },
    { value: '3m', label: '3 Months' },
  ];

  const exerciseOptions = allProgress.map((p) => ({ value: p.exerciseId, label: p.exerciseName }));

  if (allProgress.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-gray-500 dark:text-gray-400">
        <BarChart2 className="w-16 h-16 mb-4 opacity-50" />
        <h3 className="text-xl font-medium mb-2">No Progress Data Yet</h3>
        <p className="text-sm mb-4">Complete workouts to see your progress charts</p>
        <p className="text-xs text-gray-400">Your charts will appear here once you log completed sets</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Exercise Selector & Controls */}
      <Card padding="md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <Select
              value={selectedExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
              options={exerciseOptions}
              placeholder="Select exercise"
              className="w-64"
            />
            <div className="flex items-center gap-2">
              {metricOptions.map((opt) => (
                <Button
                  key={opt.value}
                  variant={selectedMetric === opt.value ? 'primary' : 'outline'}
                  size="sm"
                  className="gap-1"
                  onClick={() => setSelectedMetric(opt.value as typeof selectedMetric)}
                >
                  <opt.icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </Button>
              ))}
            </div>
          </div>
          <Select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
            options={timeRangeOptions}
            className="w-40"
          />
        </div>
      </Card>

      {/* Main Chart */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle>{selectedProgress?.exerciseName || 'Select an exercise'}</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              <Activity className="w-12 h-12 mb-4 opacity-50" />
              <p>No data for selected time range</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* SVG Chart */}
              <div className="relative">
                <svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full max-w-full">
                  {/* Grid lines */}
                  <defs>
                    <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Y-axis grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                    <line
                      key={ratio}
                      x1={padding.left}
                      y1={padding.top + innerHeight * ratio}
                      x2={chartWidth - padding.right}
                      y2={padding.top + innerHeight * ratio}
                      stroke="#e5e7eb"
                      strokeWidth="1"
                      strokeDasharray="4,4"
                    />
                  ))}

                  {/* Area under curve */}
                  {areaPath && (
                    <path
                      d={areaPath}
                      fill="url(#areaGradient)"
                    />
                  )}

                  {/* Line */}
                  {linePath && (
                    <path
                      d={linePath}
                      stroke="#3b82f6"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Data points */}
                  {chartData.map((d, i) => (
                    <circle
                      key={d.date}
                      cx={xScale(i)}
                      cy={yScale(d.value)}
                      r={4}
                      fill="#3b82f6"
                      stroke="white"
                      strokeWidth="2"
                    />
                  ))}

                  {/* X-axis labels */}
                  {chartData.map((d, i) => {
                    const showLabel = chartData.length <= 10 || i % Math.ceil(chartData.length / 8) === 0 || i === chartData.length - 1;
                    return showLabel ? (
                      <text
                        key={`x-${i}`}
                        x={xScale(i)}
                        y={chartHeight - padding.bottom + 20}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#6b7280"
                        transform={`rotate(-45 ${xScale(i)} ${chartHeight - padding.bottom + 20})`}
                      >
                        {new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </text>
                    ) : null;
                  })}

                  {/* Y-axis labels */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                    <text
                      key={`y-${ratio}`}
                      x={padding.left - 10}
                      y={padding.top + innerHeight * ratio + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#6b7280"
                    >
                      {Math.round(minValue + (1 - ratio) * valueRange).toLocaleString()}
                    </text>
                  ))}
                </svg>
              </div>

              {/* Trend Indicator */}
              <div className="flex items-center justify-between py-2 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                  <span className={cn('flex items-center gap-1 font-medium', trend === 'up' && 'text-green-600', trend === 'down' && 'text-red-600', trend === 'stable' && 'text-gray-600')}>
                    {trend === 'up' && <TrendingUp className="w-4 h-4" />}
                    {trend === 'down' && <TrendingDown className="w-4 h-4" />}
                    {trend === 'stable' && <Minus className="w-4 h-4" />}
                    {trend === 'up' && 'Improving'}
                    {trend === 'down' && 'Declining'}
                    {trend === 'stable' && 'Stable'}
                  </span>
                  <span>Last {chartData.length} sessions</span>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Current: <span className="font-medium text-gray-900 dark:text-gray-100">
                      {chartData[chartData.length - 1]?.label || '-'}
                    </span>
                  </span>
                  {personalRecords.maxWeight > 0 && (
                    <span className="text-gray-600 dark:text-gray-400">
                      Best: <span className="font-medium text-gray-900 dark:text-gray-100">
                        {formatWeight(personalRecords.maxWeight, settings.unitSystem)} × {personalRecords.maxReps}
                      </span>
                    </span>
                  )}
                  {personalRecords.estimated1RM > 0 && (
                    <span className="text-blue-600 dark:text-blue-400 font-medium">
                      Est. 1RM: {formatWeight(personalRecords.estimated1RM, settings.unitSystem)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Personal Records Cards */}
      {selectedExerciseId && personalRecords.maxWeight > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                <Dumbbell className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Max Weight</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatWeight(personalRecords.maxWeight, settings.unitSystem)}
                </p>
              </div>
            </div>
          </Card>

          <Card padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Max Reps</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {personalRecords.maxReps}
                </p>
              </div>
            </div>
          </Card>

          <Card padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#142840]/10 dark:bg-[#55aef2]/10 border border-[#55aef2]/25 rounded-[2px]">
                <BarChart2 className="w-5 h-5 text-[#1d6eb8] dark:text-[#55aef2]" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Max Volume</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {personalRecords.maxVolume.toLocaleString()}
                </p>
              </div>
            </div>
          </Card>

          <Card padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Target className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Est. 1RM</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatWeight(personalRecords.estimated1RM, settings.unitSystem)}
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Weekly Volume Heatmap */}
      {weeklyVolume.length > 0 && (
        <Card padding="lg">
          <CardHeader>
            <CardTitle>Weekly Volume (Last 52 Weeks)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="flex gap-1 min-w-max h-24 items-end">
                {weeklyVolume.slice(-52).map((week) => {
                  const maxVol = Math.max(...weeklyVolume.map((w) => w.volume), 1);
                  const height = Math.max(4, (week.volume / maxVol) * 100);
                  const intensity = week.volume === 0 ? 0 : week.volume / maxVol;

                  let color = '#e5e7eb';
                  if (intensity > 0.75) color = '#166534';
                  else if (intensity > 0.5) color = '#15803d';
                  else if (intensity > 0.25) color = '#22c55e';
                  else if (intensity > 0) color = '#4ade80';

                  return (
                    <div
                      key={week.week}
                      className="flex-1 min-w-[8px] max-w-[8px] rounded-t transition-colors"
                      style={{ height: `${height}%`, backgroundColor: color }}
                      title={`Week ${week.week}: ${week.volume.toLocaleString()} kg·reps (${week.workouts} workouts)`}
                    />
                  );
                })}
              </div>
            </div>
            <div className="flex items-center justify-between mt-3 text-xs text-gray-500 dark:text-gray-400">
              <span>Less</span>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-gray-200 dark:bg-gray-700" />
                <div className="w-3 h-3 rounded bg-green-300 dark:bg-green-700" />
                <div className="w-3 h-3 rounded bg-green-500 dark:bg-green-500" />
                <div className="w-3 h-3 rounded bg-green-700 dark:bg-green-400" />
                <div className="w-3 h-3 rounded bg-green-900 dark:bg-green-300" />
                <span>More</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Monthly Frequency */}
      {monthlyFreq.length > 0 && (
        <Card padding="lg">
          <CardHeader>
            <CardTitle>Monthly Gym Frequency</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="flex gap-1 min-w-max h-20 items-end">
                {monthlyFreq.slice(-12).map((month) => {
                  const maxCount = Math.max(...monthlyFreq.map((m) => m.count), 1);
                  const height = Math.max(4, (month.count / maxCount) * 80);

                  return (
                    <div
                      key={month.month}
                      className="flex-1 min-w-[24px] max-w-[24px] rounded-t bg-blue-500 transition-colors hover:bg-blue-600"
                      style={{ height: `${height}%` }}
                      title={`${month.month}: ${month.count} gym days`}
                    />
                  );
                })}
              </div>
            </div>
            <div className="flex justify-between mt-3 text-xs text-gray-500 dark:text-gray-400">
              {monthlyFreq.slice(-12).map((m, i, arr) =>
                i % Math.ceil(arr.length / 6) === 0 && (
                  <span key={m.month}>{m.month.slice(5)}</span>
                )
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Muscle Group Distribution */}
      {muscleDistribution.length > 0 && (
        <Card padding="lg">
          <CardHeader>
            <CardTitle>Muscle Group Volume Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {muscleDistribution.slice(0, 10).map((group) => (
                <div key={group.muscleGroup} className="group">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 capitalize">
                      {group.muscleGroup.replace(/_/g, ' ')}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {group.percentage}% • {group.volume.toLocaleString()} kg·reps
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all duration-500"
                      style={{ width: `${group.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};