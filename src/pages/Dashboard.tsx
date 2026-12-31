import React, { useState } from 'react';
import {
  Plus,
  Dumbbell,
  Clock,
  Zap,
  Flame,
  Target,
  Activity,
  CheckCircle2,
  Calendar,
  ArrowUpRight
} from 'lucide-react';
import { getTodayISO, formatDuration, getRelativeTime, parseISODate } from '../utils/helpers';
import { useGymStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button, Input } from '../components/ui';
import { WorkoutBuilder } from '../components/WorkoutBuilder';
import { Calendar as CalendarComponent } from '../components/Calendar';
import { Modal } from '../components/ui/Modal';

function getHunterRank(completedCount: number): { rank: string; nextRank: string; nextAt: number } {
  if (completedCount >= 100) return { rank: 'S-RANK', nextRank: 'MAX', nextAt: 100 };
  if (completedCount >= 60) return { rank: 'A-RANK', nextRank: 'S-RANK', nextAt: 100 };
  if (completedCount >= 35) return { rank: 'B-RANK', nextRank: 'A-RANK', nextAt: 60 };
  if (completedCount >= 18) return { rank: 'C-RANK', nextRank: 'B-RANK', nextAt: 35 };
  if (completedCount >= 6) return { rank: 'D-RANK', nextRank: 'C-RANK', nextAt: 18 };
  return { rank: 'E-RANK', nextRank: 'D-RANK', nextAt: 6 };
}

export const Dashboard: React.FC = () => {
  const {
    workouts,
    gymDays,
    templates,
    settings,
    startWorkout,
    createWorkoutFromTemplate,
    getWorkoutsByDate,
    getStreak,
    getTotalGymDays,
    completeWorkout
  } = useGymStore();

  const [showNewWorkout, setShowNewWorkout] = useState(false);
  const [newWorkoutName, setNewWorkoutName] = useState('');
  const [activeWorkoutId, setActiveWorkoutId] = useState<string | null>(null);

  const today = getTodayISO();
  const todayWorkouts = getWorkoutsByDate(today);
  const activeWorkout = todayWorkouts.find((workout) => !workout.completed);
  const completedToday = todayWorkouts.filter((workout) => workout.completed);
  const streak = getStreak();
  const totalThisYear = getTotalGymDays(new Date().getFullYear());
  const totalWorkouts = workouts.filter((workout) => workout.completed).length;
  const totalVolume = workouts
    .filter((workout) => workout.completed)
    .reduce((sum, workout) => sum + workout.exercises.reduce((exerciseSum, exercise) =>
      exerciseSum + exercise.sets
        .filter((set) => set.completed || set.weight > 0 || set.reps > 0)
        .reduce((volume, set) => volume + (set.weight || 0) * (set.reps || 0), 0), 0), 0);

  const recentWorkouts = workouts
    .filter((workout) => workout.completed)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  const activeDatesThisWeek = new Set<string>();
  gymDays.forEach((day) => {
    if (!day.hasWorkout) return;
    const d = parseISODate(day.date);
    if (d >= weekStart && d <= weekEnd) activeDatesThisWeek.add(day.date);
  });
  workouts.forEach((workout) => {
    if (!workout.completed) return;
    const d = parseISODate(workout.date);
    if (d >= weekStart && d <= weekEnd) activeDatesThisWeek.add(workout.date);
  });
  const currentWeekDays = activeDatesThisWeek.size;

  const weeklyGoal = Math.max(1, settings.weeklyGoal || 4);
  const weeklyPct = Math.min(100, (currentWeekDays / weeklyGoal) * 100);
  const rankInfo = getHunterRank(totalWorkouts);

  const handleStartWorkout = () => {
    if (!newWorkoutName.trim()) return;
    const workout = startWorkout(newWorkoutName.trim());
    setShowNewWorkout(false);
    setNewWorkoutName('');
    setActiveWorkoutId(workout.id);
  };

  const handleStartNamedWorkout = (name: string) => {
    const workout = startWorkout(name);
    setShowNewWorkout(false);
    setNewWorkoutName('');
    setActiveWorkoutId(workout.id);
  };

  const handleStartTemplate = (templateId: string) => {
    const workout = createWorkoutFromTemplate(templateId);
    if (!workout) return;
    setShowNewWorkout(false);
    setActiveWorkoutId(workout.id);
  };

  const workoutTemplates = [
    { name: 'Push Day', code: '01', icon: Dumbbell },
    { name: 'Pull Day', code: '02', icon: Dumbbell },
    { name: 'Leg Day', code: '03', icon: Activity },
    { name: 'Upper Body', code: '04', icon: Dumbbell },
    { name: 'Lower Body', code: '05', icon: Activity },
    { name: 'Full Body', code: '06', icon: Target },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Primary System Window Header */}
      <section className="system-hero sl-reticle">
        <div className="system-hero-grid" aria-hidden="true" />
        <div className="system-hero-content">
          <div className="system-hero-copy-block">
            <div className="system-chip">
              <span className="system-chip-dot" aria-hidden="true" />
              <span>Daily Quest · Status Active</span>
            </div>
            <h1 className="system-hero-title">Strength training in progress.</h1>
            <p className="system-hero-copy">
              Complete today’s session to preserve your streak and log progressive overload toward your next rank.
            </p>
          </div>
          <div className="system-hero-actions">
            <div className="system-hero-stat">
              <span>STREAK</span>
              <div className="system-hero-stat-row">
                <strong>{streak}</strong>
                <small>days</small>
              </div>
            </div>
            <Button
              onClick={() => setShowNewWorkout(true)}
              icon={<Plus className="w-4 h-4" />}
              size="lg"
              className="system-primary-action"
            >
              Start Workout
            </Button>
          </div>
        </div>
      </section>

      {/* Structured System Readout Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 border border-[var(--sl-border)] bg-[var(--sl-surface)] rounded-[2px]">
        <div className="p-5 border-b lg:border-b-0 lg:border-r border-[var(--sl-border)]">
          <p className="sl-eyebrow">01 / Weekly Quota</p>
          <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-[var(--sl-text)]">Training Consistency</h2>
          <p className="mt-1 text-xs text-[var(--sl-muted)]">
            Clear {weeklyGoal} sessions this week to fulfill your active quota.
          </p>
          <div className="mt-4 sl-progress-track">
            <div className="sl-progress-fill" style={{ width: `${weeklyPct}%` }} />
          </div>
          <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums">
            <span className="text-[var(--sl-text)]">{Math.min(weeklyGoal, currentWeekDays)} / {weeklyGoal} DAYS</span>
            <span className="text-[var(--sl-muted)]">{Math.round(weeklyPct)}%</span>
          </div>
        </div>

        <div className="p-5 border-b lg:border-b-0 lg:border-r border-[var(--sl-border)]">
          <p className="sl-eyebrow">02 / Hunter Rank</p>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-[0.06em] text-[var(--sl-text)]">{rankInfo.rank}</h2>
            <span className="font-mono text-[11px] text-[var(--sl-muted)] tabular-nums">XP {totalWorkouts * 120}</span>
          </div>
          <p className="mt-1 text-xs text-[var(--sl-muted)]">
            Rank advances automatically with completed sessions.
          </p>
          <div className="mt-4 sl-progress-track">
            <div
              className="sl-progress-fill"
              style={{ width: `${Math.min(100, (totalWorkouts / rankInfo.nextAt) * 100)}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums">
            <span className="text-[var(--sl-text)]">{totalWorkouts} / {rankInfo.nextAt} LOGS</span>
            <span className="text-[var(--sl-muted)]">NEXT: {rankInfo.nextRank}</span>
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between">
          <div>
            <p className="sl-eyebrow">03 / Loadouts</p>
            <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-[var(--sl-text)]">Saved Protocols</h2>
            <p className="mt-1 text-xs text-[var(--sl-muted)]">
              {templates.length} reusable workout template{templates.length !== 1 ? 's' : ''} staged for immediate start.
            </p>
          </div>
          <button
            type="button"
            className="mt-4 inline-flex items-center gap-1.5 self-start font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--sl-accent)] hover:text-[var(--sl-accent-bright)] border-b border-[var(--sl-accent)]/50 pb-0.5"
            onClick={() => setShowNewWorkout(true)}
          >
            Open Loadouts
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card padding="md" className="system-stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sl-muted)]">Day Streak</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--sl-text)] tabular-nums leading-none">{streak}</p>
            </div>
            <Flame className="w-4 h-4 text-[var(--sl-danger)] shrink-0 mt-0.5" />
          </div>
        </Card>
        <Card padding="md" className="system-stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sl-muted)]">Completed</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--sl-text)] tabular-nums leading-none">{totalWorkouts}</p>
            </div>
            <CheckCircle2 className="w-4 h-4 text-[var(--sl-accent)] shrink-0 mt-0.5" />
          </div>
        </Card>
        <Card padding="md" className="system-stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sl-muted)]">Active Days</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--sl-text)] tabular-nums leading-none">{totalThisYear}</p>
            </div>
            <Target className="w-4 h-4 text-[var(--sl-accent)] shrink-0 mt-0.5" />
          </div>
        </Card>
        <Card padding="md" className="system-stat-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sl-muted)]">Total Volume</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--sl-text)] tabular-nums leading-none">
                {Math.round(totalVolume).toLocaleString()}
              </p>
            </div>
            <Zap className="w-4 h-4 text-[var(--sl-accent)] shrink-0 mt-0.5" />
          </div>
        </Card>
      </div>

      {/* Main Action Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card padding="lg" className="system-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--sl-accent)]" />
              Today’s Session
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeWorkout ? (
              <div className="space-y-4">
                <div className="p-4 bg-[var(--sl-surface-2)] rounded-[2px] border border-[var(--sl-border)] border-l-2 border-l-[var(--sl-accent)]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sl-accent)]">In Progress</p>
                  <h3 className="mt-1 font-semibold text-[var(--sl-text)]">{activeWorkout.name}</h3>
                  <p className="mt-0.5 text-xs text-[var(--sl-muted)] tabular-nums">
                    {activeWorkout.exercises.length} exercises · {activeWorkout.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0)} sets
                  </p>
                </div>
                <Button className="w-full" size="lg" onClick={() => setActiveWorkoutId(activeWorkout.id)} icon={<Dumbbell className="w-4 h-4" />}>
                  Continue Session
                </Button>
                <Button variant="outline" className="w-full" onClick={() => setShowNewWorkout(true)} icon={<Plus className="w-4 h-4" />}>
                  Start Another Session
                </Button>
              </div>
            ) : completedToday.length > 0 ? (
              <div className="space-y-4">
                <div className="p-4 bg-[var(--sl-surface-2)] rounded-[2px] border border-[var(--sl-border)] border-l-2 border-l-[var(--sl-accent)]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--sl-accent)]">Quota Cleared</p>
                  <h3 className="mt-1 font-semibold text-[var(--sl-text)]">Daily Quest Complete</h3>
                  <p className="mt-0.5 text-xs text-[var(--sl-muted)]">
                    {completedToday.length} session{completedToday.length !== 1 ? 's' : ''} logged today.
                  </p>
                </div>
                <Button variant="outline" className="w-full" onClick={() => setShowNewWorkout(true)} icon={<Plus className="w-4 h-4" />}>
                  Log Additional Session
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[var(--sl-muted)]">
                  <span>Select a protocol to deploy today’s workout.</span>
                  <span className="font-mono uppercase tracking-[0.12em]">Idle</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {workoutTemplates.map((template) => (
                    <button
                      key={template.name}
                      type="button"
                      onClick={() => handleStartNamedWorkout(template.name)}
                      className="group p-3.5 text-left bg-[var(--sl-surface-2)] border border-[var(--sl-border)] hover:border-[var(--sl-accent)] rounded-[2px] transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--sl-muted)] group-hover:text-[var(--sl-accent)]">
                          {template.code}
                        </span>
                        <template.icon className="w-3.5 h-3.5 text-[var(--sl-muted)] group-hover:text-[var(--sl-accent)]" />
                      </div>
                      <p className="mt-2 text-sm font-medium text-[var(--sl-text)]">{template.name}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card padding="lg" className="system-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--sl-accent)]" />
              Recent Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentWorkouts.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-[var(--sl-border)] rounded-[2px]">
                <Dumbbell className="w-8 h-8 mx-auto mb-2.5 text-[var(--sl-muted)] opacity-60" />
                <p className="text-sm font-medium text-[var(--sl-text)]">No records logged</p>
                <p className="text-xs text-[var(--sl-muted)] mt-1">Complete your first session to populate combat logs.</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--sl-border)] border border-[var(--sl-border)] rounded-[2px]">
                {recentWorkouts.map((workout) => (
                  <button
                    key={workout.id}
                    type="button"
                    onClick={() => setActiveWorkoutId(workout.id)}
                    className="w-full px-4 py-3 text-left bg-[var(--sl-surface)] hover:bg-[var(--sl-surface-2)] transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate text-[var(--sl-text)] group-hover:text-[var(--sl-accent)]">
                        {workout.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--sl-muted)] tabular-nums">
                        {getRelativeTime(workout.date)} · {workout.exercises.length} ex{workout.duration ? ` · ${formatDuration(workout.duration)}` : ''}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[var(--sl-muted)] group-hover:text-[var(--sl-accent)] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CalendarComponent view="year" />

      <Modal
        isOpen={!!activeWorkoutId}
        onClose={() => setActiveWorkoutId(null)}
        size="full"
        showCloseButton={false}
        closeOnOverlayClick={false}
        closeOnEscape={true}
      >
        {activeWorkoutId && (
          <WorkoutBuilder
            workoutId={activeWorkoutId}
            onExit={() => setActiveWorkoutId(null)}
            onFinish={() => {
              completeWorkout(activeWorkoutId);
              setActiveWorkoutId(null);
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={showNewWorkout}
        onClose={() => { setShowNewWorkout(false); setNewWorkoutName(''); }}
        title="Initialize Session"
        description="Name your workout or deploy a saved protocol"
        closeOnEscape={true}
        closeOnOverlayClick={true}
      >
        <div className="space-y-4">
          <Input
            label="Session Name"
            placeholder="e.g., Push Day, Leg Day, Full Body..."
            value={newWorkoutName}
            onChange={(event) => setNewWorkoutName(event.target.value)}
            autoFocus
          />
          {recentWorkouts.length > 0 && (
            <div className="space-y-2">
              <h4 className="sl-eyebrow">Recent Sessions</h4>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {recentWorkouts.map((workout) => (
                  <Button
                    key={workout.id}
                    variant="outline"
                    className="w-full justify-start gap-3 h-10"
                    onClick={() => setNewWorkoutName(workout.name)}
                  >
                    <Dumbbell className="w-3.5 h-3.5 text-[var(--sl-accent)]" />
                    <span className="flex-1 text-left truncate">{workout.name}</span>
                    <span className="font-mono text-[10px] text-[var(--sl-muted)]">
                      {new Date(workout.date).toLocaleDateString()}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <h4 className="sl-eyebrow">Quick Protocols</h4>
            <div className="grid grid-cols-2 gap-2">
              {workoutTemplates.map((template) => (
                <button
                  key={template.name}
                  type="button"
                  onClick={() => handleStartNamedWorkout(template.name)}
                  className="flex items-center gap-2.5 px-3 py-2.5 bg-[var(--sl-surface-2)] border border-[var(--sl-border)] hover:border-[var(--sl-accent)] rounded-[2px] text-left transition-colors"
                >
                  <template.icon className="w-3.5 h-3.5 text-[var(--sl-accent)] shrink-0" />
                  <span className="text-sm font-medium text-[var(--sl-text)]">{template.name}</span>
                </button>
              ))}
            </div>
          </div>
          {templates.length > 0 && (
            <div className="space-y-2 pt-1">
              <h4 className="sl-eyebrow">Saved Loadouts</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {templates.map((template) => (
                  <Button
                    key={template.id}
                    variant="outline"
                    className="justify-start gap-2.5 h-10"
                    onClick={() => handleStartTemplate(template.id)}
                  >
                    <Dumbbell className="w-3.5 h-3.5 text-[var(--sl-accent)]" />
                    <span className="text-sm font-medium truncate">{template.name}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--sl-border)]">
            <Button variant="secondary" onClick={() => { setShowNewWorkout(false); setNewWorkoutName(''); }}>
              Cancel
            </Button>
            <Button onClick={handleStartWorkout} disabled={!newWorkoutName.trim()}>
              Begin Session
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
