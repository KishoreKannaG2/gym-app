import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  GripVertical,
  Trash2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Zap,
  Clock,
  AlertCircle,
  Copy,
  BookmarkPlus,
  X,
  CheckCircle2
} from 'lucide-react';
import { cn, calculate1RM, calculateVolume } from '../utils/helpers';
import { useGymStore } from '../store';
import { Button, Input, Select } from './ui';
import { Card } from './ui/Card';
import { Modal } from './ui/Modal';
import type { WorkoutExercise, ExerciseSet } from '../types';

interface WorkoutBuilderProps {
  workoutId: string;
  onExit: () => void;
  onFinish: () => void;
}

export const WorkoutBuilder: React.FC<WorkoutBuilderProps> = ({ workoutId, onExit, onFinish }) => {
  const {
    workouts,
    exercises,
    getExercise,
    addExerciseToWorkout,
    removeExerciseFromWorkout,
    addSetToExercise,
    updateSet,
    deleteSet,
    replicateExerciseSets,
    saveWorkoutTemplate,
    settings,
  } = useGymStore();

  const workout = workouts.find((w) => w.id === workoutId);
  if (!workout) return null;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState(workout.name);
  const [expandedExercises, setExpandedExercises] = useState<Set<string>>(new Set(workout.exercises.map((e) => e.id)));

  const categories = ['all', 'chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio', 'other'];

  const availableExercises = useMemo(() => {
    let result = selectedCategory === 'all'
      ? exercises
      : exercises.filter((exercise) => exercise.category === selectedCategory);
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      result = result.filter((exercise) =>
        exercise.name.toLowerCase().includes(query) ||
        exercise.category.toLowerCase().includes(query)
      );
    }
    return result;
  }, [exercises, selectedCategory, searchQuery]);

  const filteredExercises = useMemo(() => {
    let result = availableExercises;
    // Exclude already added exercises
    const addedIds = new Set(workout.exercises.map((e) => e.exerciseId));
    return result.filter((e) => !addedIds.has(e.id));
  }, [availableExercises, workout.exercises]);

  const toggleExercise = (exerciseId: string) => {
    setExpandedExercises((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseId)) next.delete(exerciseId);
      else next.add(exerciseId);
      return next;
    });
  };

  const handleAddSet = (exercise: WorkoutExercise) => {
    const nextSetNumber = exercise.sets.length + 1;
    const previousSet = exercise.sets[exercise.sets.length - 1];
    addSetToExercise(workoutId, exercise.id, {
      setNumber: nextSetNumber,
      weight: previousSet?.weight ?? 0,
      reps: previousSet?.reps ?? 0,
      completed: false,
    });
  };

  const handleSetChange = (exercise: WorkoutExercise, set: ExerciseSet, field: 'weight' | 'reps', value: number | undefined) => {
    updateSet(workoutId, exercise.id, set.id, { [field]: value });
  };

  const handleSetComplete = (exercise: WorkoutExercise, set: ExerciseSet) => {
    updateSet(workoutId, exercise.id, set.id, { completed: !set.completed });
  };

  const handleDeleteSet = (exercise: WorkoutExercise, set: ExerciseSet) => {
    deleteSet(workoutId, exercise.id, set.id);
  };

  const handleReplicateSets = (exercise: WorkoutExercise) => {
    replicateExerciseSets(workoutId, exercise.id);
  };

  const handleSaveTemplate = () => {
    const name = templateName.trim();
    if (!name) return;
    saveWorkoutTemplate(workoutId, name);
    setShowSaveTemplate(false);
  };

  const handleRemoveExercise = (exerciseId: string) => {
    removeExerciseFromWorkout(workoutId, exerciseId);
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      chest: 'bg-[#d9464f]/10 text-[#b4232d] border border-[#d9464f]/30 dark:text-[#f08b91]',
      back: 'bg-[#55aef2]/10 text-[#1d6eb8] border border-[#55aef2]/30 dark:text-[#85c9fa]',
      shoulders: 'bg-slate-500/10 text-slate-700 border border-slate-400/30 dark:text-slate-300',
      arms: 'bg-[#3b8fd9]/10 text-[#1e5a96] border border-[#3b8fd9]/30 dark:text-[#7fbbf0]',
      legs: 'bg-slate-600/10 text-slate-700 border border-slate-500/30 dark:text-slate-200',
      core: 'bg-slate-500/10 text-slate-700 border border-slate-400/30 dark:text-slate-300',
      cardio: 'bg-[#d9464f]/10 text-[#b4232d] border border-[#d9464f]/30 dark:text-[#f08b91]',
      other: 'bg-slate-500/10 text-slate-600 border border-slate-400/25 dark:text-slate-400',
    };
    return colors[category] || colors.other;
  };

  const calculateExerciseStats = (exercise: WorkoutExercise) => {
    const completedSets = exercise.sets.filter((s) => s.completed);
    if (completedSets.length === 0) return { totalVolume: 0, maxWeight: 0, maxReps: 0, est1RM: 0, totalSets: 0 };

    const totalVolume = completedSets.reduce((sum, s) => sum + s.weight * s.reps, 0);
    const maxWeight = Math.max(...completedSets.map((s) => s.weight));
    const maxReps = Math.max(...completedSets.map((s) => s.reps));
    const est1RM = calculate1RM(maxWeight, maxReps);
    const totalSets = completedSets.length;

    return { totalVolume, maxWeight, maxReps, est1RM, totalSets };
  };

  const totalVolume = workout.exercises.reduce((sum, ex) => sum + calculateExerciseStats(ex).totalVolume, 0);
  const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0);

  return (
    <div className="focus-gate flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
        <div className="flex items-center gap-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-gray-500">FOCUS GATE · CURRENT QUEST</span>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{workout.name}</h1>
          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 rounded-full">
            {workout.completed ? 'Completed' : 'In Progress'}
          </span>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
          <Button
            variant="ghost"
            size="sm"
            onClick={onExit}
            icon={<X className="w-4 h-4" />}
          >
            Exit workout
          </Button>
          <span className="flex items-center gap-1">
            <Dumbbell className="w-4 h-4" />
            {workout.exercises.length} exercises
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setTemplateName(workout.name);
              setShowSaveTemplate(true);
            }}
            icon={<BookmarkPlus className="w-4 h-4" />}
          >
            Save as Template
          </Button>
          <span className="flex items-center gap-1">
            <Zap className="w-4 h-4" />
            {totalSets} sets
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {Math.round(totalVolume)} kg·reps
          </span>
        </div>
      </div>

      {/* Add Exercise Modal Trigger */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-end">
          <Button onClick={() => setShowAddExercise(true)} icon={<Plus className="w-4 h-4" />}>
            Add Exercise
          </Button>
        </div>
      </div>

      {/* Exercise List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {workout.exercises.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
            <Dumbbell className="w-12 h-12 mb-4 opacity-50" />
            <p className="text-lg font-medium">No exercises yet</p>
            <p className="text-sm">Click "Add Exercise" to start building your workout</p>
          </div>
        ) : (
          workout.exercises.map((exercise, _index) => {
            const isExpanded = expandedExercises.has(exercise.id);
            const stats = calculateExerciseStats(exercise);
            const exerciseDef = getExercise(exercise.exerciseId);

            return (
              <Card key={exercise.id} variant="outlined" padding="none" className="overflow-hidden">
                {/* Exercise Header */}
                <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleExercise(exercise.id)}
                        className="p-1"
                        aria-label={isExpanded ? 'Collapse' : 'Expand'}
                      >
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReplicateSets(exercise)}
                        disabled={exercise.sets.length === 0}
                        className="gap-1"
                        aria-label="Replicate sets"
                        title="Replicate all sets"
                        icon={<Copy className="w-4 h-4" />}
                      >
                        Replicate sets
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1"
                        onMouseDown={(e) => e.preventDefault()} // Prevent focus
                      >
                        <GripVertical className="w-5 h-5 text-gray-400" />
                      </Button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">{exercise.name}</h3>
                          <span className={cn('px-2 py-0.5 text-xs font-medium rounded-full', getCategoryColor(exercise.category))}>
                            {exercise.category}
                          </span>
                        </div>
                        {exerciseDef && exerciseDef.muscleGroups.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {exerciseDef.muscleGroups.slice(0, 4).map((mg) => (
                              <span key={mg} className="px-2 py-0.5 text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                                {mg.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                              </span>
                            ))}
                            {exerciseDef.muscleGroups.length > 4 && (
                              <span className="px-2 py-0.5 text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                                +{exerciseDef.muscleGroups.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 hidden sm:flex">
                        <span className="flex items-center gap-1">
                          <Zap className="w-3 h-3" /> {stats.totalSets || exercise.sets.filter((s) => s.completed).length} sets
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {Math.round(stats.totalVolume)} vol
                        </span>
                        {stats.maxWeight > 0 && (
                          <span className="flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> {stats.maxWeight}kg × {stats.maxReps}
                          </span>
                        )}
                        {stats.est1RM > 0 && (
                          <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium">
                            ~{stats.est1RM}kg 1RM
                          </span>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveExercise(exercise.id)}
                        className="text-red-500 hover:text-red-700"
                        aria-label="Remove exercise"
                      >
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Exercise Sets - Expanded */}
                {isExpanded && (
                  <div className="p-4 space-y-3 animate-fade-in">
                    {/* Column Headers */}
                    <div className="grid grid-cols-12 gap-2 px-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <div className="col-span-1">Set</div>
                      <div className="col-span-3 sm:col-span-2">Weight ({settings.unitSystem === 'metric' ? 'kg' : 'lbs'})</div>
                      <div className="col-span-2 sm:col-span-2">Reps</div>
                      <div className="col-span-3 sm:col-span-3">Volume</div>
                      <div className="col-span-2 sm:col-span-3">Status</div>
                      <div className="col-span-1"></div>
                    </div>

                    {/* Sets */}
                    {exercise.sets.length === 0 ? (
                      <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                        No sets yet. Click "Add Set" to start tracking.
                      </div>
                    ) : (
                      exercise.sets.map((set, _setIndex) => (
                        <div key={set.id} className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-1 text-sm font-medium text-gray-500 dark:text-gray-400">
                            {set.setNumber}
                          </div>
                          <div className="col-span-3 sm:col-span-2">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="500"
                              value={set.weight || ''}
                              onChange={(e) => handleSetChange(exercise, set, 'weight', parseFloat(e.target.value) || 0)}
                              className={cn(
                                'w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-gray-800',
                                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                                set.completed ? 'bg-green-50 dark:bg-green-900/20 border-green-300' : 'border-gray-300 dark:border-gray-600'
                              )}
                              placeholder="Weight"
                            />
                          </div>
                          <div className="col-span-2 sm:col-span-2">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={set.reps || ''}
                              onChange={(e) => handleSetChange(exercise, set, 'reps', parseInt(e.target.value) || 0)}
                              className={cn(
                                'w-full px-3 py-2 text-sm rounded-lg border bg-white dark:bg-gray-800',
                                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
                                set.completed ? 'bg-green-50 dark:bg-green-900/20 border-green-300' : 'border-gray-300 dark:border-gray-600'
                              )}
                              placeholder="Reps"
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-3 text-sm font-mono text-gray-600 dark:text-gray-400">
                            {set.weight > 0 && set.reps > 0 ? `${calculateVolume(set.weight, set.reps)}` : '-'}
                          </div>
                          <div className="col-span-2 sm:col-span-3">
                            <Button
                              variant={set.completed ? 'primary' : 'outline'}
                              size="sm"
                              className="w-full"
                              onClick={() => handleSetComplete(exercise, set)}
                            >
                              {set.completed ? '✓ Done' : 'Mark Done'}
                            </Button>
                          </div>
                          <div className="col-span-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-700 p-1"
                              onClick={() => handleDeleteSet(exercise, set)}
                              aria-label="Delete set"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}

                    {/* Add Set Button */}
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => handleAddSet(exercise)}
                      icon={<Plus className="w-4 h-4" />}
                    >
                      Add Set
                    </Button>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* Sticky workout footer */}
      <div className="sticky bottom-0 z-20 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="flex items-center justify-end gap-3">
          <Button
            variant="primary"
            size="lg"
            onClick={onFinish}
            icon={<CheckCircle2 className="w-5 h-5" />}
          >
            Finish & complete quest
          </Button>
        </div>
      </div>

      {/* Add Exercise Modal */}
      <Modal
        isOpen={showAddExercise}
        onClose={() => setShowAddExercise(false)}
        title="Add Exercise"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                placeholder="Search exercises..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              options={categories.map((c) => ({ value: c, label: c === 'all' ? 'All Categories' : c.charAt(0).toUpperCase() + c.slice(1) }))}
            />
          </div>
          {filteredExercises.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">
                {availableExercises.length > 0 ? 'All matching exercises added' : 'No exercises found'}
              </p>
              <p className="text-sm">
                {availableExercises.length > 0
                  ? 'Remove an exercise from this workout to add it again.'
                  : 'Try a different search or category.'}
              </p>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {filteredExercises.map((exercise) => (
              <Button
                key={exercise.id}
                variant="outline"
                className="w-full justify-start gap-3"
                onClick={() => {
                  addExerciseToWorkout(workoutId, exercise.id);
                  setShowAddExercise(false);
                  setSearchQuery('');
                }}
              >
                <div className={cn('w-2 h-8 rounded', getCategoryColor(exercise.category).replace('text-', 'bg-').replace('dark:bg-', 'dark:bg-'))} />
                <div className="flex-1 text-left">
                  <p className="font-medium text-gray-900 dark:text-gray-100">{exercise.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{exercise.category}</p>
                </div>
                <Plus className="w-5 h-5 text-gray-400" />
              </Button>
            ))}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={showSaveTemplate}
        onClose={() => setShowSaveTemplate(false)}
        title="Save Workout Template"
        description="Save this workout's exercises and set values for reuse"
      >
        <div className="space-y-4">
          <Input
            label="Template Name"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowSaveTemplate(false)}>Cancel</Button>
            <Button onClick={handleSaveTemplate} disabled={!templateName.trim()}>
              Save Template
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};