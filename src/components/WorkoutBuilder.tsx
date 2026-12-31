import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Copy,
  BookmarkPlus,
  X,
  Check,
  CheckCircle2
} from 'lucide-react';
import { cn, calculate1RM, calculateVolume } from '../utils/helpers';
import { useGymStore } from '../store';
import { Button, Input } from './ui';
import { Modal } from './ui/Modal';
import type { WorkoutExercise, ExerciseSet } from '../types';

interface WorkoutBuilderProps {
  workoutId: string;
  onExit: () => void;
  onFinish: () => void;
}

const CATEGORIES = ['all', 'chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio'] as const;

export const WorkoutBuilder: React.FC<WorkoutBuilderProps> = ({ workoutId, onExit, onFinish }) => {
  const {
    workouts,
    exercises,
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

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    const name = (workout?.name || '').toLowerCase();
    if (name.includes('push') || name.includes('chest')) return 'chest';
    if (name.includes('pull') || name.includes('back')) return 'back';
    if (name.includes('leg') || name.includes('lower')) return 'legs';
    if (name.includes('arm')) return 'arms';
    if (name.includes('core')) return 'core';
    return 'all';
  });
  const [showPicker, setShowPicker] = useState<boolean>(() => (workout?.exercises.length ?? 0) === 0);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState(workout?.name || '');
  const [expandedExercises, setExpandedExercises] = useState<Set<string>>(
    () => new Set(workout?.exercises.map((e) => e.id) || [])
  );

  const seenIdsRef = useRef<Set<string>>(new Set(workout?.exercises.map((e) => e.id) || []));

  // Auto-expand any newly added exercise immediately so user can type right away
  useEffect(() => {
    if (!workout) return;
    const newlyAdded = workout.exercises.filter((e) => !seenIdsRef.current.has(e.id));
    if (newlyAdded.length > 0) {
      newlyAdded.forEach((e) => seenIdsRef.current.add(e.id));
      setExpandedExercises((prev) => {
        const next = new Set(prev);
        newlyAdded.forEach((e) => next.add(e.id));
        return next;
      });
    }
  }, [workout]);

  const filteredExercises = useMemo(() => {
    if (!workout) return [];
    const addedIds = new Set(workout.exercises.map((e) => e.exerciseId));
    const q = searchQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (addedIds.has(ex.id)) return false;
      const matchesCat = selectedCategory === 'all' || ex.category === selectedCategory;
      const matchesQuery = !q || ex.name.toLowerCase().includes(q) || ex.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [exercises, selectedCategory, searchQuery, workout]);

  if (!workout) return null;

  const unitLabel = settings.unitSystem === 'metric' ? 'kg' : 'lbs';

  const toggleExercise = (exerciseId: string) => {
    setExpandedExercises((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseId)) next.delete(exerciseId);
      else next.add(exerciseId);
      return next;
    });
  };

  const handleQuickAddExercise = (exerciseId: string) => {
    addExerciseToWorkout(workoutId, exerciseId);
    setSearchQuery('');
  };

  const handleAddSet = (exercise: WorkoutExercise) => {
    const previousSet = exercise.sets[exercise.sets.length - 1];
    addSetToExercise(workoutId, exercise.id, {
      setNumber: exercise.sets.length + 1,
      weight: previousSet?.weight ?? 0,
      reps: previousSet?.reps ?? 0,
      completed: false,
    });
  };

  const handleSetChange = (
    exercise: WorkoutExercise,
    set: ExerciseSet,
    field: 'weight' | 'reps',
    value: number
  ) => {
    updateSet(workoutId, exercise.id, set.id, { [field]: value });
  };

  const handleSetComplete = (exercise: WorkoutExercise, set: ExerciseSet) => {
    updateSet(workoutId, exercise.id, set.id, { completed: !set.completed });
  };

  const handleSaveTemplate = () => {
    const name = templateName.trim();
    if (!name) return;
    saveWorkoutTemplate(workoutId, name);
    setShowSaveTemplate(false);
  };

  const getExerciseStats = (exercise: WorkoutExercise) => {
    const activeSets = exercise.sets.filter((s) => s.completed || s.weight > 0 || s.reps > 0);
    if (activeSets.length === 0) return { volume: 0, maxWeight: 0, maxReps: 0, est1RM: 0, doneCount: 0 };
    const volume = activeSets.reduce((sum, s) => sum + (s.weight || 0) * (s.reps || 0), 0);
    const maxWeight = Math.max(...activeSets.map((s) => s.weight || 0));
    const maxReps = Math.max(...activeSets.map((s) => s.reps || 0));
    const est1RM = maxWeight > 0 && maxReps > 0 ? calculate1RM(maxWeight, maxReps) : 0;
    const doneCount = exercise.sets.filter((s) => s.completed).length;
    return { volume, maxWeight, maxReps, est1RM, doneCount };
  };

  const totalVolume = workout.exercises.reduce((sum, ex) => sum + getExerciseStats(ex).volume, 0);
  const totalLoggedSets = workout.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed || s.weight > 0 || s.reps > 0).length,
    0
  );

  return (
    <div className="flex flex-col max-h-[78vh] -m-5">
      {/* Clean Single-Line Session Header */}
      <div className="px-5 py-3.5 border-b border-[var(--sl-border)] bg-[var(--sl-surface-2)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold text-[var(--sl-text)] whitespace-nowrap truncate">
                {workout.name}
              </h2>
              <span className="px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] bg-[#55aef2]/12 text-[#85c9fa] border border-[#55aef2]/35 rounded-[2px] whitespace-nowrap">
                {workout.completed ? 'Cleared' : 'Active'}
              </span>
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-[var(--sl-muted)] tabular-nums">
              {workout.exercises.length} ex · {totalLoggedSets} logged sets · {Math.round(totalVolume).toLocaleString()} {unitLabel}·reps
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setTemplateName(workout.name);
              setShowSaveTemplate(true);
            }}
            icon={<BookmarkPlus className="w-3.5 h-3.5" />}
            className="whitespace-nowrap"
          >
            Save Template
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onExit}
            icon={<X className="w-3.5 h-3.5" />}
            className="whitespace-nowrap"
          >
            Close
          </Button>
        </div>
      </div>

      {/* Inline Quick-Add Exercise Bar (No Nested Modal!) */}
      <div className="px-5 py-3 border-b border-[var(--sl-border)] bg-[var(--sl-surface)] space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--sl-muted)] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setShowPicker(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowPicker(true);
              }}
              placeholder="Search & click any exercise to add instantly..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-[2px] border border-[var(--sl-border)] bg-[var(--sl-surface-2)] text-[var(--sl-text)] placeholder-[var(--sl-muted)] focus:outline-none focus:border-[#55aef2]"
            />
          </div>
          <Button
            variant={showPicker ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => setShowPicker((prev) => !prev)}
            className="whitespace-nowrap"
            icon={showPicker ? <ChevronUp className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          >
            {showPicker ? 'Hide list' : 'Add Exercise'}
          </Button>
        </div>

        {showPicker && (
          <div className="space-y-2.5 pt-0.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    'px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] rounded-[2px] border whitespace-nowrap transition-colors',
                    selectedCategory === cat
                      ? 'bg-[#143659] border-[#55aef2] text-[#f0f7ff]'
                      : 'bg-[var(--sl-surface-2)] border-[var(--sl-border)] text-[var(--sl-muted)] hover:text-[var(--sl-text)] hover:border-[var(--sl-border-strong)]'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredExercises.length === 0 ? (
              <p className="text-xs text-[var(--sl-muted)] py-2">
                No matching exercises left to add.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                {filteredExercises.slice(0, 28).map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleQuickAddExercise(ex.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[var(--sl-surface-2)] border border-[var(--sl-border)] hover:border-[#55aef2] hover:bg-[#143659]/60 text-[var(--sl-text)] rounded-[2px] transition-colors"
                  >
                    <Plus className="w-3 h-3 text-[#55aef2] shrink-0" />
                    <span>{ex.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Exercise Cards — Auto-expanded with pre-filled starter sets */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[var(--sl-bg)]/40">
        {workout.exercises.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-[var(--sl-border)] rounded-[2px]">
            <Dumbbell className="w-8 h-8 mx-auto mb-2.5 text-[var(--sl-muted)] opacity-60" />
            <p className="text-sm font-medium text-[var(--sl-text)]">Click an exercise chip above to start</p>
            <p className="text-xs text-[var(--sl-muted)] mt-1">
              Each exercise opens automatically with 3 starter sets pre-filled from your last session.
            </p>
          </div>
        ) : (
          workout.exercises.map((exercise) => {
            const isExpanded = expandedExercises.has(exercise.id);
            const stats = getExerciseStats(exercise);

            return (
              <div
                key={exercise.id}
                className="border border-[var(--sl-border)] bg-[var(--sl-surface)] rounded-[2px] overflow-hidden"
              >
                {/* Compact Exercise Header */}
                <div className="px-4 py-2.5 bg-[var(--sl-surface-2)] border-b border-[var(--sl-border)] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleExercise(exercise.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[var(--sl-muted)] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--sl-muted)] shrink-0" />
                    )}
                    <span className="text-sm font-semibold text-[var(--sl-text)] truncate">{exercise.name}</span>
                    <span className="px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] border border-[var(--sl-border)] text-[var(--sl-muted)] rounded-[1px] shrink-0">
                      {exercise.category}
                    </span>
                  </button>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex items-center gap-3 font-mono text-[11px] text-[var(--sl-muted)] tabular-nums">
                      <span>{exercise.sets.length} sets</span>
                      <span>{Math.round(stats.volume).toLocaleString()} vol</span>
                      {stats.est1RM > 0 && <span className="text-[#85c9fa]">~{stats.est1RM}{unitLabel} 1RM</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeExerciseFromWorkout(workoutId, exercise.id)}
                      className="p-1 text-[var(--sl-muted)] hover:text-[#e0525c] transition-colors"
                      aria-label={`Remove ${exercise.name}`}
                      title="Remove exercise"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Sets Table */}
                {isExpanded && (
                  <div className="p-3.5 space-y-2">
                    <div className="grid grid-cols-[36px_1fr_1fr_72px_40px_32px] gap-2 px-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sl-muted)]">
                      <div>Set</div>
                      <div>{unitLabel}</div>
                      <div>Reps</div>
                      <div className="text-right">Vol</div>
                      <div className="text-center">OK</div>
                      <div />
                    </div>

                    {exercise.sets.map((set) => (
                      <div
                        key={set.id}
                        className="grid grid-cols-[36px_1fr_1fr_72px_40px_32px] gap-2 items-center"
                      >
                        <div className="pl-1 font-mono text-xs text-[var(--sl-muted)] tabular-nums">
                          {set.setNumber}
                        </div>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="500"
                          value={set.weight || ''}
                          onChange={(e) => handleSetChange(exercise, set, 'weight', parseFloat(e.target.value) || 0)}
                          placeholder="0"
                          className={cn(
                            'w-full px-2.5 py-1.5 text-sm rounded-[2px] border bg-[var(--sl-surface-2)] text-[var(--sl-text)] tabular-nums',
                            'focus:outline-none focus:ring-1 focus:ring-[#55aef2] focus:border-[#55aef2]',
                            set.completed ? 'bg-[#55aef2]/10 border-[#55aef2]/60' : 'border-[var(--sl-border)]'
                          )}
                        />
                        <input
                          type="number"
                          min="0"
                          max="200"
                          value={set.reps || ''}
                          onChange={(e) => handleSetChange(exercise, set, 'reps', parseInt(e.target.value, 10) || 0)}
                          placeholder="0"
                          className={cn(
                            'w-full px-2.5 py-1.5 text-sm rounded-[2px] border bg-[var(--sl-surface-2)] text-[var(--sl-text)] tabular-nums',
                            'focus:outline-none focus:ring-1 focus:ring-[#55aef2] focus:border-[#55aef2]',
                            set.completed ? 'bg-[#55aef2]/10 border-[#55aef2]/60' : 'border-[var(--sl-border)]'
                          )}
                        />
                        <div className="text-right font-mono text-xs text-[var(--sl-muted)] tabular-nums">
                          {set.weight > 0 && set.reps > 0 ? Math.round(calculateVolume(set.weight, set.reps)) : '—'}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSetComplete(exercise, set)}
                          aria-label={set.completed ? 'Mark incomplete' : 'Mark complete'}
                          className={cn(
                            'h-8 w-full flex items-center justify-center rounded-[2px] border transition-colors',
                            set.completed
                              ? 'bg-[#143659] border-[#55aef2] text-[#85c9fa]'
                              : 'bg-[var(--sl-surface-2)] border-[var(--sl-border)] text-[var(--sl-muted)] hover:border-[#55aef2] hover:text-[var(--sl-text)]'
                          )}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSet(workoutId, exercise.id, set.id)}
                          aria-label="Delete set"
                          className="h-8 flex items-center justify-center text-[var(--sl-muted)] hover:text-[#e0525c] transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    <div className="flex items-center gap-2 pt-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddSet(exercise)}
                        icon={<Plus className="w-3.5 h-3.5" />}
                      >
                        Add Set
                      </Button>
                      {exercise.sets.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => replicateExerciseSets(workoutId, exercise.id)}
                          icon={<Copy className="w-3.5 h-3.5" />}
                        >
                          Duplicate Sets
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Clean Sticky Footer */}
      <div className="px-5 py-3.5 border-t border-[var(--sl-border)] bg-[var(--sl-surface-2)] flex items-center justify-between gap-4">
        <p className="font-mono text-[11px] text-[var(--sl-muted)] tabular-nums">
          Sets with weight or reps auto-save on finish.
        </p>
        <Button
          variant="primary"
          size="md"
          onClick={onFinish}
          icon={<CheckCircle2 className="w-4 h-4" />}
          className="whitespace-nowrap"
        >
          Finish &amp; Complete
        </Button>
      </div>

      <Modal
        isOpen={showSaveTemplate}
        onClose={() => setShowSaveTemplate(false)}
        title="Save Workout Template"
        description="Save these exercises and sets for one-click reuse"
      >
        <div className="space-y-4">
          <Input
            label="Template Name"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end gap-2.5">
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
