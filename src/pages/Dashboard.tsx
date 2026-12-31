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
  TrendingUp
} from 'lucide-react';
import { cn, getTodayISO, formatDuration, getRelativeTime } from '../utils/helpers';
import { useGymStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button, Input } from '../components/ui';
import { WorkoutBuilder } from '../components/WorkoutBuilder';
import { Calendar as CalendarComponent } from '../components/Calendar';
import { Modal } from '../components/ui/Modal';

export const Dashboard: React.FC = () => {
  const {
    workouts,
    templates,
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
  const activeWorkout = todayWorkouts.find((w) => !w.completed);
  const completedToday = todayWorkouts.filter((w) => w.completed);
  const streak = getStreak();
  const totalThisYear = getTotalGymDays(new Date().getFullYear());

  // Recent workouts
  const recentWorkouts = workouts
    .filter((w) => w.completed)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  // Quick stats
  const totalWorkouts = workouts.filter((w) => w.completed).length;
  const totalVolume = workouts
    .filter((w) => w.completed)
    .reduce((sum, w) => sum + w.exercises.reduce((s, ex) =>
      s + ex.sets.filter((set) => set.completed).reduce((v, set) => v + set.weight * set.reps, 0), 0), 0);

  const handleStartWorkout = () => {
    if (newWorkoutName.trim()) {
      const workout = startWorkout(newWorkoutName.trim());
      setShowNewWorkout(false);
      setNewWorkoutName('');
      setActiveWorkoutId(workout.id);
    }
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
    { name: 'Push Day', icon: Dumbbell, color: 'bg-red-500' },
    { name: 'Pull Day', icon: Dumbbell, color: 'bg-blue-500' },
    { name: 'Leg Day', icon: Activity, color: 'bg-green-500' },
    { name: 'Upper Body', icon: Dumbbell, color: 'bg-purple-500' },
    { name: 'Lower Body', icon: Activity, color: 'bg-orange-500' },
    { name: 'Full Body', icon: Target, color: 'bg-pink-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">
            {streak > 0 ? `🔥 ${streak} day streak! Keep it up!` : 'Ready to crush your workout?'}
          </p>
        </div>
        <Button onClick={() => setShowNewWorkout(true)} icon={<Plus className="w-4 h-4" />} size="lg">
          Start Workout
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
              <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{totalWorkouts}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Workouts</p>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <Target className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{totalThisYear}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Gym Days This Year</p>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
              <Zap className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{Math.round(totalVolume).toLocaleString()}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Volume (kg·reps)</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Today's Workouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Workout / Start New */}
        <Card padding="lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Today's Workout
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeWorkout ? (
              <div className="space-y-4">
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{activeWorkout.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {activeWorkout.exercises.length} exercises •
                        {activeWorkout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)} sets
                      </p>
                    </div>
                    <span className="px-3 py-1 text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 rounded-full">
                      In Progress
                    </span>
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={() => setActiveWorkoutId(activeWorkout.id)}
                  icon={<Dumbbell className="w-4 h-4" />}
                >
                  Continue Workout
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowNewWorkout(true)}
                  icon={<Plus className="w-4 h-4" />}
                >
                  Start Another Workout
                </Button>
              </div>
            ) : completedToday.length > 0 ? (
              <div className="space-y-4">
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                      <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">Workout Complete!</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {completedToday.length} workout{completedToday.length !== 1 ? 's' : ''} completed today
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowNewWorkout(true)}
                  icon={<Plus className="w-4 h-4" />}
                >
                  Start Another Workout
                </Button>
              </div>
            ) : (
              <div className="space-y-4 text-center py-8">
                <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-xl mx-auto max-w-xs">
                  <Dumbbell className="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">No workout today yet</h3>
                <p className="text-gray-500 dark:text-gray-400">Start your first workout to begin tracking</p>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  {workoutTemplates.map((template) => (
                    <Button
                      key={template.name}
                      variant="outline"
                      className="h-20 flex flex-col gap-2"
                      onClick={() => {
                        handleStartNamedWorkout(template.name);
                      }}
                    >
                      <div className={cn('p-2 rounded-lg', template.color)}>
                        <template.icon className="w-5 h-5 text-white" />
                      </div>
                      <span className="text-sm font-medium">{template.name}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions / Recent Workouts */}
        <Card padding="lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Workouts
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {recentWorkouts.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Dumbbell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No workouts yet</p>
                <p className="text-sm">Complete your first workout to see history</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentWorkouts.map((workout) => (
                  <button
                    key={workout.id}
                    onClick={() => setActiveWorkoutId(workout.id)}
                    className="w-full p-3 rounded-lg text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <Dumbbell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 dark:text-gray-100 truncate">{workout.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                          <span>{getRelativeTime(workout.date)}</span>
                          <span>•</span>
                          <span>{workout.exercises.length} exercises</span>
                          {workout.duration && (
                            <>
                              <span>•</span>
                              <span>{formatDuration(workout.duration)}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <TrendingUp className="w-5 h-5 text-gray-400" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Year Activity */}
      <CalendarComponent view="year" />

      {/* Active Workout Builder Modal */}
      <Modal
        isOpen={!!activeWorkoutId}
        onClose={() => setActiveWorkoutId(null)}
        title="Workout in Progress"
        size="full"
        showCloseButton={true}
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

      {/* New Workout Modal */}
      <Modal
        isOpen={showNewWorkout}
        onClose={() => { setShowNewWorkout(false); setNewWorkoutName(''); }}
        title="Start New Workout"
        description="Give your workout a name to get started"
        closeOnEscape={true}
        closeOnOverlayClick={true}
      >
        <div className="space-y-4">
          <Input
            label="Workout Name"
            placeholder="e.g., Push Day, Leg Day, Full Body..."
            value={newWorkoutName}
            onChange={(e) => setNewWorkoutName(e.target.value)}
            autoFocus
          />

          {/* Recent Workouts */}
          {recentWorkouts.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Recent Workouts</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {recentWorkouts.map((workout) => (
                  <Button
                    key={workout.id}
                    variant="outline"
                    className="w-full justify-start gap-3 h-16"
                    onClick={() => {
                      setNewWorkoutName(workout.name);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <Dumbbell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <p className="font-medium text-gray-900 dark:text-gray-100 truncate">{workout.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {workout.exercises.length} exercises • {workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)} sets
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">{new Date(workout.date).toLocaleDateString()}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Quick Start Templates</h4>
            <div className="grid grid-cols-2 gap-3">
              {workoutTemplates.map((template) => (
                <Button
                  key={template.name}
                  variant="outline"
                  className="h-20 flex flex-col gap-2"
                  onClick={() => handleStartNamedWorkout(template.name)}
                >
                  <div className={cn('p-2 rounded-lg', template.color)}>
                    <template.icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-sm font-medium">{template.name}</span>
                </Button>
              ))}
            </div>
          </div>

          {templates.length > 0 && (
            <div className="space-y-3 pt-2">
              <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Saved Templates</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {templates.map((template) => (
                  <Button
                    key={template.id}
                    variant="outline"
                    className="h-20 flex flex-col gap-2"
                    onClick={() => handleStartTemplate(template.id)}
                  >
                    <Dumbbell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-medium">{template.name}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => { setShowNewWorkout(false); setNewWorkoutName(''); }}>
              Cancel
            </Button>
            <Button onClick={handleStartWorkout} disabled={!newWorkoutName.trim()}>
              Start Workout
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};