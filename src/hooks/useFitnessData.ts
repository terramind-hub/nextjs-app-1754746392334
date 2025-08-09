'use client';

import { useState, useEffect, useCallback } from 'react';
import { storage, StoredWorkout, StoredGoal, StoredProfile, StoredSettings, StoredProgress } from '@/lib/storage';
import { 
  Workout, 
  Goal, 
  UserProfile, 
  UserSettings, 
  ProgressEntry, 
  WorkoutStats, 
  GoalStats, 
  ProgressStats,
  ExerciseType,
  GoalType,
  TimeRange 
} from '@/types/fitness';
import { 
  formatDate, 
  formatDuration, 
  calculateGoalProgress, 
  isToday, 
  isThisWeek, 
  calculateStreak,
  getCurrentWeek,
  getCurrentMonth,
  getDaysBetween
} from '@/lib/utils';

export interface UseFitnessDataReturn {
  // Data
  workouts: StoredWorkout[];
  goals: StoredGoal[];
  profile: StoredProfile | null;
  settings: StoredSettings;
  progress: StoredProgress[];
  
  // Loading states
  isLoading: boolean;
  isUpdating: boolean;
  
  // Stats
  workoutStats: WorkoutStats;
  goalStats: GoalStats;
  progressStats: ProgressStats;
  
  // Actions
  addWorkout: (workout: Omit<StoredWorkout, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateWorkout: (id: string, updates: Partial<StoredWorkout>) => Promise<void>;
  deleteWorkout: (id: string) => Promise<void>;
  
  addGoal: (goal: Omit<StoredGoal, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateGoal: (id: string, updates: Partial<StoredGoal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  
  updateProfile: (profile: Partial<StoredProfile>) => Promise<void>;
  updateSettings: (settings: Partial<StoredSettings>) => Promise<void>;
  
  addProgress: (progress: Omit<StoredProgress, 'id' | 'createdAt'>) => Promise<void>;
  updateProgress: (id: string, updates: Partial<StoredProgress>) => Promise<void>;
  deleteProgress: (id: string) => Promise<void>;
  
  // Filters and queries
  getWorkoutsByDateRange: (startDate: Date, endDate: Date) => StoredWorkout[];
  getWorkoutsByType: (type: ExerciseType) => StoredWorkout[];
  getGoalsByType: (type: GoalType) => StoredGoal[];
  getGoalsByStatus: (status: 'active' | 'completed' | 'overdue') => StoredGoal[];
  getProgressByDateRange: (startDate: Date, endDate: Date) => StoredProgress[];
  
  // Refresh data
  refreshData: () => Promise<void>;
}

export const useFitnessData = (): UseFitnessDataReturn => {
  // State
  const [workouts, setWorkouts] = useState<StoredWorkout[]>([]);
  const [goals, setGoals] = useState<StoredGoal[]>([]);
  const [profile, setProfile] = useState<StoredProfile | null>(null);
  const [settings, setSettings] = useState<StoredSettings>(storage.getSettings());
  const [progress, setProgress] = useState<StoredProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      
      const [
        storedWorkouts,
        storedGoals,
        storedProfile,
        storedSettings,
        storedProgress
      ] = await Promise.all([
        Promise.resolve(storage.getWorkouts()),
        Promise.resolve(storage.getGoals()),
        Promise.resolve(storage.getProfile()),
        Promise.resolve(storage.getSettings()),
        Promise.resolve(storage.getProgress())
      ]);

      setWorkouts(storedWorkouts);
      setGoals(storedGoals);
      setProfile(storedProfile);
      setSettings(storedSettings);
      setProgress(storedProgress);
    } catch (error) {
      console.error('Error loading fitness data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Calculate workout stats
  const workoutStats: WorkoutStats = {
    totalWorkouts: workouts.length,
    totalDuration: workouts.reduce((sum, workout) => sum + (workout.duration || 0), 0),
    totalCalories: workouts.reduce((sum, workout) => sum + (workout.caloriesBurned || 0), 0),
    averageWorkoutDuration: workouts.length > 0 
      ? workouts.reduce((sum, workout) => sum + (workout.duration || 0), 0) / workouts.length 
      : 0,
    workoutFrequency: calculateWorkoutFrequency(workouts),
    currentStreak: calculateStreak(workouts.map(w => new Date(w.date))),
    longestStreak: calculateLongestStreak(workouts),
    favoriteExerciseType: getFavoriteExerciseType(workouts),
    thisWeekWorkouts: workouts.filter(w => isThisWeek(new Date(w.date))).length,
    thisMonthWorkouts: workouts.filter(w => {
      const workoutDate = new Date(w.date);
      const now = new Date();
      return workoutDate.getMonth() === now.getMonth() && 
             workoutDate.getFullYear() === now.getFullYear();
    }).length,
    personalRecords: calculatePersonalRecords(workouts)
  };

  // Calculate goal stats
  const goalStats: GoalStats = {
    totalGoals: goals.length,
    completedGoals: goals.filter(g => g.isCompleted).length,
    activeGoals: goals.filter(g => !g.isCompleted && new Date(g.targetDate) >= new Date()).length,
    overdueGoals: goals.filter(g => !g.isCompleted && new Date(g.targetDate) < new Date()).length,
    completionRate: goals.length > 0 
      ? (goals.filter(g => g.isCompleted).length / goals.length) * 100 
      : 0,
    averageProgress: goals.length > 0
      ? goals.reduce((sum, goal) => sum + calculateGoalProgress(goal.currentValue, goal.targetValue), 0) / goals.length
      : 0,
    goalsThisMonth: goals.filter(g => {
      const goalDate = new Date(g.createdAt);
      const now = new Date();
      return goalDate.getMonth() === now.getMonth() && 
             goalDate.getFullYear() === now.getFullYear();
    }).length,
    mostCommonGoalType: getMostCommonGoalType(goals)
  };

  // Calculate progress stats
  const progressStats: ProgressStats = {
    totalEntries: progress.length,
    latestEntry: progress.length > 0 
      ? progress.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
      : null,
    entriesThisWeek: progress.filter(p => isThisWeek(new Date(p.date))).length,
    entriesThisMonth: progress.filter(p => {
      const entryDate = new Date(p.date);
      const now = new Date();
      return entryDate.getMonth() === now.getMonth() && 
             entryDate.getFullYear() === now.getFullYear();
    }).length,
    averageValue: progress.length > 0
      ? progress.reduce((sum, p) => sum + p.value, 0) / progress.length
      : 0,
    trend: calculateProgressTrend(progress),
    bestValue: progress.length > 0 
      ? Math.max(...progress.map(p => p.value))
      : 0,
    improvementRate: calculateImprovementRate(progress)
  };

  // Workout actions
  const addWorkout = async (workoutData: Omit<StoredWorkout, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      setIsUpdating(true);
      const newWorkout = storage.addWorkout(workoutData);
      setWorkouts(prev => [...prev, newWorkout]);
    } catch (error) {
      console.error('Error adding workout:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const updateWorkout = async (id: string, updates: Partial<StoredWorkout>) => {
    try {
      setIsUpdating(true);
      const updatedWorkout = storage.updateWorkout(id, updates);
      if (updatedWorkout) {
        setWorkouts(prev => prev.map(w => w.id === id ? updatedWorkout : w));
      }
    } catch (error) {
      console.error('Error updating workout:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const deleteWorkout = async (id: string) => {
    try {
      setIsUpdating(true);
      storage.deleteWorkout(id);
      setWorkouts(prev => prev.filter(w => w.id !== id));
    } catch (error) {
      console.error('Error deleting workout:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  // Goal actions
  const addGoal = async (goalData: Omit<StoredGoal, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      setIsUpdating(true);
      const newGoal = storage.addGoal(goalData);
      setGoals(prev => [...prev, newGoal]);
    } catch (error) {
      console.error('Error adding goal:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const updateGoal = async (id: string, updates: Partial<StoredGoal>) => {
    try {
      setIsUpdating(true);
      const updatedGoal = storage.updateGoal(id, updates);
      if (updatedGoal) {
        setGoals(prev => prev.map(g => g.id === id ? updatedGoal : g));
      }
    } catch (error) {
      console.error('Error updating goal:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const deleteGoal = async (id: string) => {
    try {
      setIsUpdating(true);
      storage.deleteGoal(id);
      setGoals(prev => prev.filter(g => g.id !== id));
    } catch (error) {
      console.error('Error deleting goal:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  // Profile and settings actions
  const updateProfile = async (profileData: Partial<StoredProfile>) => {
    try {
      setIsUpdating(true);
      const updatedProfile = storage.updateProfile(profileData);
      setProfile(updatedProfile);
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const updateSettings = async (settingsData: Partial<StoredSettings>) => {
    try {
      setIsUpdating(true);
      const updatedSettings = storage.updateSettings(settingsData);
      setSettings(updatedSettings);
    } catch (error) {
      console.error('Error updating settings:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  // Progress actions
  const addProgress = async (progressData: Omit<StoredProgress, 'id' | 'createdAt'>) => {
    try {
      setIsUpdating(true);
      const newProgress = storage.addProgress(progressData);
      setProgress(prev => [...prev, newProgress]);
    } catch (error) {
      console.error('Error adding progress:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const updateProgress = async (id: string, updates: Partial<StoredProgress>) => {
    try {
      setIsUpdating(true);
      const updatedProgress = storage.updateProgress(id, updates);
      if (updatedProgress) {
        setProgress(prev => prev.map(p => p.id === id ? updatedProgress : p));
      }
    } catch (error) {
      console.error('Error updating progress:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const deleteProgress = async (id: string) => {
    try {
      setIsUpdating(true);
      storage.deleteProgress(id);
      setProgress(prev => prev.filter(p => p.id !== id));
    } catch (error) {
      console.error('Error deleting progress:', error);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  // Query functions
  const getWorkoutsByDateRange = useCallback((startDate: Date, endDate: Date): StoredWorkout[] => {
    return storage.getWorkoutsByDateRange(startDate, endDate);
  }, []);

  const getWorkoutsByType = useCallback((type: ExerciseType): StoredWorkout[] => {
    return workouts.filter(workout => 
      workout.exercises.some(exercise => exercise.type === type)
    );
  }, [workouts]);

  const getGoalsByType = useCallback((type: GoalType): StoredGoal[] => {
    return goals.filter(goal => goal.type === type);
  }, [goals]);

  const getGoalsByStatus = useCallback((status: 'active' | 'completed' | 'overdue'): StoredGoal[] => {
    const now = new Date();
    return goals.filter(goal => {
      if (status === 'completed') return goal.isCompleted;
      if (status === 'overdue') return !goal.isCompleted && new Date(goal.targetDate) < now;
      return !goal.isCompleted && new Date(goal.targetDate) >= now; // active
    });
  }, [goals]);

  const getProgressByDateRange = useCallback((startDate: Date, endDate: Date): StoredProgress[] => {
    return storage.getProgressByDateRange(startDate, endDate);
  }, []);

  const refreshData = useCallback(async () => {
    await loadData();
  }, [loadData]);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    // Data
    workouts,
    goals,
    profile,
    settings,
    progress,
    
    // Loading states
    isLoading,
    isUpdating,
    
    // Stats
    workoutStats,
    goalStats,
    progressStats,
    
    // Actions
    addWorkout,
    updateWorkout,
    deleteWorkout,
    addGoal,
    updateGoal,
    deleteGoal,
    updateProfile,
    updateSettings,
    addProgress,
    updateProgress,
    deleteProgress,
    
    // Queries
    getWorkoutsByDateRange,
    getWorkoutsByType,
    getGoalsByType,
    getGoalsByStatus,
    getProgressByDateRange,
    
    // Refresh
    refreshData
  };
};

// Helper functions
function calculateWorkoutFrequency(workouts: StoredWorkout[]): number {
  if (workouts.length === 0) return 0;
  
  const sortedWorkouts = workouts
    .map(w => new Date(w.date))
    .sort((a, b) => a.getTime() - b.getTime());
  
  if (sortedWorkouts.length < 2) return 0;
  
  const firstWorkout = sortedWorkouts[0];
  const lastWorkout = sortedWorkouts[sortedWorkouts.length - 1];
  const daysDiff = getDaysBetween(firstWorkout, lastWorkout);
  
  return daysDiff > 0 ? workouts.length / (daysDiff / 7) : 0;
}

function calculateLongestStreak(workouts: StoredWorkout[]): number {
  if (workouts.length === 0) return 0;
  
  const workoutDates = workouts
    .map(w => new Date(w.date))
    .sort((a, b) => a.getTime() - b.getTime())
    .map(date => formatDate(date));
  
  let longestStreak = 0;
  let currentStreak = 1;
  
  for (let i = 1; i < workoutDates.length; i++) {
    const prevDate = new Date(workoutDates[i - 1]);
    const currDate = new Date(workoutDates[i]);
    const diffDays = getDaysBetween(prevDate, currDate);
    
    if (diffDays === 1) {
      currentStreak++;
    } else {
      longestStreak = Math.max(longestStreak, currentStreak);
      currentStreak = 1;
    }
  }
  
  return Math.max(longestStreak, currentStreak);
}

function getFavoriteExerciseType(workouts: StoredWorkout[]): ExerciseType | null {
  if (workouts.length === 0) return null;
  
  const typeCount: Record<string, number> = {};
  
  workouts.forEach(workout => {
    workout.exercises.forEach(exercise => {
      typeCount[exercise.type] = (typeCount[exercise.type] || 0) + 1;
    });
  });
  
  const mostCommon = Object.entries(typeCount)
    .sort(([, a], [, b]) => b - a)[0];
  
  return mostCommon ? mostCommon[0] as ExerciseType : null;
}

function calculatePersonalRecords(workouts: StoredWorkout[]): Record<string, number> {
  const records: Record<string, number> = {};
  
  workouts.forEach(workout => {
    workout.exercises.forEach(exercise => {
      exercise.sets.forEach(set => {
        if (set.weight && set.weight > 0) {
          const key = `${exercise.name}_weight`;
          records[key] = Math.max(records[key] || 0, set.weight);
        }
        if (set.reps && set.reps > 0) {
          const key = `${exercise.name}_reps`;
          records[key] = Math.max(records[key] || 0, set.reps);
        }
        if (set.duration && set.duration > 0) {
          const key = `${exercise.name}_duration`;
          records[key] = Math.max(records[key] || 0, set.duration);
        }
      });
    });
  });
  
  return records;
}

function getMostCommonGoalType(goals: StoredGoal[]): GoalType | null {
  if (goals.length === 0) return null;
  
  const typeCount: Record<string, number> = {};
  
  goals.forEach(goal => {
    typeCount[goal.type] = (typeCount[goal.type] || 0) + 1;
  });
  
  const mostCommon = Object.entries(typeCount)
    .sort(([, a], [, b]) => b - a)[0];
  
  return mostCommon ? mostCommon[0] as GoalType : null;
}

function calculateProgressTrend(progress: StoredProgress[]): 'up' | 'down' | 'stable' {
  if (progress.length < 2) return 'stable';
  
  const sortedProgress = progress
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  const recent = sortedProgress.slice(-5);
  const older = sortedProgress.slice(0, -5);
  
  if (older.length === 0) return 'stable';
  
  const recentAvg = recent.reduce((sum, p) => sum + p.value, 0) / recent.length;
  const olderAvg = older.reduce((sum, p) => sum + p.value, 0) / older.length;
  
  const threshold = olderAvg * 0.05; // 5% threshold
  
  if (recentAvg > olderAvg + threshold) return 'up';
  if (recentAvg < olderAvg - threshold) return 'down';
  return 'stable';
}

function calculateImprovementRate(progress: StoredProgress[]): number {
  if (progress.length < 2) return 0;
  
  const sortedProgress = progress
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  const first = sortedProgress[0];
  const last = sortedProgress[sortedProgress.length - 1];
  
  if (first.value === 0) return 0;
  
  return ((last.value - first.value) / first.value) * 100;
}

export default useFitnessData;