'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Activity, 
  Target, 
  TrendingUp, 
  Calendar, 
  Clock, 
  Flame,
  Dumbbell,
  Heart,
  Trophy,
  Plus
} from 'lucide-react';
import { storage } from '@/lib/storage';
import { 
  formatDate, 
  formatDuration, 
  calculateGoalProgress, 
  getProgressColor,
  isToday,
  isThisWeek,
  calculateStreak
} from '@/lib/utils';

interface DashboardStats {
  totalWorkouts: number;
  weeklyWorkouts: number;
  totalDuration: number;
  weeklyDuration: number;
  currentStreak: number;
  completedGoals: number;
  activeGoals: number;
  todayWorkout: boolean;
}

interface QuickStat {
  title: string;
  value: string;
  change?: string;
  icon: React.ReactNode;
  color: string;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalWorkouts: 0,
    weeklyWorkouts: 0,
    totalDuration: 0,
    weeklyDuration: 0,
    currentStreak: 0,
    completedGoals: 0,
    activeGoals: 0,
    todayWorkout: false
  });
  const [recentWorkouts, setRecentWorkouts] = useState<any[]>([]);
  const [activeGoals, setActiveGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = () => {
    try {
      const workouts = storage.getWorkouts();
      const goals = storage.getGoals();
      const profile = storage.getProfile();

      // Calculate workout statistics
      const thisWeekWorkouts = workouts.filter(w => isThisWeek(new Date(w.date)));
      const totalDuration = workouts.reduce((sum, w) => sum + (w.duration || 0), 0);
      const weeklyDuration = thisWeekWorkouts.reduce((sum, w) => sum + (w.duration || 0), 0);
      
      // Calculate streak
      const workoutDates = workouts.map(w => new Date(w.date)).sort((a, b) => b.getTime() - a.getTime());
      const streak = calculateStreak(workoutDates);

      // Check if worked out today
      const todayWorkout = workouts.some(w => isToday(new Date(w.date)));

      // Goal statistics
      const completedGoals = goals.filter(g => g.status === 'completed').length;
      const activeGoalsData = goals.filter(g => g.status === 'active');

      setStats({
        totalWorkouts: workouts.length,
        weeklyWorkouts: thisWeekWorkouts.length,
        totalDuration,
        weeklyDuration,
        currentStreak: streak,
        completedGoals,
        activeGoals: activeGoalsData.length,
        todayWorkout
      });

      // Get recent workouts (last 5)
      const recent = workouts
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5);
      setRecentWorkouts(recent);

      // Get active goals with progress
      const goalsWithProgress = activeGoalsData.map(goal => ({
        ...goal,
        progress: calculateGoalProgress(goal, workouts)
      }));
      setActiveGoals(goalsWithProgress);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickStats: QuickStat[] = [
    {
      title: 'Total Workouts',
      value: stats.totalWorkouts.toString(),
      change: `+${stats.weeklyWorkouts} this week`,
      icon: <Dumbbell className="h-4 w-4" />,
      color: 'text-blue-600'
    },
    {
      title: 'Total Time',
      value: formatDuration(stats.totalDuration),
      change: `+${formatDuration(stats.weeklyDuration)} this week`,
      icon: <Clock className="h-4 w-4" />,
      color: 'text-green-600'
    },
    {
      title: 'Current Streak',
      value: `${stats.currentStreak} days`,
      icon: <Flame className="h-4 w-4" />,
      color: 'text-orange-600'
    },
    {
      title: 'Active Goals',
      value: stats.activeGoals.toString(),
      change: `${stats.completedGoals} completed`,
      icon: <Target className="h-4 w-4" />,
      color: 'text-purple-600'
    }
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 w-4 bg-gray-200 rounded"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-24"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's your fitness overview.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {stats.todayWorkout && (
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              <Activity className="h-3 w-3 mr-1" />
              Worked out today
            </Badge>
          )}
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Quick Workout
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {quickStats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <div className={stat.color}>
                {stat.icon}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              {stat.change && (
                <p className="text-xs text-muted-foreground">
                  {stat.change}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="recent">Recent Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Weekly Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Weekly Progress
                </CardTitle>
                <CardDescription>
                  Your workout activity this week
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Workouts</span>
                    <span>{stats.weeklyWorkouts}/7 days</span>
                  </div>
                  <Progress 
                    value={(stats.weeklyWorkouts / 7) * 100} 
                    className="h-2"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Duration</span>
                    <span>{formatDuration(stats.weeklyDuration)}</span>
                  </div>
                  <Progress 
                    value={Math.min((stats.weeklyDuration / (7 * 60)) * 100, 100)} 
                    className="h-2"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Streak Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-600" />
                  Workout Streak
                </CardTitle>
                <CardDescription>
                  Keep the momentum going!
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center space-y-2">
                  <div className="text-4xl font-bold text-orange-600">
                    {stats.currentStreak}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {stats.currentStreak === 1 ? 'day' : 'days'} in a row
                  </div>
                  {stats.currentStreak > 0 && (
                    <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                      <Trophy className="h-3 w-3 mr-1" />
                      On fire!
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="goals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Active Goals
              </CardTitle>
              <CardDescription>
                Track your fitness objectives
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activeGoals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No active goals yet</p>
                  <p className="text-sm">Set some goals to track your progress</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeGoals.map((goal) => (
                    <div key={goal.id} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-medium">{goal.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            Target: {goal.targetValue} {goal.unit}
                          </p>
                        </div>
                        <Badge 
                          variant="outline"
                          className={getProgressColor(goal.progress)}
                        >
                          {Math.round(goal.progress)}%
                        </Badge>
                      </div>
                      <Progress value={goal.progress} className="h-2" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recent" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Recent Workouts
              </CardTitle>
              <CardDescription>
                Your latest training sessions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentWorkouts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No workouts recorded yet</p>
                  <p className="text-sm">Start your fitness journey today</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentWorkouts.map((workout) => (
                    <div key={workout.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Dumbbell className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-medium">{workout.name}</h4>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(workout.date)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">
                          {formatDuration(workout.duration || 0)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {workout.exercises?.length || 0} exercises
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}