/** Exercise categories for grouping */
export type ExerciseCategory =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'legs'
  | 'core'
  | 'cardio'
  | 'other';

/** Muscle groups targeted by exercises */
export type MuscleGroup =
  | 'chest_upper'
  | 'chest_middle'
  | 'chest_lower'
  | 'back_lats'
  | 'back_rhomboids'
  | 'back_traps'
  | 'back_lower'
  | 'shoulders_front'
  | 'shoulders_side'
  | 'shoulders_rear'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quadriceps'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs_upper'
  | 'abs_lower'
  | 'abs_obliques'
  | 'full_body';

/** Individual set within an exercise */
export interface ExerciseSet {
  id: string;
  setNumber: number;
  weight: number; // in kg or lbs
  reps: number;
  rpe?: number; // Rate of Perceived Exertion (1-10)
  completed: boolean;
  notes?: string;
}

/** Exercise performed in a workout */
export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  name: string;
  category: ExerciseCategory;
  muscleGroups: MuscleGroup[];
  sets: ExerciseSet[];
  order: number;
  notes?: string;
  restTime?: number; // seconds between sets
}

/** Complete workout session */
export interface Workout {
  id: string;
  date: string; // ISO date string (YYYY-MM-DD)
  name: string;
  exercises: WorkoutExercise[];
  startTime?: string; // ISO time string
  endTime?: string;
  duration?: number; // minutes
  notes?: string;
  completed: boolean;
}

/** Reusable workout template */
export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: WorkoutExercise[];
  createdAt: string;
}

/** Exercise definition/template */
export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  muscleGroups: MuscleGroup[];
  description?: string;
  instructions?: string[];
  videoUrl?: string;
  imageUrl?: string;
  isCustom: boolean;
  createdAt: string;
}

/** Progress tracking for an exercise over time */
export interface ExerciseProgress {
  exerciseId: string;
  exerciseName: string;
  dataPoints: ProgressDataPoint[];
}

export interface ProgressDataPoint {
  date: string; // ISO date string
  maxWeight: number;
  totalVolume: number; // weight * reps * sets
  maxReps: number;
  estimated1RM: number; // One-rep max estimation
}

/** Gym day tracking for calendar */
export interface GymDay {
  date: string; // YYYY-MM-DD
  workoutId?: string;
  hasWorkout: boolean;
  planned?: boolean;
}

/** User settings */
export interface UserSettings {
  unitSystem: 'metric' | 'imperial'; // kg/lbs
  theme: 'light' | 'dark' | 'system';
  defaultRestTime: number; // seconds
  weeklyGoal: number; // gym days per week
  bodyWeight?: number; // current body weight
  bodyWeightUnit: 'kg' | 'lbs';
}

/** Default exercises that come pre-loaded */
export const DEFAULT_EXERCISES: Exercise[] = [
  // Chest
  { id: 'bench-press', name: 'Bench Press', category: 'chest', muscleGroups: ['chest_middle', 'triceps', 'shoulders_front'], description: 'Flat barbell bench press', instructions: ['Lie on flat bench', 'Grip bar slightly wider than shoulders', 'Lower to chest', 'Press up explosively'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'incline-bench-press', name: 'Incline Bench Press', category: 'chest', muscleGroups: ['chest_upper', 'triceps', 'shoulders_front'], description: 'Incline barbell bench press (30-45°)', instructions: ['Set bench to 30-45° incline', 'Grip bar slightly wider than shoulders', 'Lower to upper chest', 'Press up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'decline-bench-press', name: 'Decline Bench Press', category: 'chest', muscleGroups: ['chest_lower', 'triceps'], description: 'Decline barbell bench press', instructions: ['Set bench to decline', 'Secure legs', 'Lower to lower chest', 'Press up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'dumbbell-flies', name: 'Dumbbell Flies', category: 'chest', muscleGroups: ['chest_middle', 'chest_upper'], description: 'Flat dumbbell chest flies', instructions: ['Lie on flat bench', 'Arms extended above chest', 'Lower in arc motion', 'Squeeze chest to return'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'incline-dumbbell-flies', name: 'Incline Dumbbell Flies', category: 'chest', muscleGroups: ['chest_upper'], description: 'Incline dumbbell chest flies', instructions: ['Set bench to 30-45° incline', 'Same motion as flat flies', 'Focus on upper chest squeeze'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'cable-flies', name: 'Cable Flies', category: 'chest', muscleGroups: ['chest_middle', 'chest_lower'], description: 'Standing cable chest flies', instructions: ['Set cables at chest height', 'Step forward', 'Bring hands together', 'Control return'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'push-ups', name: 'Push-Ups', category: 'chest', muscleGroups: ['chest_middle', 'triceps', 'shoulders_front'], description: 'Standard bodyweight push-ups', instructions: ['Hands shoulder-width', 'Body straight', 'Lower chest to floor', 'Push up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'dips', name: 'Dips (Chest Focus)', category: 'chest', muscleGroups: ['chest_lower', 'triceps', 'shoulders_front'], description: 'Parallel bar dips leaning forward', instructions: ['Grip parallel bars', 'Lean forward 30°', 'Lower until shoulders below elbows', 'Push up'], isCustom: false, createdAt: new Date().toISOString() },

  // Back
  { id: 'lat-pulldown', name: 'Lat Pulldown', category: 'back', muscleGroups: ['back_lats', 'biceps', 'back_rhomboids'], description: 'Wide-grip lat pulldown', instructions: ['Sit at machine', 'Wide overhand grip', 'Pull to upper chest', 'Control up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'pull-ups', name: 'Pull-Ups', category: 'back', muscleGroups: ['back_lats', 'biceps', 'back_rhomboids', 'back_traps'], description: 'Bodyweight pull-ups', instructions: ['Hang from bar', 'Pull chin over bar', 'Control down', 'Full extension'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'chin-ups', name: 'Chin-Ups', category: 'back', muscleGroups: ['back_lats', 'biceps', 'back_rhomboids'], description: 'Underhand grip chin-ups', instructions: ['Underhand grip', 'Pull chin over bar', 'Focus on biceps'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'barbell-rows', name: 'Barbell Rows', category: 'back', muscleGroups: ['back_lats', 'back_rhomboids', 'back_traps', 'back_lower', 'biceps'], description: 'Bent-over barbell rows', instructions: ['Hinge at hips 45°', 'Pull to lower ribs', 'Squeeze shoulder blades', 'Control down'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 't-bar-rows', name: 'T-Bar Rows', category: 'back', muscleGroups: ['back_lats', 'back_rhomboids', 'back_traps'], description: 'T-bar row machine or landmine', instructions: ['Straddle bar', 'Chest against pad', 'Pull to chest', 'Squeeze at top'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'seated-cable-rows', name: 'Seated Cable Rows', category: 'back', muscleGroups: ['back_lats', 'back_rhomboids', 'back_traps', 'biceps'], description: 'Seated cable row machine', instructions: ['Sit with knees bent', 'Pull to abdomen', 'Squeeze shoulder blades', 'Full stretch forward'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'single-arm-dumbbell-row', name: 'Single-Arm Dumbbell Row', category: 'back', muscleGroups: ['back_lats', 'back_rhomboids', 'biceps'], description: 'One-arm dumbbell row on bench', instructions: ['Knee and hand on bench', 'Row to hip', 'Full range of motion'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'face-pulls', name: 'Face Pulls', category: 'back', muscleGroups: ['back_rhomboids', 'back_traps', 'shoulders_rear'], description: 'Cable face pulls for rear delts', instructions: ['Rope at face height', 'Pull to face', 'Rotate externally', 'Squeeze rear delts'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'deadlift', name: 'Deadlift', category: 'back', muscleGroups: ['back_lower', 'back_lats', 'back_traps', 'glutes', 'hamstrings', 'forearms'], description: 'Conventional barbell deadlift', instructions: ['Feet hip-width', 'Grip outside legs', 'Push floor away', 'Stand tall'], isCustom: false, createdAt: new Date().toISOString() },

  // Shoulders
  { id: 'overhead-press', name: 'Overhead Press', category: 'shoulders', muscleGroups: ['shoulders_front', 'shoulders_side', 'triceps', 'back_traps'], description: 'Standing barbell overhead press', instructions: ['Bar at shoulders', 'Press straight up', 'Head through window', 'Lock out'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'seated-dumbbell-press', name: 'Seated Dumbbell Press', category: 'shoulders', muscleGroups: ['shoulders_front', 'shoulders_side', 'triceps'], description: 'Seated dumbbell shoulder press', instructions: ['Back against pad', 'Press overhead', 'Control down to ears'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'arnold-press', name: 'Arnold Press', category: 'shoulders', muscleGroups: ['shoulders_front', 'shoulders_side', 'shoulders_rear'], description: 'Rotating dumbbell press', instructions: ['Palms facing you', 'Rotate as you press', 'Palms forward at top'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'lateral-raises', name: 'Lateral Raises', category: 'shoulders', muscleGroups: ['shoulders_side'], description: 'Dumbbell lateral raises', instructions: ['Slight bend in elbows', 'Raise to shoulder height', 'Pinky slightly up', 'Control down'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'front-raises', name: 'Front Raises', category: 'shoulders', muscleGroups: ['shoulders_front'], description: 'Dumbbell front raises', instructions: ['Arms straight', 'Raise to eye level', 'Alternate or together'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'rear-delt-flies', name: 'Rear Delt Flies', category: 'shoulders', muscleGroups: ['shoulders_rear', 'back_rhomboids'], description: 'Bent-over rear delt flies', instructions: ['Hinge at hips', 'Arms hang down', 'Fly out to sides', 'Squeeze rear delts'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'shrugs', name: 'Shrugs', category: 'shoulders', muscleGroups: ['back_traps'], description: 'Barbell or dumbbell shrugs', instructions: ['Heavy weight', 'Shrug straight up', 'Hold at top', 'No rolling'], isCustom: false, createdAt: new Date().toISOString() },

  // Arms - Biceps
  { id: 'barbell-curl', name: 'Barbell Curl', category: 'arms', muscleGroups: ['biceps', 'forearms'], description: 'Standing barbell bicep curl', instructions: ['Shoulder-width grip', 'Elbows pinned', 'Curl to shoulders', 'Control down'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'dumbbell-curl', name: 'Dumbbell Curl', category: 'arms', muscleGroups: ['biceps', 'forearms'], description: 'Standing dumbbell curl', instructions: ['Supinate at top', 'One arm at a time or both'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'hammer-curl', name: 'Hammer Curl', category: 'arms', muscleGroups: ['biceps', 'forearms'], description: 'Neutral grip dumbbell curl', instructions: ['Palms facing each other', 'Curl without rotation'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'preacher-curl', name: 'Preacher Curl', category: 'arms', muscleGroups: ['biceps'], description: 'Preacher bench curl', instructions: ['Arms on pad', 'Full stretch at bottom', 'Squeeze at top'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'spider-curl', name: 'Spider Curl', category: 'arms', muscleGroups: ['biceps'], description: 'Incline bench spider curl', instructions: ['Chest on incline bench', 'Arms hanging', 'Curl with supination'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'concentration-curl', name: 'Concentration Curl', category: 'arms', muscleGroups: ['biceps'], description: 'Seated concentration curl', instructions: ['Elbow on inner thigh', 'Full isolation', 'Slow controlled'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'cable-curl', name: 'Cable Curl', category: 'arms', muscleGroups: ['biceps'], description: 'Cable machine bicep curl', instructions: ['Constant tension', 'Various attachments'], isCustom: false, createdAt: new Date().toISOString() },

  // Arms - Triceps
  { id: 'tricep-pushdown', name: 'Tricep Pushdown', category: 'arms', muscleGroups: ['triceps'], description: 'Cable tricep pushdown', instructions: ['Elbows pinned', 'Push down fully', 'Control up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'overhead-tricep-extension', name: 'Overhead Tricep Extension', category: 'arms', muscleGroups: ['triceps'], description: 'Dumbbell or cable overhead extension', instructions: ['Elbows in', 'Lower behind head', 'Extend up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'skull-crushers', name: 'Skull Crushers', category: 'arms', muscleGroups: ['triceps'], description: 'Lying tricep extension', instructions: ['Bar or dumbbells', 'Lower to forehead', 'Extend up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'diamond-pushups', name: 'Diamond Push-Ups', category: 'arms', muscleGroups: ['triceps', 'chest_middle'], description: 'Close-grip push-ups', instructions: ['Hands form diamond', 'Elbows back', 'Lower and push'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'bench-dips', name: 'Bench Dips', category: 'arms', muscleGroups: ['triceps', 'shoulders_front', 'chest_lower'], description: 'Bodyweight bench dips', instructions: ['Hands on bench', 'Feet elevated', 'Lower and push'], isCustom: false, createdAt: new Date().toISOString() },

  // Legs
  { id: 'squat', name: 'Barbell Back Squat', category: 'legs', muscleGroups: ['quadriceps', 'glutes', 'hamstrings', 'calves', 'back_lower'], description: 'Barbell back squat', instructions: ['Bar on traps', 'Hip-width stance', 'Below parallel', 'Drive up'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'front-squat', name: 'Front Squat', category: 'legs', muscleGroups: ['quadriceps', 'glutes', 'back_traps'], description: 'Barbell front squat', instructions: ['Bar on front delts', 'Elbows up', 'Upright torso'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'leg-press', name: 'Leg Press', category: 'legs', muscleGroups: ['quadriceps', 'glutes', 'hamstrings'], description: 'Machine leg press', instructions: ['Feet shoulder-width', 'Lower to 90°', 'Press through heels'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'leg-extensions', name: 'Leg Extensions', category: 'legs', muscleGroups: ['quadriceps'], description: 'Machine leg extensions', instructions: ['Knees at pivot', 'Extend fully', 'Squeeze quads'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'leg-curls', name: 'Leg Curls (Lying/Seated)', category: 'legs', muscleGroups: ['hamstrings'], description: 'Machine leg curls', instructions: ['Heels on pad', 'Curl to glutes', 'Control down'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'romanian-deadlift', name: 'Romanian Deadlift', category: 'legs', muscleGroups: ['hamstrings', 'glutes', 'back_lower'], description: 'RDL for hamstrings', instructions: ['Slight knee bend', 'Hinge at hips', 'Feel stretch', 'Squeeze glutes'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'bulgarian-split-squat', name: 'Bulgarian Split Squat', category: 'legs', muscleGroups: ['quadriceps', 'glutes'], description: 'Rear-foot elevated split squat', instructions: ['Back foot on bench', 'Front foot forward', 'Lower knee to floor'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'lunges', name: 'Walking Lunges', category: 'legs', muscleGroups: ['quadriceps', 'glutes', 'hamstrings'], description: 'Dumbbell walking lunges', instructions: ['Step forward', 'Both knees 90°', 'Alternate legs'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'calf-raises', name: 'Standing Calf Raises', category: 'legs', muscleGroups: ['calves'], description: 'Standing calf raises', instructions: ['Balls of feet on edge', 'Full stretch', 'Full contraction'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'seated-calf-raises', name: 'Seated Calf Raises', category: 'legs', muscleGroups: ['calves'], description: 'Seated calf raise machine', instructions: ['Knees bent', 'Focus on soleus'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'hip-thrusts', name: 'Hip Thrusts', category: 'legs', muscleGroups: ['glutes', 'hamstrings'], description: 'Barbell hip thrusts', instructions: ['Upper back on bench', 'Drive through heels', 'Squeeze glutes at top'], isCustom: false, createdAt: new Date().toISOString() },

  // Core
  { id: 'plank', name: 'Plank', category: 'core', muscleGroups: ['abs_upper', 'abs_lower', 'abs_obliques'], description: 'Forearm plank hold', instructions: ['Forearms on ground', 'Body straight', 'Engage core', 'Hold'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'abs-rollout', name: 'Ab Wheel Rollout', category: 'core', muscleGroups: ['abs_upper', 'abs_lower', 'abs_obliques'], description: 'Ab wheel rollout', instructions: ['Knees on floor', 'Roll forward', 'Control with abs', 'Pull back'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'hanging-knee-raise', name: 'Hanging Knee Raise', category: 'core', muscleGroups: ['abs_lower', 'abs_obliques'], description: 'Hanging knee raises', instructions: ['Hang from bar', 'Knees to chest', 'Control down', 'No swinging'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', category: 'core', muscleGroups: ['abs_lower', 'abs_obliques'], description: 'Hanging straight leg raises', instructions: ['Legs straight', 'Raise to bar', 'Control down'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'hanging-abs-crunch', name: 'Hanging Abs Crunch', category: 'core', muscleGroups: ['abs_upper', 'abs_lower'], description: 'Hanging crunch (knees to elbows)', instructions: ['Hang from bar', 'Crunch knees to elbows'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'cable-crunch', name: 'Cable Crunch', category: 'core', muscleGroups: ['abs_upper', 'abs_lower'], description: 'Kneeling cable crunch', instructions: ['Kneel facing away', 'Crunch down', 'Elbows to knees'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'russian-twists', name: 'Russian Twists', category: 'core', muscleGroups: ['abs_obliques'], description: 'Seated Russian twists', instructions: ['Lean back 45°', 'Rotate side to side', 'Touch floor'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'bicycle-crunch', name: 'Bicycle Crunch', category: 'core', muscleGroups: ['abs_upper', 'abs_lower', 'abs_obliques'], description: 'Bicycle crunch', instructions: ['Elbow to opposite knee', 'Alternate sides'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'side-plank', name: 'Side Plank', category: 'core', muscleGroups: ['abs_obliques'], description: 'Side plank hold', instructions: ['On one forearm', 'Stack feet', 'Hold straight line'], isCustom: false, createdAt: new Date().toISOString() },
  { id: 'dead-bug', name: 'Dead Bug', category: 'core', muscleGroups: ['abs_upper', 'abs_lower'], description: 'Dead bug exercise', instructions: ['Back flat on floor', 'Opposite arm/leg', 'Control movement'], isCustom: false, createdAt: new Date().toISOString() },
];