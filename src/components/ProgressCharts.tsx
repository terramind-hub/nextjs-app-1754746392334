'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadialBarChart, RadialBar, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Calendar, Target, Activity, Dumbbell, Heart, Flame, Clock, Trophy, BarChart3 } from 'lucide-react';
import { storage, StoredWorkout, StoredGoal, StoredProgress } from '@/lib/storage';
import { formatDate, formatDuration, calculateGoalProgress, getProgressColor, getCurrentWeek, getCurrentMonth, isThisWeek } from '@/lib/utils';

interface ChartData {
  date: string;
  workouts: number;
  duration: number;
  calories: number;
  weight?: number;
  bodyFat?: number;
}

interface ExerciseData {
  name: string;
  count: number;
  totalSets: number;
  totalReps: number;
  maxWeight: number;
}

interface GoalProgressData {
  name: string;
  current: number;
  target: number;
  progress: number;
  color: string;
}

interface ProgressMetrics {
  totalWorkouts: number;
  totalDuration: number;
  totalCalories: number;
  averageWorkoutDuration: number;
  workoutFrequency: number;
  mostActiveDay: string;
  favoriteExercise: string;
  currentStreak: number;
  longestStreak: number;
  improvementRate: number;
}

const CHART_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#ff00ff'];

export default function ProgressCharts() {
  const [workouts, setWorkouts] = useState<StoredWorkout[]>([]);
  const [goals, setGoals] = useState<StoredGoal[]>([]);
  const [progressEntries, setProgressEntries] = useState<StoredProgress[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [chartType, setChartType] = useState<'line' | 'area' | 'bar'>('line');
  const [selectedMetric, setSelectedMetric] = useState<'workouts' | 'duration' | 'calories' | 'weight'>('workouts');
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [exerciseData, setExerciseData] = useState<ExerciseData[]>([]);
  const [goalProgressData, setGoalProgressData] = useState<GoalProgressData[]>([]);
  const [metrics, setMetrics] = useState<ProgressMetrics>({
    totalWorkouts: 0,
    totalDuration: 0,
    totalCalories: 0,
    averageWorkoutDuration: 0,
    workoutFrequency: 0,
    mostActiveDay: '',
    favoriteExercise: '',
    currentStreak: 0,
    longestStreak: 0,
    improvementRate: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    generateChartData();
    generateExerciseData();
    generateGoalProgressData();
    calculateMetrics();
  }, [workouts, goals, progressEntries, timeRange]);

  const loadData = () => {
    const storedWorkouts = storage.getWorkouts();
    const storedGoals = storage.getGoals();
    const storedProgress = storage.getProgressEntries();
    
    setWorkouts(storedWorkouts);
    setGoals(storedGoals);
    setProgressEntries(storedProgress);
  };

  const generateChartData = () => {
    const now = new Date();
    const data: ChartData[] = [];
    
    // Determine date range
    let startDate: Date;
    let dateFormat: string;
    let groupBy: 'day' | 'week' | 'month';
    
    switch (timeRange) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFormat = 'MMM dd';
        groupBy = 'day';
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        dateFormat = 'MMM dd';
        groupBy = 'day';
        break;
      case 'quarter':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        dateFormat = 'MMM dd';
        groupBy = 'week';
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        dateFormat = 'MMM yyyy';
        groupBy = 'month';
        break;
    }

    // Filter workouts within date range
    const filteredWorkouts = workouts.filter(workout => {
      const workoutDate = new Date(workout.date);
      return workoutDate >= startDate && workoutDate <= now;
    });

    // Group data by time period
    const groupedData = new Map<string, ChartData>();
    
    // Initialize data points
    const current = new Date(startDate);
    while (current <= now) {
      const key = formatDate(current, dateFormat);
      groupedData.set(key, {
        date: key,
        workouts: 0,
        duration: 0,
        calories: 0
      });
      
      if (groupBy === 'day') {
        current.setDate(current.getDate() + 1);
      } else if (groupBy === 'week') {
        current.setDate(current.getDate() + 7);
      } else {
        current.setMonth(current.getMonth() + 1);
      }
    }

    // Aggregate workout data
    filteredWorkouts.forEach(workout => {
      const workoutDate = new Date(workout.date);
      let key: string;
      
      if (groupBy === 'day') {
        key = formatDate(workoutDate, dateFormat);
      } else if (groupBy === 'week') {
        const weekStart = new Date(workoutDate);
        weekStart.setDate(workoutDate.getDate() - workoutDate.getDay());
        key = formatDate(weekStart, dateFormat);
      } else {
        key = formatDate(workoutDate, dateFormat);
      }
      
      const existing = groupedData.get(key);
      if (existing) {
        existing.workouts += 1;
        existing.duration += workout.duration || 0;
        existing.calories += workout.caloriesBurned || 0;
      }
    });

    // Add progress data (weight, body fat)
    progressEntries.forEach(entry => {
      const entryDate = new Date(entry.date);
      if (entryDate >= startDate && entryDate <= now) {
        let key: string;
        
        if (groupBy === 'day') {
          key = formatDate(entryDate, dateFormat);
        } else if (groupBy === 'week') {
          const weekStart = new Date(entryDate);
          weekStart.setDate(entryDate.getDate() - entryDate.getDay());
          key = formatDate(weekStart, dateFormat);
        } else {
          key = formatDate(entryDate, dateFormat);
        }
        
        const existing = groupedData.get(key);
        if (existing && entry.weight) {
          existing.weight = entry.weight;
        }
        if (existing && entry.bodyFat) {
          existing.bodyFat = entry.bodyFat;
        }
      }
    });

    setChartData(Array.from(groupedData.values()));
  };

  const generateExerciseData = () => {
    const exerciseMap = new Map<string, ExerciseData>();
    
    workouts.forEach(workout => {
      workout.exercises.forEach(exercise => {
        const existing = exerciseMap.get(exercise.name);
        const totalSets = exercise.sets.length;
        const totalReps = exercise.sets.reduce((sum, set) => sum + (set.reps || 0), 0);
        const maxWeight = Math.max(...exercise.sets.map(set => set.weight || 0), 0);
        
        if (existing) {
          existing.count += 1;
          existing.totalSets += totalSets;
          existing.totalReps += totalReps;
          existing.maxWeight = Math.max(existing.maxWeight, maxWeight);
        } else {
          exerciseMap.set(exercise.name, {
            name: exercise.name,
            count: 1,
            totalSets,
            totalReps,
            maxWeight
          });
        }
      });
    });
    
    const sortedData = Array.from(exerciseMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    
    setExerciseData(sortedData);
  };

  const generateGoalProgressData = () => {
    const activeGoals = goals.filter(goal => goal.status === 'active');
    
    const progressData = activeGoals.map(goal => {
      const progress = calculateGoalProgress(goal, workouts, progressEntries);
      return {
        name: goal.title,
        current: progress.current,
        target: goal.targetValue,
        progress: progress.percentage,
        color: getProgressColor(progress.percentage)
      };
    });
    
    setGoalProgressData(progressData);
  };

  const calculateMetrics = () => {
    const totalWorkouts = workouts.length;
    const totalDuration = workouts.reduce((sum, w) => sum + (w.duration || 0), 0);
    const totalCalories = workouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0);
    const averageWorkoutDuration = totalWorkouts > 0 ? totalDuration / totalWorkouts : 0;
    
    // Calculate workout frequency (workouts per week)
    const firstWorkout = workouts.length > 0 ? new Date(workouts[0].date) : new Date();
    const lastWorkout = workouts.length > 0 ? new Date(workouts[workouts.length - 1].date) : new Date();
    const weeksDiff = Math.max(1, (lastWorkout.getTime() - firstWorkout.getTime()) / (7 * 24 * 60 * 60 * 1000));
    const workoutFrequency = totalWorkouts / weeksDiff;
    
    // Find most active day
    const dayCount = new Map<string, number>();
    workouts.forEach(workout => {
      const day = new Date(workout.date).toLocaleDateString('en-US', { weekday: 'long' });
      dayCount.set(day, (dayCount.get(day) || 0) + 1);
    });
    const mostActiveDay = Array.from(dayCount.entries())
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';
    
    // Find favorite exercise
    const exerciseCount = new Map<string, number>();
    workouts.forEach(workout => {
      workout.exercises.forEach(exercise => {
        exerciseCount.set(exercise.name, (exerciseCount.get(exercise.name) || 0) + 1);
      });
    });
    const favoriteExercise = Array.from(exerciseCount.entries())
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';
    
    // Calculate streaks
    const workoutDates = workouts.map(w => new Date(w.date).toDateString()).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();
    
    // Calculate current streak
    if (workoutDates.includes(today) || workoutDates.includes(yesterday)) {
      let checkDate = workoutDates.includes(today) ? new Date() : new Date(Date.now() - 24 * 60 * 60 * 1000);
      while (workoutDates.includes(checkDate.toDateString())) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    }
    
    // Calculate longest streak
    for (let i = 0; i < workoutDates.length; i++) {
      if (i === 0 || new Date(workoutDates[i]).getTime() - new Date(workoutDates[i - 1]).getTime() <= 24 * 60 * 60 * 1000) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);
    
    // Calculate improvement rate (simplified)
    const recentWorkouts = workouts.slice(-10);
    const olderWorkouts = workouts.slice(-20, -10);
    const recentAvgDuration = recentWorkouts.reduce((sum, w) => sum + (w.duration || 0), 0) / Math.max(1, recentWorkouts.length);
    const olderAvgDuration = olderWorkouts.reduce((sum, w) => sum + (w.duration || 0), 0) / Math.max(1, olderWorkouts.length);
    const improvementRate = olderAvgDuration > 0 ? ((recentAvgDuration - olderAvgDuration) / olderAvgDuration) * 100 : 0;
    
    setMetrics({
      totalWorkouts,
      totalDuration,
      totalCalories,
      averageWorkoutDuration,
      workoutFrequency,
      mostActiveDay,
      favoriteExercise,
      currentStreak,
      longestStreak,
      improvementRate
    });
  };

  const renderChart = () => {
    const ChartComponent = chartType === 'line' ? LineChart : chartType === 'area' ? AreaChart : BarChart;
    
    return (
      <ResponsiveContainer width="100%" height={400}>
        <ChartComponent data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip />
          {chartType === 'line' && (
            <Line 
              type="monotone" 
              dataKey={selectedMetric} 
              stroke="#8884d8" 
              strokeWidth={2}
              dot={{ fill: '#8884d8' }}
            />
          )}
          {chartType === 'area' && (
            <Area 
              type="monotone" 
              dataKey={selectedMetric} 
              stroke="#8884d8" 
              fill="#8884d8" 
              fillOpacity={0.3}
            />
          )}
          {chartType === 'bar' && (
            <Bar dataKey={selectedMetric} fill="#8884d8" />
          )}
        </ChartComponent>
      </ResponsiveContainer>
    );
  };

  const getMetricLabel = (metric: string) => {
    switch (metric) {
      case 'workouts': return 'Workouts';
      case 'duration': return 'Duration (min)';
      case 'calories': return 'Calories';
      case 'weight': return 'Weight (lbs)';
      default: return metric;
    }
  };

  const getMetricIcon = (metric: string) => {
    switch (metric) {
      case 'workouts': return <Dumbbell className="h-4 w-4" />;
      case 'duration': return <Clock className="h-4 w-4" />;
      case 'calories': return <Flame className="h-4 w-4" />;
      case 'weight': return <Activity className="h-4 w-4" />;
      default: return <BarChart3 className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Progress Analytics</h2>
          <p className="text-muted-foreground">
            Track your fitness journey with detailed charts and insights
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Last Week</SelectItem>
              <SelectItem value="month">Last Month</SelectItem>
              <SelectItem value="quarter">Last Quarter</SelectItem>
              <SelectItem value="year">Last Year</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={chartType} onValueChange={(value: any) => setChartType(value)}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="line">Line</SelectItem>
              <SelectItem value="area">Area</SelectItem>
              <SelectItem value="bar">Bar</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalWorkouts}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.workoutFrequency.toFixed(1)} per week
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatDuration(metrics.totalDuration)}</div>
            <p className="text-xs text-muted-foreground">
              Avg: {formatDuration(metrics.averageWorkoutDuration)}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Calories Burned</CardTitle>
            <Flame className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalCalories.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Total burned
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.currentStreak}</div>
            <p className="text-xs text-muted-foreground">
              Best: {metrics.longestStreak} days
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="trends" className="space-y-4">
        <TabsList>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="exercises">Exercises</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <CardTitle>Progress Trends</CardTitle>
                  <CardDescription>
                    Track your fitness metrics over time
                  </CardDescription>
                </div>
                
                <Select value={selectedMetric} onValueChange={(value: any) => setSelectedMetric(value)}>
                  <SelectTrigger className="w-40">
                    <div className="flex items-center gap-2">
                      {getMetricIcon(selectedMetric)}
                      <SelectValue />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="workouts">
                      <div className="flex items-center gap-2">
                        <Dumbbell className="h-4 w-4" />
                        Workouts
                      </div>
                    </SelectItem>
                    <SelectItem value="duration">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Duration
                      </div>
                    </SelectItem>
                    <SelectItem value="calories">
                      <div className="flex items-center gap-2">
                        <Flame className="h-4 w-4" />
                        Calories
                      </div>
                    </SelectItem>
                    <SelectItem value="weight">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4" />
                        Weight
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {renderChart()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="exercises" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Most Popular Exercises</CardTitle>
                <CardDescription>
                  Your top exercises by frequency
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={exerciseData.slice(0, 8)} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={100} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Exercise Distribution</CardTitle>
                <CardDescription>
                  Breakdown of your workout focus
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={exerciseData.slice(0, 6)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {exerciseData.slice(0, 6).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Exercise Statistics</CardTitle>
              <CardDescription>
                Detailed breakdown of your exercise performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {exerciseData.slice(0, 10).map((exercise, index) => (
                  <div key={exercise.name} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                        {index + 1}
                      </div>
                      <div>
                        <h4 className="font-medium">{exercise.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {exercise.count} sessions • {exercise.totalSets} sets • {exercise.totalReps} reps
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{exercise.maxWeight} lbs</div>
                      <div className="text-sm text-muted-foreground">Max weight</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Goal Progress</CardTitle>
                <CardDescription>
                  Track your active fitness goals
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="90%" data={goalProgressData}>
                    <RadialBar
                      minAngle={15}
                      label={{ position: 'insideStart', fill: '#fff' }}
                      background
                      clockWise
                      dataKey="progress"
                    />
                    <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right" />
                    <Tooltip />
                  </RadialBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Goal Details</CardTitle>
                <CardDescription>
                  Current progress on your goals
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {goalProgressData.map((goal, index) => (
                    <div key={goal.name} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">{goal.name}</h4>
                        <Badge variant={goal.progress >= 100 ? 'default' : 'secondary'}>
                          {goal.progress.toFixed(0)}%
                        </Badge>
                      </div>
                      <Progress value={Math.min(goal.progress, 100)} className="h-2" />
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{goal.current.toFixed(1)}</span>
                        <span>{goal.target.toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                  
                  {goalProgressData.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No active goals found</p>
                      <p className="text-sm">Set some goals to track your progress!</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Workout Insights</CardTitle>
                <CardDescription>
                  Key patterns in your fitness routine
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-primary" />
                    <span className="font-medium">Most Active Day</span>
                  </div>
                  <Badge variant="outline">{metrics.mostActiveDay}</Badge>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Heart className="h-5 w-5 text-primary" />
                    <span className="font-medium">Favorite Exercise</span>
                  </div>
                  <Badge variant="outline">{metrics.favoriteExercise}</Badge>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Activity className="h-5 w-5 text-primary" />
                    <span className="font-medium">Workout Frequency</span>
                  </div>
                  <Badge variant="outline">{metrics.workoutFrequency.toFixed(1)}/week</Badge>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    <span className="font-medium">Improvement Rate</span>
                  </div>
                  <Badge variant={metrics.improvementRate >= 0 ? 'default' : 'destructive'}>
                    {metrics.improvementRate >= 0 ? '+' : ''}{metrics.improvementRate.toFixed(1)}%
                  </Badge>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Achievement Summary</CardTitle>
                <CardDescription>
                  Your fitness milestones and streaks
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center p-6 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg">
                  <Trophy className="h-12 w-12 mx-auto mb-2 text-primary" />
                  <div className="text-2xl font-bold">{metrics.currentStreak}</div>
                  <div className="text-sm text-muted-foreground">Current Streak (days)</div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-xl font-bold">{metrics.longestStreak}</div>
                    <div className="text-xs text-muted-foreground">Longest Streak</div>
                  </div>
                  
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-xl font-bold">{goals.filter(g => g.status === 'completed').length}</div>
                    <div className="text-xs text-muted-foreground">Goals Completed</div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-medium">Recent Achievements</h4>
                  <div className="space-y-1">
                    {metrics.currentStreak >= 7 && (
                      <div className="flex items-center gap-2 text-sm">
                        <Trophy className="h-4 w-4 text-yellow-500" />
                        <span>7-day workout streak!</span>
                      </div>
                    )}
                    {metrics.totalWorkouts >= 50 && (
                      <div className="flex items-center gap-2 text-sm">
                        <Trophy className="h-4 w-4 text-yellow-500" />
                        <span>50+ workouts completed!</span>
                      </div>
                    )}
                    {metrics.totalCalories >= 10000 && (
                      <div className="flex items-center gap-2 text-sm">
                        <Trophy className="h-4 w-4 text-yellow-500" />
                        <span>10,000+ calories burned!</span>
                      </div>
                    )}
                    {metrics.totalWorkouts === 0 && (
                      <div className="text-sm text-muted-foreground">
                        Complete your first workout to start earning achievements!
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}