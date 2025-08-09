import { generateId } from './utils';

// Storage keys
const STORAGE_KEYS = {
  WORKOUTS: 'fitness-tracker-workouts',
  GOALS: 'fitness-tracker-goals',
  PROFILE: 'fitness-tracker-profile',
  SETTINGS: 'fitness-tracker-settings',
  PROGRESS: 'fitness-tracker-progress',
} as const;

// Types for storage
export interface StoredWorkout {
  id: string;
  name: string;
  type: 'cardio' | 'strength' | 'flexibility' | 'sports';
  date: string;
  duration: number; // in minutes
  exercises: StoredExercise[];
  notes?: string;
  caloriesBurned?: number;
}

export interface StoredExercise {
  id: string;
  name: string;
  type: 'cardio' | 'strength' | 'flexibility';
  sets?: StoredSet[];
  duration?: number; // for cardio/flexibility
  distance?: number; // for cardio
  caloriesBurned?: number;
  notes?: string;
}

export interface StoredSet {
  id: string;
  reps?: number;
  weight?: number; // in kg
  duration?: number; // in seconds for time-based sets
  restTime?: number; // in seconds
}

export interface StoredGoal {
  id: string;
  title: string;
  description?: string;
  type: 'weight_loss' | 'weight_gain' | 'muscle_gain' | 'endurance' | 'strength' | 'custom';
  targetValue: number;
  currentValue: number;
  unit: string;
  targetDate: string;
  createdAt: string;
  isCompleted: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface StoredProfile {
  name: string;
  age?: number;
  height?: number; // in cm
  weight?: number; // in kg
  gender?: 'male' | 'female' | 'other';
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active';
  fitnessGoals?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredSettings {
  theme: 'light' | 'dark' | 'system';
  units: 'metric' | 'imperial';
  notifications: boolean;
  weekStartsOn: 'sunday' | 'monday';
  defaultWorkoutDuration: number; // in minutes
  autoSaveWorkouts: boolean;
}

export interface StoredProgress {
  id: string;
  date: string;
  weight?: number;
  bodyFat?: number;
  muscleMass?: number;
  measurements?: {
    chest?: number;
    waist?: number;
    hips?: number;
    biceps?: number;
    thighs?: number;
  };
  notes?: string;
}

// Storage utility functions
export const storage = {
  // Generic storage functions
  get: <T>(key: string): T | null => {
    if (typeof window === 'undefined') return null;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Error getting ${key} from storage:`, error);
      return null;
    }
  },

  set: <T>(key: string, value: T): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error setting ${key} in storage:`, error);
    }
  },

  remove: (key: string): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing ${key} from storage:`, error);
    }
  },

  clear: (): void => {
    if (typeof window === 'undefined') return;
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  },

  // Workout-specific functions
  getWorkouts: (): StoredWorkout[] => {
    return storage.get<StoredWorkout[]>(STORAGE_KEYS.WORKOUTS) || [];
  },

  saveWorkout: (workout: Omit<StoredWorkout, 'id'>): StoredWorkout => {
    const workouts = storage.getWorkouts();
    const newWorkout: StoredWorkout = {
      ...workout,
      id: generateId(),
    };
    workouts.push(newWorkout);
    storage.set(STORAGE_KEYS.WORKOUTS, workouts);
    return newWorkout;
  },

  updateWorkout: (id: string, updates: Partial<StoredWorkout>): StoredWorkout | null => {
    const workouts = storage.getWorkouts();
    const index = workouts.findIndex(w => w.id === id);
    if (index === -1) return null;
    
    workouts[index] = { ...workouts[index], ...updates };
    storage.set(STORAGE_KEYS.WORKOUTS, workouts);
    return workouts[index];
  },

  deleteWorkout: (id: string): boolean => {
    const workouts = storage.getWorkouts();
    const filteredWorkouts = workouts.filter(w => w.id !== id);
    if (filteredWorkouts.length === workouts.length) return false;
    
    storage.set(STORAGE_KEYS.WORKOUTS, filteredWorkouts);
    return true;
  },

  getWorkoutsByDateRange: (startDate: string, endDate: string): StoredWorkout[] => {
    const workouts = storage.getWorkouts();
    return workouts.filter(workout => {
      const workoutDate = new Date(workout.date);
      const start = new Date(startDate);
      const end = new Date(endDate);
      return workoutDate >= start && workoutDate <= end;
    });
  },

  // Goal-specific functions
  getGoals: (): StoredGoal[] => {
    return storage.get<StoredGoal[]>(STORAGE_KEYS.GOALS) || [];
  },

  saveGoal: (goal: Omit<StoredGoal, 'id' | 'createdAt'>): StoredGoal => {
    const goals = storage.getGoals();
    const newGoal: StoredGoal = {
      ...goal,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    goals.push(newGoal);
    storage.set(STORAGE_KEYS.GOALS, goals);
    return newGoal;
  },

  updateGoal: (id: string, updates: Partial<StoredGoal>): StoredGoal | null => {
    const goals = storage.getGoals();
    const index = goals.findIndex(g => g.id === id);
    if (index === -1) return null;
    
    goals[index] = { ...goals[index], ...updates };
    storage.set(STORAGE_KEYS.GOALS, goals);
    return goals[index];
  },

  deleteGoal: (id: string): boolean => {
    const goals = storage.getGoals();
    const filteredGoals = goals.filter(g => g.id !== id);
    if (filteredGoals.length === goals.length) return false;
    
    storage.set(STORAGE_KEYS.GOALS, filteredGoals);
    return true;
  },

  // Profile functions
  getProfile: (): StoredProfile | null => {
    return storage.get<StoredProfile>(STORAGE_KEYS.PROFILE);
  },

  saveProfile: (profile: Omit<StoredProfile, 'createdAt' | 'updatedAt'>): StoredProfile => {
    const existingProfile = storage.getProfile();
    const now = new Date().toISOString();
    
    const newProfile: StoredProfile = {
      ...profile,
      createdAt: existingProfile?.createdAt || now,
      updatedAt: now,
    };
    
    storage.set(STORAGE_KEYS.PROFILE, newProfile);
    return newProfile;
  },

  updateProfile: (updates: Partial<StoredProfile>): StoredProfile | null => {
    const profile = storage.getProfile();
    if (!profile) return null;
    
    const updatedProfile: StoredProfile = {
      ...profile,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    storage.set(STORAGE_KEYS.PROFILE, updatedProfile);
    return updatedProfile;
  },

  // Settings functions
  getSettings: (): StoredSettings => {
    const defaultSettings: StoredSettings = {
      theme: 'system',
      units: 'metric',
      notifications: true,
      weekStartsOn: 'monday',
      defaultWorkoutDuration: 60,
      autoSaveWorkouts: true,
    };
    
    return storage.get<StoredSettings>(STORAGE_KEYS.SETTINGS) || defaultSettings;
  },

  saveSettings: (settings: StoredSettings): void => {
    storage.set(STORAGE_KEYS.SETTINGS, settings);
  },

  updateSettings: (updates: Partial<StoredSettings>): StoredSettings => {
    const currentSettings = storage.getSettings();
    const newSettings = { ...currentSettings, ...updates };
    storage.saveSettings(newSettings);
    return newSettings;
  },

  // Progress functions
  getProgress: (): StoredProgress[] => {
    return storage.get<StoredProgress[]>(STORAGE_KEYS.PROGRESS) || [];
  },

  saveProgress: (progress: Omit<StoredProgress, 'id'>): StoredProgress => {
    const progressEntries = storage.getProgress();
    const newProgress: StoredProgress = {
      ...progress,
      id: generateId(),
    };
    progressEntries.push(newProgress);
    storage.set(STORAGE_KEYS.PROGRESS, progressEntries);
    return newProgress;
  },

  updateProgress: (id: string, updates: Partial<StoredProgress>): StoredProgress | null => {
    const progressEntries = storage.getProgress();
    const index = progressEntries.findIndex(p => p.id === id);
    if (index === -1) return null;
    
    progressEntries[index] = { ...progressEntries[index], ...updates };
    storage.set(STORAGE_KEYS.PROGRESS, progressEntries);
    return progressEntries[index];
  },

  deleteProgress: (id: string): boolean => {
    const progressEntries = storage.getProgress();
    const filteredProgress = progressEntries.filter(p => p.id !== id);
    if (filteredProgress.length === progressEntries.length) return false;
    
    storage.set(STORAGE_KEYS.PROGRESS, filteredProgress);
    return true;
  },

  getProgressByDateRange: (startDate: string, endDate: string): StoredProgress[] => {
    const progressEntries = storage.getProgress();
    return progressEntries.filter(progress => {
      const progressDate = new Date(progress.date);
      const start = new Date(startDate);
      const end = new Date(endDate);
      return progressDate >= start && progressDate <= end;
    });
  },

  // Data export/import functions
  exportData: (): string => {
    const data = {
      workouts: storage.getWorkouts(),
      goals: storage.getGoals(),
      profile: storage.getProfile(),
      settings: storage.getSettings(),
      progress: storage.getProgress(),
      exportDate: new Date().toISOString(),
      version: '1.0.0',
    };
    
    return JSON.stringify(data, null, 2);
  },

  importData: (jsonData: string): boolean => {
    try {
      const data = JSON.parse(jsonData);
      
      // Validate data structure
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid data format');
      }
      
      // Import each data type if present
      if (data.workouts && Array.isArray(data.workouts)) {
        storage.set(STORAGE_KEYS.WORKOUTS, data.workouts);
      }
      
      if (data.goals && Array.isArray(data.goals)) {
        storage.set(STORAGE_KEYS.GOALS, data.goals);
      }
      
      if (data.profile && typeof data.profile === 'object') {
        storage.set(STORAGE_KEYS.PROFILE, data.profile);
      }
      
      if (data.settings && typeof data.settings === 'object') {
        storage.set(STORAGE_KEYS.SETTINGS, data.settings);
      }
      
      if (data.progress && Array.isArray(data.progress)) {
        storage.set(STORAGE_KEYS.PROGRESS, data.progress);
      }
      
      return true;
    } catch (error) {
      console.error('Error importing data:', error);
      return false;
    }
  },

  // Statistics and analytics
  getWorkoutStats: () => {
    const workouts = storage.getWorkouts();
    const now = new Date();
    const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const thisWeekWorkouts = workouts.filter(w => new Date(w.date) >= thisWeek);
    const thisMonthWorkouts = workouts.filter(w => new Date(w.date) >= thisMonth);
    
    return {
      total: workouts.length,
      thisWeek: thisWeekWorkouts.length,
      thisMonth: thisMonthWorkouts.length,
      totalDuration: workouts.reduce((sum, w) => sum + w.duration, 0),
      totalCalories: workouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0),
      averageDuration: workouts.length > 0 ? workouts.reduce((sum, w) => sum + w.duration, 0) / workouts.length : 0,
      workoutTypes: workouts.reduce((acc, w) => {
        acc[w.type] = (acc[w.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
  },

  getGoalStats: () => {
    const goals = storage.getGoals();
    const completed = goals.filter(g => g.isCompleted);
    const active = goals.filter(g => !g.isCompleted);
    const overdue = active.filter(g => new Date(g.targetDate) < new Date());
    
    return {
      total: goals.length,
      completed: completed.length,
      active: active.length,
      overdue: overdue.length,
      completionRate: goals.length > 0 ? (completed.length / goals.length) * 100 : 0,
      goalTypes: goals.reduce((acc, g) => {
        acc[g.type] = (acc[g.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
  },
};