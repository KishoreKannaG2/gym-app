import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  Workout,
  Exercise,
  WorkoutExercise,
  ExerciseSet,
  GymDay,
  UserSettings,
  ExerciseProgress,
  WorkoutTemplate
} from '../types';
import { DEFAULT_EXERCISES } from '../types';
import { generateId, getTodayISO, calculate1RM, formatDate, addDays } from '../utils/helpers';

interface GymStore {
  // Workouts
  workouts: Workout[];
  currentWorkout: Workout | null;

  // Exercises
  exercises: Exercise[];

  // Calendar
  gymDays: GymDay[];

  // Settings
  settings: UserSettings;

  // Actions - Workouts
  addWorkout: (workout: Omit<Workout, 'id'>) => Workout;
  updateWorkout: (id: string, updates: Partial<Workout>) => void;
  deleteWorkout: (id: string) => void;
  getWorkout: (id: string) => Workout | undefined;
  getWorkoutsByDate: (date: string) => Workout[];
  getWorkoutsByDateRange: (start: string, end: string) => Workout[];
  startWorkout: (name: string) => Workout;
  completeWorkout: (id: string) => void;
  addExerciseToWorkout: (workoutId: string, exerciseId: string) => void;
  removeExerciseFromWorkout: (workoutId: string, exerciseId: string) => void;
  updateWorkoutExercise: (workoutId: string, exerciseId: string, updates: Partial<WorkoutExercise>) => void;
  addSetToExercise: (workoutId: string, exerciseId: string, set: Omit<ExerciseSet, 'id'>) => void;
  updateSet: (workoutId: string, exerciseId: string, setId: string, updates: Partial<ExerciseSet>) => void;
  deleteSet: (workoutId: string, exerciseId: string, setId: string) => void;
  replicateExerciseSets: (workoutId: string, exerciseId: string) => void;
  reorderExercises: (workoutId: string, exerciseIds: string[]) => void;

  // Actions - Exercises
  addCustomExercise: (exercise: Omit<Exercise, 'id' | 'createdAt' | 'isCustom'>) => Exercise;
  updateExercise: (id: string, updates: Partial<Exercise>) => void;
  deleteCustomExercise: (id: string) => void;
  getExercise: (id: string) => Exercise | undefined;
  getExercisesByCategory: (category: string) => Exercise[];
  searchExercises: (query: string) => Exercise[];

  // Actions - Templates
  templates: WorkoutTemplate[];
  saveWorkoutTemplate: (workoutId: string, name: string) => WorkoutTemplate | undefined;
  deleteWorkoutTemplate: (templateId: string) => void;
  createWorkoutFromTemplate: (templateId: string) => Workout | undefined;

  // Actions - Calendar
  markGymDay: (date: string, workoutId?: string) => void;
  planGymDay: (date: string) => void;
  unmarkGymDay: (date: string) => void;
  getGymDaysInMonth: (year: number, month: number) => GymDay[];
  getGymDaysInYear: (year: number) => GymDay[];
  getStreak: () => number;
  getTotalGymDays: (year?: number) => number;

  // Actions - Progress
  getExerciseProgress: (exerciseId: string) => ExerciseProgress;
  getAllProgress: () => ExerciseProgress[];
  getPersonalRecords: (exerciseId: string) => { maxWeight: number; maxReps: number; maxVolume: number; estimated1RM: number };

  // Actions - Settings
  updateSettings: (settings: Partial<UserSettings>) => void;
  resetSettings: () => void;

  // Utility
  exportData: () => string;
  importData: (json: string) => void;
  clearAllData: () => void;
}

const defaultSettings: UserSettings = {
  unitSystem: 'metric',
  theme: 'system',
  defaultRestTime: 90,
  weeklyGoal: 4,
  bodyWeightUnit: 'kg',
};

export const useGymStore = create<GymStore>()(
  persist(
    (set, get) => ({
      // Initial state
      workouts: [],
      currentWorkout: null,
      exercises: DEFAULT_EXERCISES,
      gymDays: [],
      settings: defaultSettings,
      templates: [],

      // Workout actions
      addWorkout: (workoutData) => {
        const workout: Workout = {
          ...workoutData,
          id: generateId(),
          date: workoutData.date || getTodayISO(),
          completed: false,
        };
        set((state) => ({ workouts: [workout, ...state.workouts] }));
        return workout;
      },

      replicateExerciseSets: (workoutId, exerciseId) => {
        set((state) => ({
          workouts: state.workouts.map((workout) =>
            workout.id !== workoutId
              ? workout
              : {
                  ...workout,
                  exercises: workout.exercises.map((exercise) =>
                    exercise.id !== exerciseId
                      ? exercise
                      : {
                          ...exercise,
                          sets: [
                            ...exercise.sets,
                            ...exercise.sets.map((set, index) => ({
                              ...set,
                              id: generateId(),
                              setNumber: exercise.sets.length + index + 1,
                              completed: false,
                            })),
                          ],
                        }
                  ),
                }
          ),
        }));
      },

      updateWorkout: (id, updates) => {
        set((state) => ({
          workouts: state.workouts.map((w) => (w.id === id ? { ...w, ...updates } : w)),
        }));
      },

      saveWorkoutTemplate: (workoutId, name) => {
        const workout = get().workouts.find((item) => item.id === workoutId);
        if (!workout) return undefined;

        const template: WorkoutTemplate = {
          id: generateId(),
          name: name.trim() || workout.name,
          createdAt: new Date().toISOString(),
          exercises: workout.exercises.map((exercise) => ({
            ...exercise,
            id: generateId(),
            sets: exercise.sets.map((set) => ({
              ...set,
              id: generateId(),
              completed: false,
            })),
          })),
        };
        set((state) => ({ templates: [...state.templates, template] }));
        return template;
      },

      deleteWorkoutTemplate: (templateId) => {
        set((state) => ({
          templates: state.templates.filter((template) => template.id !== templateId),
        }));
      },

      createWorkoutFromTemplate: (templateId) => {
        const template = get().templates.find((item) => item.id === templateId);
        if (!template) return undefined;

        const workout: Workout = {
          id: generateId(),
          date: getTodayISO(),
          name: template.name,
          startTime: new Date().toISOString(),
          completed: false,
          exercises: template.exercises.map((exercise) => ({
            ...exercise,
            id: generateId(),
            sets: exercise.sets.map((set) => ({
              ...set,
              id: generateId(),
              completed: false,
            })),
          })),
        };
        set((state) => ({
          workouts: [workout, ...state.workouts],
          currentWorkout: workout,
        }));
        return workout;
      },

      deleteWorkout: (id) => {
        set((state) => {
          const target = state.workouts.find((w) => w.id === id);
          const remainingWorkouts = state.workouts.filter((w) => w.id !== id);
          const hasOtherCompletedOnDate = target
            ? remainingWorkouts.some((w) => w.date === target.date && w.completed)
            : false;

          return {
            workouts: remainingWorkouts,
            gymDays: target
              ? state.gymDays.map((d) =>
                  d.date === target.date && !hasOtherCompletedOnDate
                    ? { ...d, workoutId: undefined, hasWorkout: false }
                    : d.workoutId === id
                      ? { ...d, workoutId: remainingWorkouts.find((w) => w.date === target.date && w.completed)?.id }
                      : d
                )
              : state.gymDays,
          };
        });
      },

      getWorkout: (id) => get().workouts.find((w) => w.id === id),

      getWorkoutsByDate: (date) => get().workouts.filter((w) => w.date === date),

      getWorkoutsByDateRange: (start, end) =>
        get().workouts.filter((w) => w.date >= start && w.date <= end),

      startWorkout: (name) => {
        const workout: Workout = {
          id: generateId(),
          date: getTodayISO(),
          name,
          exercises: [],
          startTime: new Date().toISOString(),
          completed: false,
        };
        set((state) => ({
          workouts: [workout, ...state.workouts],
          currentWorkout: workout,
        }));
        return workout;
      },

      completeWorkout: (id) => {
        const workout = get().workouts.find((w) => w.id === id);
        if (workout) {
          const endTime = new Date().toISOString();
          const startTime = workout.startTime ? new Date(workout.startTime) : new Date();
          const duration = Math.max(1, Math.round((new Date(endTime).getTime() - startTime.getTime()) / 60000));

          set((state) => ({
            workouts: state.workouts.map((w) =>
              w.id === id
                ? {
                    ...w,
                    completed: true,
                    endTime,
                    duration,
                    // Auto-complete sets that have weight or reps logged so volume/progress updates immediately
                    exercises: w.exercises.map((exercise) => ({
                      ...exercise,
                      sets: exercise.sets.map((s) =>
                        s.completed || s.weight > 0 || s.reps > 0 ? { ...s, completed: true } : s
                      ),
                    })),
                  }
                : w
            ),
            currentWorkout: state.currentWorkout?.id === id ? null : state.currentWorkout,
            gymDays: state.gymDays.some((d) => d.date === workout.date)
              ? state.gymDays.map((d) =>
                  d.date === workout.date
                    ? { ...d, hasWorkout: true, planned: false, workoutId: id }
                    : d
                )
              : [
                  ...state.gymDays,
                  { date: workout.date, hasWorkout: true, planned: false, workoutId: id },
                ],
          }));
        }
      },

      addExerciseToWorkout: (workoutId, exerciseId) => {
        const exercise = get().getExercise(exerciseId);
        if (!exercise) return;

        const state = get();
        const workout = state.workouts.find((w) => w.id === workoutId);
        if (!workout) return;

        // Prefill sets from the most recent completed session for this exercise (zero re-typing!)
        const previousWorkout = state.workouts
          .filter((w) => w.completed && w.id !== workoutId && w.exercises.some((e) => e.exerciseId === exerciseId))
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        const previousExercise = previousWorkout?.exercises.find((e) => e.exerciseId === exerciseId);

        const initialSets: ExerciseSet[] =
          previousExercise && previousExercise.sets.length > 0
            ? previousExercise.sets.map((s, idx) => ({
                id: generateId(),
                setNumber: idx + 1,
                weight: s.weight,
                reps: s.reps,
                completed: false,
              }))
            : [
                { id: generateId(), setNumber: 1, weight: 0, reps: 0, completed: false },
                { id: generateId(), setNumber: 2, weight: 0, reps: 0, completed: false },
                { id: generateId(), setNumber: 3, weight: 0, reps: 0, completed: false },
              ];

        const newExercise: WorkoutExercise = {
          id: generateId(),
          exerciseId,
          name: exercise.name,
          category: exercise.category,
          muscleGroups: exercise.muscleGroups,
          sets: initialSets,
          order: workout.exercises.length,
        };

        set((prev) => ({
          workouts: prev.workouts.map((w) =>
            w.id === workoutId
              ? { ...w, exercises: [...w.exercises, newExercise] }
              : w
          ),
        }));
      },

      removeExerciseFromWorkout: (workoutId, exerciseId) => {
        set((state) => ({
          workouts: state.workouts.map((w) =>
            w.id === workoutId
              ? {
                  ...w,
                  exercises: w.exercises
                    .filter((e) => e.id !== exerciseId)
                    .map((e, idx) => ({ ...e, order: idx }))
                }
              : w
          ),
        }));
      },

      updateWorkoutExercise: (workoutId, exerciseId, updates) => {
        set((state) => ({
          workouts: state.workouts.map((w) =>
            w.id === workoutId
              ? {
                  ...w,
                  exercises: w.exercises.map((e) =>
                    e.id === exerciseId ? { ...e, ...updates } : e
                  )
                }
              : w
          ),
        }));
      },

      addSetToExercise: (workoutId, exerciseId, setData) => {
        const newSet: ExerciseSet = {
          ...setData,
          id: generateId(),
        };

        set((state) => ({
          workouts: state.workouts.map((w) =>
            w.id === workoutId
              ? {
                  ...w,
                  exercises: w.exercises.map((e) =>
                    e.id === exerciseId
                      ? { ...e, sets: [...e.sets, newSet] }
                      : e
                  )
                }
              : w
          ),
        }));
      },

      updateSet: (workoutId, exerciseId, setId, updates) => {
        set((state) => ({
          workouts: state.workouts.map((w) =>
            w.id === workoutId
              ? {
                  ...w,
                  exercises: w.exercises.map((e) =>
                    e.id === exerciseId
                      ? { ...e, sets: e.sets.map((s) => s.id === setId ? { ...s, ...updates } : s) }
                      : e
                  )
                }
              : w
          ),
        }));
      },

      deleteSet: (workoutId, exerciseId, setId) => {
        set((state) => ({
          workouts: state.workouts.map((w) =>
            w.id === workoutId
              ? {
                  ...w,
                  exercises: w.exercises.map((e) =>
                    e.id === exerciseId
                      ? { ...e, sets: e.sets.filter((s) => s.id !== setId) }
                      : e
                  )
                }
              : w
          ),
        }));
      },

      reorderExercises: (workoutId, exerciseIds) => {
        set((state) => ({
          workouts: state.workouts.map((w) => {
            if (w.id !== workoutId) return w;
            const exerciseMap = new Map(w.exercises.map((e) => [e.id, e]));
            const reordered = exerciseIds.map((id, idx) => ({
              ...exerciseMap.get(id)!,
              order: idx
            }));
            return { ...w, exercises: reordered };
          }),
        }));
      },

      // Exercise actions
      addCustomExercise: (exerciseData) => {
        const exercise: Exercise = {
          ...exerciseData,
          id: generateId(),
          isCustom: true,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ exercises: [...state.exercises, exercise] }));
        return exercise;
      },

      updateExercise: (id, updates) => {
        set((state) => ({
          exercises: state.exercises.map((e) => (e.id === id ? { ...e, ...updates } : e)),
        }));
      },

      deleteCustomExercise: (id) => {
        const exercise = get().exercises.find((e) => e.id === id);
        if (exercise && exercise.isCustom) {
          set((state) => ({ exercises: state.exercises.filter((e) => e.id !== id) }));
        }
      },

      getExercise: (id) => get().exercises.find((e) => e.id === id),

      getExercisesByCategory: (category) =>
        get().exercises.filter((e) => e.category === category),

      searchExercises: (query) => {
        const lowerQuery = query.toLowerCase();
        return get().exercises.filter(
          (e) => e.name.toLowerCase().includes(lowerQuery) ||
                 e.category.toLowerCase().includes(lowerQuery)
        );
      },

      // Calendar actions
      markGymDay: (date, workoutId) => {
        set((state) => {
          const exists = state.gymDays.find((d) => d.date === date);
          if (exists) {
            return {
              gymDays: state.gymDays.map((d) =>
                d.date === date ? { ...d, hasWorkout: true, planned: false, workoutId } : d
              ),
            };
          }
          return {
            gymDays: [...state.gymDays, { date, hasWorkout: true, planned: false, workoutId }],
          };
        });
      },

      planGymDay: (date) => {
        set((state) => {
          const exists = state.gymDays.find((d) => d.date === date);
          if (exists) {
            return {
              gymDays: state.gymDays.map((d) =>
                d.date === date ? { ...d, planned: true, hasWorkout: false, workoutId: undefined } : d
              ),
            };
          }
          return {
            gymDays: [...state.gymDays, { date, hasWorkout: false, planned: true }],
          };
        });
      },

      unmarkGymDay: (date) => {
        set((state) => ({
          gymDays: state.gymDays.map((d) =>
            d.date === date ? { ...d, hasWorkout: false, planned: false } : d
          ),
        }));
      },

      getGymDaysInMonth: (year, month) => {
        const start = `${year}-${String(month).padStart(2, '0')}-01`;
        const end = `${year}-${String(month).padStart(2, '0')}-31`;
        return get().gymDays.filter((d) => d.date >= start && d.date <= end);
      },

      getGymDaysInYear: (year) => {
        const start = `${year}-01-01`;
        const end = `${year}-12-31`;
        return get().gymDays.filter((d) => d.date >= start && d.date <= end);
      },

      getStreak: () => {
        const activeDates = new Set<string>();
        get().gymDays.forEach((d) => {
          if (d.hasWorkout) activeDates.add(d.date);
        });
        get().workouts.forEach((w) => {
          if (w.completed) activeDates.add(w.date);
        });
        if (activeDates.size === 0) return 0;

        let streak = 0;
        const todayDate = new Date();
        let cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
        if (!activeDates.has(formatDate(cursor))) {
          cursor = addDays(cursor, -1);
          if (!activeDates.has(formatDate(cursor))) return 0;
        }

        while (activeDates.has(formatDate(cursor))) {
          streak++;
          cursor = addDays(cursor, -1);
        }

        return streak;
      },

      getTotalGymDays: (year) => {
        const activeDates = new Set<string>();
        get().gymDays.forEach((d) => {
          if (d.hasWorkout) activeDates.add(d.date);
        });
        get().workouts.forEach((w) => {
          if (w.completed) activeDates.add(w.date);
        });
        if (year) {
          const prefix = `${year}-`;
          return Array.from(activeDates).filter((date) => date.startsWith(prefix)).length;
        }
        return activeDates.size;
      },

      // Progress actions
      getExerciseProgress: (exerciseId) => {
        const workouts = get().workouts.filter((w) => w.completed);
        const dataPoints: ExerciseProgress['dataPoints'] = [];

        const exerciseWorkouts = workouts
          .filter((w) => w.exercises.some((e) => e.exerciseId === exerciseId))
          .sort((a, b) => a.date.localeCompare(b.date));

        for (const workout of exerciseWorkouts) {
          const exercise = workout.exercises.find((e) => e.exerciseId === exerciseId);
          if (!exercise) continue;

          // Include completed sets, or logged sets with weight/reps entered
          const loggedSets = exercise.sets.filter((s) => s.completed || s.weight > 0 || s.reps > 0);
          if (loggedSets.length === 0) continue;

          const maxWeight = Math.max(...loggedSets.map((s) => s.weight));
          const maxReps = Math.max(...loggedSets.map((s) => s.reps));
          const totalVolume = loggedSets.reduce((sum, s) => sum + s.weight * s.reps, 0);
          const estimated1RM = calculate1RM(maxWeight, maxReps);

          dataPoints.push({
            date: workout.date,
            maxWeight,
            totalVolume,
            maxReps,
            estimated1RM,
          });
        }

        const exercise = get().getExercise(exerciseId);
        return {
          exerciseId,
          exerciseName: exercise?.name || 'Unknown',
          dataPoints,
        };
      },

      getAllProgress: () => {
        const exercises = get().exercises;
        return exercises.map((e) => get().getExerciseProgress(e.id)).filter((p) => p.dataPoints.length > 0);
      },

      getPersonalRecords: (exerciseId) => {
        const progress = get().getExerciseProgress(exerciseId);
        if (progress.dataPoints.length === 0) {
          return { maxWeight: 0, maxReps: 0, maxVolume: 0, estimated1RM: 0 };
        }

        return {
          maxWeight: Math.max(...progress.dataPoints.map((d) => d.maxWeight)),
          maxReps: Math.max(...progress.dataPoints.map((d) => d.maxReps)),
          maxVolume: Math.max(...progress.dataPoints.map((d) => d.totalVolume)),
          estimated1RM: Math.max(...progress.dataPoints.map((d) => d.estimated1RM)),
        };
      },

      // Settings actions
      updateSettings: (newSettings) => {
        set((state) => ({ settings: { ...state.settings, ...newSettings } }));
      },

      resetSettings: () => {
        set({ settings: defaultSettings });
      },

      // Utility actions
      exportData: () => {
        const state = get();
        return JSON.stringify({
          workouts: state.workouts,
          exercises: state.exercises.filter((e) => e.isCustom),
          gymDays: state.gymDays,
          settings: state.settings,
          templates: state.templates,
        }, null, 2);
      },

      importData: (json) => {
        try {
          const data = JSON.parse(json);
          set((state) => ({
            workouts: data.workouts || state.workouts,
            exercises: [...DEFAULT_EXERCISES, ...(data.exercises || [])],
            gymDays: data.gymDays || state.gymDays,
            settings: { ...state.settings, ...data.settings },
          }));
        } catch (e) {
          console.error('Failed to import data:', e);
        }
      },

      clearAllData: () => {
        set({
          workouts: [],
          currentWorkout: null,
          exercises: DEFAULT_EXERCISES,
          gymDays: [],
          settings: defaultSettings,
        });
      },
    }),
    {
      name: 'gym-tracker-storage',
      storage: createJSONStorage(() => localStorage),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<GymStore>;
        const savedExercises = Array.isArray(persisted.exercises) ? persisted.exercises : [];
        const customExercises = savedExercises.filter((exercise) => exercise.isCustom);

        return {
          ...currentState,
          ...persisted,
          exercises: [...DEFAULT_EXERCISES, ...customExercises],
          templates: Array.isArray(persisted.templates) ? persisted.templates : [],
        };
      },
      partialize: (state) => ({
        workouts: state.workouts,
        exercises: state.exercises.filter((e) => e.isCustom),
        gymDays: state.gymDays,
        settings: state.settings,
        templates: state.templates,
      }),
    }
  )
);