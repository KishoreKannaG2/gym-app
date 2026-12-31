import React, { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart2,
  Activity,
  Target,
  Dumbbell
} from 'lucide-react';
import { cn, formatWeight, parseISODate } from '../utils/helpers';
import { getWeeklyVolumeData, getMuscleGroupDistribution } from '../utils/charts';
import { useGymStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Select } from './ui/Select';
import type { ProgressDataPoint } from '../types';

interface ChartDataPoint {
  date: string;
  value: number;
  target: number;
  label: string;
  shortDate: string;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Computes clean, unique Y-axis tick values (avoids duplicate 24/24/23/23 ticks on tight ranges). */
function computeNiceTicks(rawMin: number, rawMax: number, count = 5): { min: number; max: number; ticks: number[]; decimals: number } {
  if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax)) {
    return { min: 0, max: 10, ticks: [0, 2.5, 5, 7.5, 10], decimals: 1 };
  }

  let lo = rawMin;
  let hi = rawMax;
  if (lo === hi) {
    const pad = lo === 0 ? 5 : Math.max(1, Math.abs(lo) * 0.12);
    lo = Math.max(0, lo - pad);
    hi = hi + pad;
  } else {
    const pad = (hi - lo) * 0.18;
    lo = Math.max(0, lo - pad);
    hi = hi + pad;
  }

  const rawStep = (hi - lo) / Math.max(1, count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep || 1)));
  const norm = rawStep / mag;
  let niceFactor = 1;
  if (norm > 5) niceFactor = 10;
  else if (norm > 2.5) niceFactor = 5;
  else if (norm > 2) niceFactor = 2.5;
  else if (norm > 1) niceFactor = 2;

  const step = niceFactor * mag;
  const minTick = Math.max(0, Math.floor(lo / step) * step);
  const maxTick = Math.ceil(hi / step) * step;

  const ticks: number[] = [];
  for (let v = minTick; v <= maxTick + step * 0.001; v += step) {
    ticks.push(Number(v.toFixed(4)));
  }

  const decimals = step < 1 ? (step < 0.2 ? 2 : 1) : 0;
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks, decimals };
}

/** Builds a smooth Catmull-Rom cubic Bezier SVG path through data points. */
function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0].x},${points[0].y}`;
  if (points.length === 2) {
    return `M${points[0].x},${points[0].y} L${points[1].x},${points[1].y}`;
  }

  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`;
  }
  return d;
}

function getDiamondPoints(cx: number, cy: number, r = 5.5): string {
  return `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
}

export const ProgressCharts: React.FC = () => {
  const { workouts, settings, getAllProgress, getPersonalRecords } = useGymStore();
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [selectedMetric, setSelectedMetric] = useState<'weight' | 'volume' | '1rm' | 'reps'>('weight');
  const [timeRange, setTimeRange] = useState<'all' | '3m' | '6m' | '1y'>('all');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const completedWorkouts = useMemo(() => workouts.filter((w) => w.completed), [workouts]);
  const allProgress = useMemo(() => getAllProgress(), [getAllProgress, workouts]);
  const unitLabel = settings.unitSystem === 'metric' ? 'kg' : 'lbs';

  useEffect(() => {
    if (allProgress.length === 0) return;
    if (!selectedExerciseId || !allProgress.some((p) => p.exerciseId === selectedExerciseId)) {
      setSelectedExerciseId(allProgress[0].exerciseId);
    }
  }, [allProgress, selectedExerciseId]);

  const selectedProgress = allProgress.find((p) => p.exerciseId === selectedExerciseId);

  const filteredDataPoints = useMemo(() => {
    if (!selectedProgress) return [];
    const now = new Date();
    let cutoffDate: Date | null = null;
    if (timeRange === '3m') cutoffDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    else if (timeRange === '6m') cutoffDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    else if (timeRange === '1y') cutoffDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());

    return cutoffDate
      ? selectedProgress.dataPoints.filter((p: ProgressDataPoint) => parseISODate(p.date) >= cutoffDate!)
      : selectedProgress.dataPoints;
  }, [selectedProgress, timeRange]);

  const chartData = useMemo((): ChartDataPoint[] => {
    const rawValues = filteredDataPoints.map((point: ProgressDataPoint) => {
      switch (selectedMetric) {
        case 'weight': return point.maxWeight;
        case 'volume': return point.totalVolume;
        case '1rm': return point.estimated1RM;
        case 'reps': return point.maxReps;
      }
    });

    const startVal = rawValues[0] ?? 0;
    const stepGain =
      selectedMetric === 'volume'
        ? Math.max(25, startVal * 0.04)
        : selectedMetric === 'reps'
          ? 0.5
          : Math.max(0.5, startVal * 0.02);

    return filteredDataPoints.map((point: ProgressDataPoint, idx: number) => {
      const value = rawValues[idx];
      const target = Number((startVal + idx * stepGain).toFixed(1));
      const d = parseISODate(point.date);
      const shortDate = `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
      let label = '';
      switch (selectedMetric) {
        case 'weight': label = `${value} ${unitLabel}`; break;
        case 'volume': label = `${Math.round(value).toLocaleString()} ${unitLabel}·reps`; break;
        case '1rm': label = `${value} ${unitLabel}`; break;
        case 'reps': label = `${value} reps`; break;
      }
      return { date: point.date, value, target, label, shortDate };
    });
  }, [filteredDataPoints, selectedMetric, unitLabel]);

  const personalRecords = selectedExerciseId
    ? getPersonalRecords(selectedExerciseId)
    : { maxWeight: 0, maxReps: 0, maxVolume: 0, estimated1RM: 0 };

  const weeklyVolumeSeries = useMemo(() => {
    const raw = getWeeklyVolumeData(completedWorkouts);
    const volMap = new Map(raw.map((r) => [r.week, r]));

    // Always build the last 12 calendar weeks cleanly so the chart never renders 1 giant lonely bar
    const result: { label: string; key: string; volume: number; workouts: number }[] = [];
    const now = new Date();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

    for (let i = 11; i >= 0; i--) {
      const start = new Date(monday);
      start.setDate(monday.getDate() - i * 7);
      const key = getISOWeekKey(start);
      const found = volMap.get(key);
      result.push({
        key,
        label: `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}`,
        volume: found?.volume ?? 0,
        workouts: found?.workouts ?? 0,
      });
    }
    return result;
  }, [completedWorkouts]);

  const monthlySeries = useMemo(() => {
    const uniqueDates = new Set(completedWorkouts.map((w) => w.date));
    const counts = new Map<string, number>();
    uniqueDates.forEach((d) => {
      const ym = d.slice(0, 7);
      counts.set(ym, (counts.get(ym) || 0) + 1);
    });

    // Last 12 full months ending with the current month
    const now = new Date();
    const list: { ym: string; label: string; count: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      list.push({
        ym,
        label: MONTH_SHORT[dt.getMonth()],
        count: counts.get(ym) || 0,
      });
    }
    return list;
  }, [completedWorkouts]);

  const muscleDistribution = useMemo(() => getMuscleGroupDistribution(completedWorkouts), [completedWorkouts]);

  // Derived trend & status badge
  const delta = chartData.length >= 2 ? chartData[chartData.length - 1].value - chartData[0].value : 0;
  const latest = chartData[chartData.length - 1];
  const statusInfo = useMemo(() => {
    if (!latest) return { text: 'No Data', tone: 'neutral' as const };
    if (chartData.length === 1) return { text: 'Baseline Set', tone: 'info' as const };
    if (latest.value >= latest.target) return { text: 'Ahead of target', tone: 'ahead' as const };
    if (delta > 0) return { text: 'Progressing', tone: 'info' as const };
    if (delta === 0) return { text: 'Holding steady', tone: 'neutral' as const };
    return { text: 'Below target', tone: 'behind' as const };
  }, [latest, chartData.length, delta]);

  // Axis config for the executive dual-series chart
  const chartWidth = 680;
  const chartHeight = 320;
  const pad = { top: 38, right: 26, bottom: 52, left: 68 };
  const innerW = chartWidth - pad.left - pad.right;
  const innerH = chartHeight - pad.top - pad.bottom;

  const yDomain = useMemo(() => {
    const vals = chartData.flatMap((d) => [d.value, d.target]);
    if (vals.length === 0) return computeNiceTicks(0, 10, 5);
    return computeNiceTicks(Math.min(...vals), Math.max(...vals), 5);
  }, [chartData]);

  const xScale = (idx: number) =>
    chartData.length <= 1 ? pad.left + innerW / 2 : pad.left + (idx / (chartData.length - 1)) * innerW;

  const yScale = (v: number) => {
    const span = yDomain.max - yDomain.min || 1;
    return pad.top + innerH - ((v - yDomain.min) / span) * innerH;
  };

  const actualPts = chartData.map((d, i) => ({ x: xScale(i), y: yScale(d.value) }));
  const targetPts = chartData.map((d, i) => ({ x: xScale(i), y: yScale(d.target) }));
  const actualPath = buildSmoothPath(actualPts);
  const targetPath = targetPts.length >= 2
    ? `M${targetPts[0].x},${targetPts[0].y} L${targetPts[targetPts.length - 1].x},${targetPts[targetPts.length - 1].y}`
    : '';

  const yAxisTitle =
    selectedMetric === 'weight'
      ? `Max Weight (${unitLabel})`
      : selectedMetric === 'volume'
        ? `Session Volume (${unitLabel}·reps)`
        : selectedMetric === '1rm'
          ? `Estimated 1RM (${unitLabel})`
          : 'Max Reps';

  const metricOptions = [
    { value: 'weight', label: 'Max Weight', icon: Dumbbell },
    { value: 'volume', label: 'Volume', icon: BarChart2 },
    { value: '1rm', label: 'Est. 1RM', icon: Target },
    { value: 'reps', label: 'Max Reps', icon: Activity },
  ] as const;

  const timeRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: '1y', label: '1 Year' },
    { value: '6m', label: '6 Months' },
    { value: '3m', label: '3 Months' },
  ];

  const exerciseOptions = allProgress.map((p) => ({ value: p.exerciseId, label: p.exerciseName }));

  if (allProgress.length === 0) {
    return (
      <Card padding="lg" className="system-panel sl-reticle text-center py-16">
        <BarChart2 className="w-10 h-10 mx-auto mb-3 text-[var(--sl-muted)] opacity-60" />
        <h3 className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--sl-text)]">No Analytics Recorded</h3>
        <p className="text-xs text-[var(--sl-muted)] mt-1.5">
          Complete a workout with weight or reps logged to generate progression curves.
        </p>
      </Card>
    );
  }

  const maxWeeklyVol = Math.max(...weeklyVolumeSeries.map((w) => w.volume), 100);
  const weeklyTickDomain = computeNiceTicks(0, maxWeeklyVol, 4);
  const monthlyGoal = Math.max(4, (settings.weeklyGoal || 4) * 4);
  const maxMonthCount = Math.max(...monthlySeries.map((m) => m.count), monthlyGoal, 4);
  const activePoint = hoveredIdx !== null ? chartData[hoveredIdx] : latest;

  return (
    <div className="space-y-5">
      {/* Crisp Single-Row Controls (no wrapping!) */}
      <Card padding="sm" className="system-panel">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 min-w-0">
            <div className="w-full sm:w-52 shrink-0">
              <Select
                value={selectedExerciseId}
                onChange={(e) => {
                  setSelectedExerciseId(e.target.value);
                  setHoveredIdx(null);
                }}
                options={exerciseOptions}
                placeholder="Select exercise"
              />
            </div>

            <div className="inline-flex items-center border border-[var(--sl-border)] bg-[var(--sl-surface-2)] rounded-[2px] p-0.5 overflow-x-auto max-w-full">
              {metricOptions.map((opt) => {
                const active = selectedMetric === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedMetric(opt.value)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap rounded-[1px] transition-colors',
                      active
                        ? 'bg-[#143659] text-[#f0f7ff] border border-[#55aef2]'
                        : 'text-[var(--sl-muted)] hover:text-[var(--sl-text)] border border-transparent'
                    )}
                  >
                    <opt.icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-full sm:w-36 shrink-0">
            <Select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
              options={timeRangeOptions}
            />
          </div>
        </div>
      </Card>

      {/* Executive Dual-Series Progression Chart (Burn-Down Reference Style) */}
      <Card padding="lg" className="system-panel sl-reticle">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-2 border-b border-[var(--sl-border)]">
          <div>
            <p className="sl-eyebrow">Progression Curve</p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-[var(--sl-text)]">
              {selectedProgress?.exerciseName || 'Exercise'} — {yAxisTitle}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border font-mono text-[10px] uppercase tracking-[0.12em]',
                statusInfo.tone === 'ahead' && 'border-[#2ea884]/50 bg-[#2ea884]/10 text-[#4fd1a5]',
                statusInfo.tone === 'info' && 'border-[#55aef2]/50 bg-[#55aef2]/10 text-[#85c9fa]',
                statusInfo.tone === 'behind' && 'border-[#e0525c]/50 bg-[#e0525c]/10 text-[#f08b91]',
                statusInfo.tone === 'neutral' && 'border-[var(--sl-border-strong)] bg-[var(--sl-surface-2)] text-[var(--sl-muted)]'
              )}
            >
              {delta > 0 && <TrendingUp className="w-3 h-3" />}
              {delta < 0 && <TrendingDown className="w-3 h-3" />}
              {delta === 0 && <Minus className="w-3 h-3" />}
              {statusInfo.text}
            </span>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-[var(--sl-muted)]">
            <Activity className="w-10 h-10 mb-3 opacity-50" />
            <p className="text-sm">No sessions inside the selected timeframe.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_220px] gap-6 items-center">
            {/* SVG Dual-Series Chart */}
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full min-w-[520px] h-auto select-none"
                role="img"
                aria-label={`${selectedProgress?.exerciseName} progression chart`}
              >
                {/* Horizontal & Vertical subtle gridlines */}
                {yDomain.ticks.map((tick) => {
                  const y = yScale(tick);
                  return (
                    <g key={`h-${tick}`}>
                      <line
                        x1={pad.left}
                        y1={y}
                        x2={chartWidth - pad.right}
                        y2={y}
                        stroke="currentColor"
                        className="text-[var(--sl-border)]"
                        strokeWidth="1"
                        strokeOpacity="0.65"
                      />
                      <text
                        x={pad.left - 12}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="11"
                        className="fill-[var(--sl-muted)] font-mono"
                      >
                        {yDomain.decimals > 0 ? tick.toFixed(yDomain.decimals) : Math.round(tick).toLocaleString()}
                      </text>
                    </g>
                  );
                })}

                {chartData.map((d, i) => {
                  const show = chartData.length <= 10 || i % Math.ceil(chartData.length / 8) === 0 || i === chartData.length - 1;
                  if (!show) return null;
                  const x = xScale(i);
                  return (
                    <g key={`v-${d.date}-${i}`}>
                      <line
                        x1={x}
                        y1={pad.top}
                        x2={x}
                        y2={chartHeight - pad.bottom}
                        stroke="currentColor"
                        className="text-[var(--sl-border)]"
                        strokeWidth="1"
                        strokeOpacity="0.35"
                      />
                      <text
                        x={x}
                        y={chartHeight - pad.bottom + 18}
                        textAnchor="middle"
                        fontSize="11"
                        className="fill-[var(--sl-muted)] font-mono"
                      >
                        {d.shortDate}
                      </text>
                    </g>
                  );
                })}

                {/* Solid crisp L-axes (clean publication style matching reference) */}
                <line
                  x1={pad.left}
                  y1={pad.top}
                  x2={pad.left}
                  y2={chartHeight - pad.bottom}
                  stroke="currentColor"
                  className="text-[var(--sl-border-strong)]"
                  strokeWidth="1.5"
                />
                <line
                  x1={pad.left}
                  y1={chartHeight - pad.bottom}
                  x2={chartWidth - pad.right}
                  y2={chartHeight - pad.bottom}
                  stroke="currentColor"
                  className="text-[var(--sl-border-strong)]"
                  strokeWidth="1.5"
                />

                {/* Bold Axis Titles */}
                <text
                  x={18}
                  y={pad.top + innerH / 2}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  className="fill-[var(--sl-text)]"
                  transform={`rotate(-90 18 ${pad.top + innerH / 2})`}
                >
                  {yAxisTitle}
                </text>
                <text
                  x={pad.left + innerW / 2}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  className="fill-[var(--sl-text)]"
                >
                  Session Timeline ({chartData.length} logged)
                </text>

                {/* Target Pace Line (teal-emerald reference matching screenshot) */}
                {targetPath && (
                  <path
                    d={targetPath}
                    fill="none"
                    stroke="#34b38c"
                    strokeWidth="2.2"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />
                )}

                {/* Actual Performance Smooth Curve (ice-blue System line) */}
                {chartData.length > 1 && (
                  <path
                    d={actualPath}
                    fill="none"
                    stroke="#55aef2"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Subtle vertical hover guide */}
                {hoveredIdx !== null && actualPts[hoveredIdx] && (
                  <line
                    x1={actualPts[hoveredIdx].x}
                    y1={pad.top}
                    x2={actualPts[hoveredIdx].x}
                    y2={chartHeight - pad.bottom}
                    stroke="#55aef2"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    strokeOpacity="0.6"
                  />
                )}

                {/* Hollow Diamond Markers for Target Pace */}
                {targetPts.map((pt, i) => (
                  <polygon
                    key={`td-${i}`}
                    points={getDiamondPoints(pt.x, pt.y, 4.6)}
                    fill="var(--sl-surface)"
                    stroke="#34b38c"
                    strokeWidth="2"
                  />
                ))}

                {/* Hollow Diamond Markers for Actual Performance */}
                {actualPts.map((pt, i) => {
                  const isActive = hoveredIdx === i || (hoveredIdx === null && i === actualPts.length - 1);
                  return (
                    <g
                      key={`ad-${i}`}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      <polygon
                        points={getDiamondPoints(pt.x, pt.y, isActive ? 6.8 : 5.2)}
                        fill="var(--sl-surface)"
                        stroke={isActive ? '#e6edf5' : '#55aef2'}
                        strokeWidth={isActive ? 2.6 : 2.2}
                      />
                    </g>
                  );
                })}

                {/* Dynamic Callout Bubble pointing to active/latest point */}
                {activePoint && actualPts[hoveredIdx ?? actualPts.length - 1] && (() => {
                  const idx = hoveredIdx ?? actualPts.length - 1;
                  const pt = actualPts[idx];
                  const calloutText = `${activePoint.shortDate}: ${activePoint.label}`;
                  const boxW = Math.max(118, calloutText.length * 6.8 + 20);
                  const boxX = Math.min(Math.max(pad.left + 4, pt.x - boxW / 2), chartWidth - pad.right - boxW);
                  const placeBelow = pt.y < pad.top + 40;
                  const boxY = placeBelow ? pt.y + 14 : pt.y - 34;

                  return (
                    <g pointerEvents="none">
                      <rect
                        x={boxX}
                        y={boxY}
                        width={boxW}
                        height={24}
                        rx="2"
                        fill="var(--sl-surface-2)"
                        stroke="#55aef2"
                        strokeWidth="1"
                      />
                      <text
                        x={boxX + boxW / 2}
                        y={boxY + 15.5}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        className="fill-[var(--sl-text)] font-mono"
                      >
                        {calloutText}
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>

            {/* Right-Side Legend & Performance Readout (matching reference layout) */}
            <aside className="border-t xl:border-t-0 xl:border-l border-[var(--sl-border)] pt-4 xl:pt-0 xl:pl-6 space-y-5">
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <svg width="24" height="14" className="shrink-0 mt-0.5">
                    <line x1="0" y1="7" x2="24" y2="7" stroke="#55aef2" strokeWidth="2.2" />
                    <polygon points="12,2.5 16.5,7 12,11.5 7.5,7" fill="var(--sl-surface)" stroke="#55aef2" strokeWidth="1.8" />
                  </svg>
                  <div>
                    <p className="text-xs font-semibold text-[var(--sl-text)]">Actual Performance</p>
                    <p className="text-[11px] text-[var(--sl-muted)] leading-snug mt-0.5">
                      Recorded peak metric from each completed session.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <svg width="24" height="14" className="shrink-0 mt-0.5">
                    <line x1="0" y1="7" x2="24" y2="7" stroke="#34b38c" strokeWidth="2" strokeDasharray="4 3" />
                    <polygon points="12,2.5 16.5,7 12,11.5 7.5,7" fill="var(--sl-surface)" stroke="#34b38c" strokeWidth="1.8" />
                  </svg>
                  <div>
                    <p className="text-xs font-semibold text-[var(--sl-text)]">Target Overload Pace</p>
                    <p className="text-[11px] text-[var(--sl-muted)] leading-snug mt-0.5">
                      Steady linear benchmark starting from your first logged point.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--sl-border)] space-y-2.5 font-mono text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--sl-muted)]">Current</span>
                  <span className="font-semibold text-[var(--sl-text)]">{latest?.label ?? '-'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--sl-muted)]">Start</span>
                  <span className="text-[var(--sl-text)]">{chartData[0]?.label ?? '-'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--sl-muted)]">Delta</span>
                  <span
                    className={cn(
                      'font-semibold',
                      delta > 0 && 'text-[#4fd1a5]',
                      delta < 0 && 'text-[#f08b91]',
                      delta === 0 && 'text-[var(--sl-muted)]'
                    )}
                  >
                    {delta > 0 ? `+${Number(delta.toFixed(1))}` : Number(delta.toFixed(1))}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--sl-muted)]">Best PR</span>
                  <span className="text-[#85c9fa] font-semibold">
                    {formatWeight(personalRecords.maxWeight, settings.unitSystem)} × {personalRecords.maxReps}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </Card>

      {/* Monochrome System PR Cards */}
      {selectedExerciseId && (personalRecords.maxWeight > 0 || personalRecords.maxReps > 0) && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Max Weight', value: formatWeight(personalRecords.maxWeight, settings.unitSystem), icon: Dumbbell },
            { label: 'Max Reps', value: String(personalRecords.maxReps), icon: Activity },
            { label: 'Max Volume', value: personalRecords.maxVolume.toLocaleString(), icon: BarChart2 },
            { label: 'Est. 1RM', value: formatWeight(personalRecords.estimated1RM, settings.unitSystem), icon: Target },
          ].map((stat) => (
            <Card key={stat.label} padding="md" className="system-stat-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sl-muted)]">{stat.label}</p>
                  <p className="mt-2 text-2xl font-semibold text-[var(--sl-text)] tabular-nums leading-none">{stat.value}</p>
                </div>
                <stat.icon className="w-4 h-4 text-[var(--sl-accent)] shrink-0 mt-0.5" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Clean 12-Week Volume & 12-Month Frequency side by side */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card padding="lg" className="system-panel">
          <CardHeader>
            <div className="flex items-baseline justify-between">
              <CardTitle>Weekly Volume (12 Weeks)</CardTitle>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sl-muted)]">
                {unitLabel}·reps
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-[44px_minmax(0,1fr)] gap-2 items-end h-44">
              <div className="h-full flex flex-col justify-between pb-6 text-right font-mono text-[10px] text-[var(--sl-muted)] tabular-nums">
                {weeklyTickDomain.ticks.slice().reverse().map((t) => (
                  <span key={t}>{Math.round(t).toLocaleString()}</span>
                ))}
              </div>
              <div className="h-full flex flex-col justify-between">
                <div className="relative flex-1 flex items-end gap-1.5 border-l border-b border-[var(--sl-border-strong)] px-1.5 pb-px">
                  {weeklyVolumeSeries.map((wk) => {
                    const pct = weeklyTickDomain.max > 0 ? (wk.volume / weeklyTickDomain.max) * 100 : 0;
                    return (
                      <div key={wk.key} className="flex-1 h-full flex items-end group relative">
                        <div
                          className={cn(
                            'w-full rounded-t-[1px] transition-colors',
                            wk.volume > 0 ? 'bg-[#55aef2] group-hover:bg-[#85c9fa]' : 'bg-[var(--sl-border)]/45'
                          )}
                          style={{ height: `${wk.volume > 0 ? Math.max(4, pct) : 2}%` }}
                          title={`${wk.label}: ${wk.volume.toLocaleString()} ${unitLabel}·reps (${wk.workouts} workout${wk.workouts !== 1 ? 's' : ''})`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between pt-2 px-1 font-mono text-[9px] text-[var(--sl-muted)]">
                  {weeklyVolumeSeries.map((wk, i) => (
                    <span key={wk.key} className="flex-1 text-center truncate">
                      {i % 3 === 0 || i === weeklyVolumeSeries.length - 1 ? wk.label : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card padding="lg" className="system-panel">
          <CardHeader>
            <div className="flex items-baseline justify-between">
              <CardTitle>Monthly Frequency (12 Months)</CardTitle>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#34b38c]">
                Target: {monthlyGoal}/mo
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-2 items-end h-44">
              <div className="h-full flex flex-col justify-between pb-6 text-right font-mono text-[10px] text-[var(--sl-muted)] tabular-nums">
                <span>{maxMonthCount}</span>
                <span>{Math.round(maxMonthCount / 2)}</span>
                <span>0</span>
              </div>
              <div className="h-full flex flex-col justify-between">
                <div className="relative flex-1 flex items-end gap-2 border-l border-b border-[var(--sl-border-strong)] px-2 pb-px">
                  {/* Dashed monthly goal reference line */}
                  <div
                    className="absolute inset-x-0 border-t border-dashed border-[#34b38c]/70 pointer-events-none"
                    style={{ bottom: `${(monthlyGoal / maxMonthCount) * 100}%` }}
                  />
                  {monthlySeries.map((m) => {
                    const pct = (m.count / maxMonthCount) * 100;
                    return (
                      <div key={m.ym} className="flex-1 h-full flex items-end group">
                        <div
                          className={cn(
                            'w-full rounded-t-[1px] transition-colors',
                            m.count > 0 ? 'bg-[#2b7dc4] group-hover:bg-[#55aef2]' : 'bg-[var(--sl-border)]/45'
                          )}
                          style={{ height: `${m.count > 0 ? Math.max(5, pct) : 2}%` }}
                          title={`${m.label} ${m.ym.slice(0, 4)}: ${m.count} active day${m.count !== 1 ? 's' : ''}`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between pt-2 px-1 font-mono text-[10px] text-[var(--sl-muted)]">
                  {monthlySeries.map((m) => (
                    <span key={m.ym} className="flex-1 text-center">{m.label}</span>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Muscle Group Distribution */}
      {muscleDistribution.length > 0 && (
        <Card padding="lg" className="system-panel">
          <CardHeader>
            <CardTitle>Muscle Group Volume Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3.5">
              {muscleDistribution.slice(0, 10).map((group) => (
                <div key={group.muscleGroup} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-[var(--sl-text)] capitalize truncate">
                      {group.muscleGroup.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono text-[var(--sl-muted)] tabular-nums shrink-0">
                      {group.percentage}% · {group.volume.toLocaleString()} {unitLabel}·reps
                    </span>
                  </div>
                  <div className="sl-progress-track">
                    <div
                      className="sl-progress-fill"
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

function getISOWeekKey(date: Date): string {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNr = (target.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const diff = target.getTime() - firstThursday.getTime();
  const week = 1 + Math.round(diff / (7 * 24 * 60 * 60 * 1000));
  return `${target.getFullYear()}-W${String(week).padStart(2, '0')}`;
}
