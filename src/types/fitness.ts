// Core fitness data types and interfaces

// Base types
export type ExerciseType = 'strength' | 'cardio' | 'flexibility' | 'sports' | 'other';

export type ExerciseCategory = 
  | 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'full-body'
  | 'running' | 'cycling' | 'swimming' | 'walking' | 'rowing'
  | 'stretching' | 'yoga' | 'pilates'
  | 'basketball' | 'football' | 'tennis' | 'soccer'
  | 'other';

export type GoalType = 
  | 'weight_loss' | 'weight_gain' | 'muscle_gain' | 'endurance' | 'strength'
  | 'flexibility' | 'consistency' | 'distance' | 'time' | 'reps' | 'custom';

export type GoalCategory = 'fitness' | 'nutrition' | 'health' | 'performance' | 'lifestyle';

export type GoalPriority = 'low' | 'medium' | 'high';

export type GoalStatus = 'active' | 'completed' | 'paused' | 'overdue';

export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active';

export type WeightUnit = 'kg' | 'lbs';

export type HeightUnit = 'cm' | 'ft';

export type Gender = 'male' | 'female' | 'other';

export type ChartType = 'line' | 'bar' | 'area' | 'pie' | 'radial';

export type TimeRange = '7d' | '30d' | '90d' | '1y' | 'all';

export type MetricType = 
  | 'workouts' | 'duration' | 'calories' | 'weight' | 'reps' | 'sets'
  | 'distance' | 'speed' | 'heart_rate' | 'body_fat' | 'muscle_mass';

// Exercise and Set interfaces
export interface Set {
  id: string;
  reps?: number;
  weight?: number;
  duration?: number; // in seconds
  distance?: number; // in meters/km
  calories?: number;
  restTime?: number; // in seconds
  completed: boolean;
  notes?: string;
  createdAt: Date;
}

export interface Exercise {
  id: string;
  name: string;
  type: ExerciseType;
  category: ExerciseCategory;
  sets: Set[];
  notes?: string;
  targetReps?: number;
  targetWeight?: number;
  targetDuration?: number;
  targetDistance?: number;
  restTime?: number; // default rest time between sets
  completed: boolean;
  createdAt: Date;
}

// Workout interfaces
export interface Workout {
  id: string;
  name: string;
  date: Date;
  startTime?: Date;
  endTime?: Date;
  duration?: number; // in seconds
  exercises: Exercise[];
  notes?: string;
  calories?: number;
  completed: boolean;
  template?: boolean; // if this workout can be used as a template
  templateId?: string; // reference to template if created from one
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  description?: string;
  exercises: Omit<Exercise, 'id' | 'sets' | 'completed' | 'createdAt'>[];
  estimatedDuration?: number; // in seconds
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  tags?: string[];
  isPublic?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Goal interfaces
export interface Goal {
  id: string;
  title: string;
  description?: string;
  type: GoalType;
  category: GoalCategory;
  priority: GoalPriority;
  status: GoalStatus;
  targetValue: number;
  currentValue: number;
  unit?: string;
  startDate: Date;
  targetDate: Date;
  completedDate?: Date;
  isRecurring?: boolean;
  recurringPeriod?: 'daily' | 'weekly' | 'monthly';
  milestones?: Milestone[];
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Milestone {
  id: string;
  title: string;
  targetValue: number;
  completed: boolean;
  completedDate?: Date;
  reward?: string;
}

// Progress tracking interfaces
export interface ProgressEntry {
  id: string;
  date: Date;
  type: MetricType;
  value: number;
  unit?: string;
  notes?: string;
  goalId?: string; // link to related goal
  workoutId?: string; // link to related workout
  createdAt: Date;
}

export interface BodyMeasurement {
  id: string;
  date: Date;
  weight?: number;
  bodyFat?: number;
  muscleMass?: number;
  height?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  biceps?: number;
  thighs?: number;
  notes?: string;
  createdAt: Date;
}

// User profile interfaces
export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  dateOfBirth?: Date;
  gender?: Gender;
  height?: number;
  heightUnit: HeightUnit;
  weight?: number;
  weightUnit: WeightUnit;
  activityLevel: ActivityLevel;
  fitnessGoals: string[];
  medicalConditions?: string[];
  allergies?: string[];
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };
  avatar?: string;
  location?: string;
  timezone?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSettings {
  id: string;
  userId: string;
  theme: 'light' | 'dark' | 'system';
  language: string;
  weightUnit: WeightUnit;
  heightUnit: HeightUnit;
  distanceUnit: 'km' | 'miles';
  temperatureUnit: 'celsius' | 'fahrenheit';
  timeFormat: '12h' | '24h';
  notifications: {
    workoutReminders: boolean;
    goalDeadlines: boolean;
    achievements: boolean;
    weeklyReports: boolean;
    email: boolean;
    push: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'friends' | 'private';
    shareWorkouts: boolean;
    shareProgress: boolean;
    shareGoals: boolean;
  };
  autoBackup: boolean;
  dataRetention: number; // days
  createdAt: Date;
  updatedAt: Date;
}

// Statistics and analytics interfaces
export interface WorkoutStats {
  totalWorkouts: number;
  totalDuration: number; // in seconds
  totalCalories: number;
  averageWorkoutDuration: number;
  workoutFrequency: number; // workouts per week
  currentStreak: number; // consecutive days with workouts
  longestStreak: number;
  favoriteExerciseType: ExerciseType;
  favoriteExercise: string;
  mostActiveDay: string;
  totalDistance?: number;
  averageHeartRate?: number;
  personalRecords: PersonalRecord[];
}

export interface PersonalRecord {
  id: string;
  exerciseName: string;
  type: 'weight' | 'reps' | 'duration' | 'distance';
  value: number;
  unit: string;
  date: Date;
  workoutId: string;
}

export interface GoalStats {
  totalGoals: number;
  completedGoals: number;
  activeGoals: number;
  overdueGoals: number;
  completionRate: number; // percentage
  averageCompletionTime: number; // days
  goalsByCategory: Record<GoalCategory, number>;
  goalsByPriority: Record<GoalPriority, number>;
}

export interface ProgressStats {
  weightChange?: {
    current: number;
    previous: number;
    change: number;
    changePercentage: number;
    period: string;
  };
  strengthProgress?: {
    exerciseName: string;
    improvement: number;
    unit: string;
    period: string;
  }[];
  enduranceProgress?: {
    metric: string;
    improvement: number;
    unit: string;
    period: string;
  }[];
  consistencyScore: number; // 0-100
  improvementRate: number; // percentage
}

// Chart and visualization interfaces
export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
  category?: string;
  color?: string;
}

export interface ChartConfig {
  type: ChartType;
  title: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  showGrid?: boolean;
  showLegend?: boolean;
  colors?: string[];
  timeRange: TimeRange;
  metric: MetricType;
}

// Nutrition interfaces (for future expansion)
export interface NutritionEntry {
  id: string;
  date: Date;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  foodItems: FoodItem[];
  totalCalories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
    sugar?: number;
  };
  notes?: string;
  createdAt: Date;
}

export interface FoodItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  brand?: string;
  barcode?: string;
}

// Export/Import interfaces
export interface ExportData {
  version: string;
  exportDate: Date;
  profile: UserProfile;
  settings: UserSettings;
  workouts: Workout[];
  goals: Goal[];
  progress: ProgressEntry[];
  bodyMeasurements: BodyMeasurement[];
  nutrition?: NutritionEntry[];
}

export interface ImportOptions {
  includeWorkouts: boolean;
  includeGoals: boolean;
  includeProgress: boolean;
  includeBodyMeasurements: boolean;
  includeNutrition: boolean;
  overwriteExisting: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

// API response interfaces
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Form interfaces
export interface WorkoutFormData {
  name: string;
  date: string;
  exercises: ExerciseFormData[];
  notes?: string;
  tags?: string[];
}

export interface ExerciseFormData {
  name: string;
  type: ExerciseType;
  category: ExerciseCategory;
  sets: SetFormData[];
  notes?: string;
  targetReps?: number;
  targetWeight?: number;
  targetDuration?: number;
  targetDistance?: number;
  restTime?: number;
}

export interface SetFormData {
  reps?: number;
  weight?: number;
  duration?: number;
  distance?: number;
  restTime?: number;
  notes?: string;
}

export interface GoalFormData {
  title: string;
  description?: string;
  type: GoalType;
  category: GoalCategory;
  priority: GoalPriority;
  targetValue: number;
  unit?: string;
  targetDate: string;
  isRecurring?: boolean;
  recurringPeriod?: 'daily' | 'weekly' | 'monthly';
  tags?: string[];
}

// Utility types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

// Constants
export const EXERCISE_TYPES: ExerciseType[] = ['strength', 'cardio', 'flexibility', 'sports', 'other'];

export const EXERCISE_CATEGORIES: ExerciseCategory[] = [
  'chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'full-body',
  'running', 'cycling', 'swimming', 'walking', 'rowing',
  'stretching', 'yoga', 'pilates',
  'basketball', 'football', 'tennis', 'soccer',
  'other'
];

export const GOAL_TYPES: GoalType[] = [
  'weight_loss', 'weight_gain', 'muscle_gain', 'endurance', 'strength',
  'flexibility', 'consistency', 'distance', 'time', 'reps', 'custom'
];

export const GOAL_CATEGORIES: GoalCategory[] = ['fitness', 'nutrition', 'health', 'performance', 'lifestyle'];

export const GOAL_PRIORITIES: GoalPriority[] = ['low', 'medium', 'high'];

export const ACTIVITY_LEVELS: ActivityLevel[] = [
  'sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active'
];

export const METRIC_TYPES: MetricType[] = [
  'workouts', 'duration', 'calories', 'weight', 'reps', 'sets',
  'distance', 'speed', 'heart_rate', 'body_fat', 'muscle_mass'
];

export const TIME_RANGES: TimeRange[] = ['7d', '30d', '90d', '1y', 'all'];

export const CHART_TYPES: ChartType[] = ['line', 'bar', 'area', 'pie', 'radial'];