'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Edit, Trash2, Target, Trophy, Calendar, TrendingUp, AlertCircle, CheckCircle, Clock, Flame, Dumbbell, Heart, Activity } from 'lucide-react';
import { storage, StoredGoal } from '@/lib/storage';
import { formatDate, calculateGoalProgress, getProgressColor, generateId, isToday, getDaysBetween } from '@/lib/utils';

interface GoalFormData {
  title: string;
  description: string;
  type: 'weight_loss' | 'weight_gain' | 'muscle_gain' | 'endurance' | 'strength' | 'flexibility' | 'habit' | 'custom';
  targetValue: number;
  currentValue: number;
  unit: string;
  targetDate: string;
  priority: 'low' | 'medium' | 'high';
  category: 'fitness' | 'nutrition' | 'health' | 'performance';
}

interface GoalStats {
  total: number;
  completed: number;
  active: number;
  overdue: number;
  completionRate: number;
  averageProgress: number;
}

const GOAL_TYPES = [
  { value: 'weight_loss', label: 'Weight Loss', icon: TrendingDown, unit: 'lbs' },
  { value: 'weight_gain', label: 'Weight Gain', icon: TrendingUp, unit: 'lbs' },
  { value: 'muscle_gain', label: 'Muscle Gain', icon: Dumbbell, unit: 'lbs' },
  { value: 'endurance', label: 'Endurance', icon: Heart, unit: 'minutes' },
  { value: 'strength', label: 'Strength', icon: Dumbbell, unit: 'lbs' },
  { value: 'flexibility', label: 'Flexibility', icon: Activity, unit: 'sessions' },
  { value: 'habit', label: 'Habit Building', icon: Calendar, unit: 'days' },
  { value: 'custom', label: 'Custom Goal', icon: Target, unit: 'units' }
];

const GOAL_CATEGORIES = [
  { value: 'fitness', label: 'Fitness', color: 'bg-blue-500' },
  { value: 'nutrition', label: 'Nutrition', color: 'bg-green-500' },
  { value: 'health', label: 'Health', color: 'bg-red-500' },
  { value: 'performance', label: 'Performance', color: 'bg-purple-500' }
];

const PRIORITY_COLORS = {
  low: 'bg-gray-500',
  medium: 'bg-yellow-500',
  high: 'bg-red-500'
};

export default function GoalManager() {
  const [goals, setGoals] = useState<StoredGoal[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<StoredGoal | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [stats, setStats] = useState<GoalStats>({
    total: 0,
    completed: 0,
    active: 0,
    overdue: 0,
    completionRate: 0,
    averageProgress: 0
  });

  const [formData, setFormData] = useState<GoalFormData>({
    title: '',
    description: '',
    type: 'weight_loss',
    targetValue: 0,
    currentValue: 0,
    unit: 'lbs',
    targetDate: '',
    priority: 'medium',
    category: 'fitness'
  });

  useEffect(() => {
    loadGoals();
  }, []);

  useEffect(() => {
    calculateStats();
  }, [goals]);

  const loadGoals = () => {
    const storedGoals = storage.getGoals();
    setGoals(storedGoals);
  };

  const calculateStats = () => {
    const total = goals.length;
    const completed = goals.filter(goal => goal.completed).length;
    const active = goals.filter(goal => !goal.completed && new Date(goal.targetDate) >= new Date()).length;
    const overdue = goals.filter(goal => !goal.completed && new Date(goal.targetDate) < new Date()).length;
    const completionRate = total > 0 ? (completed / total) * 100 : 0;
    
    const totalProgress = goals.reduce((sum, goal) => {
      const progress = calculateGoalProgress(goal.currentValue, goal.targetValue);
      return sum + progress;
    }, 0);
    const averageProgress = total > 0 ? totalProgress / total : 0;

    setStats({
      total,
      completed,
      active,
      overdue,
      completionRate,
      averageProgress
    });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'weight_loss',
      targetValue: 0,
      currentValue: 0,
      unit: 'lbs',
      targetDate: '',
      priority: 'medium',
      category: 'fitness'
    });
    setEditingGoal(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.targetDate) {
      return;
    }

    const goalData: Omit<StoredGoal, 'id' | 'createdAt' | 'updatedAt'> = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      type: formData.type,
      targetValue: formData.targetValue,
      currentValue: formData.currentValue,
      unit: formData.unit,
      targetDate: formData.targetDate,
      priority: formData.priority,
      category: formData.category,
      completed: false
    };

    if (editingGoal) {
      const updatedGoal = storage.updateGoal(editingGoal.id, goalData);
      if (updatedGoal) {
        setGoals(prev => prev.map(goal => goal.id === editingGoal.id ? updatedGoal : goal));
      }
    } else {
      const newGoal = storage.addGoal(goalData);
      setGoals(prev => [...prev, newGoal]);
    }

    resetForm();
    setIsDialogOpen(false);
  };

  const handleEdit = (goal: StoredGoal) => {
    setFormData({
      title: goal.title,
      description: goal.description,
      type: goal.type,
      targetValue: goal.targetValue,
      currentValue: goal.currentValue,
      unit: goal.unit,
      targetDate: goal.targetDate,
      priority: goal.priority,
      category: goal.category
    });
    setEditingGoal(goal);
    setIsDialogOpen(true);
  };

  const handleDelete = (goalId: string) => {
    if (confirm('Are you sure you want to delete this goal?')) {
      storage.deleteGoal(goalId);
      setGoals(prev => prev.filter(goal => goal.id !== goalId));
    }
  };

  const handleToggleComplete = (goal: StoredGoal) => {
    const updatedGoal = storage.updateGoal(goal.id, { 
      completed: !goal.completed,
      currentValue: !goal.completed ? goal.targetValue : goal.currentValue
    });
    if (updatedGoal) {
      setGoals(prev => prev.map(g => g.id === goal.id ? updatedGoal : g));
    }
  };

  const handleProgressUpdate = (goal: StoredGoal, newValue: number) => {
    const updatedGoal = storage.updateGoal(goal.id, { 
      currentValue: newValue,
      completed: newValue >= goal.targetValue
    });
    if (updatedGoal) {
      setGoals(prev => prev.map(g => g.id === goal.id ? updatedGoal : g));
    }
  };

  const handleTypeChange = (type: string) => {
    const goalType = GOAL_TYPES.find(t => t.value === type);
    setFormData(prev => ({
      ...prev,
      type: type as GoalFormData['type'],
      unit: goalType?.unit || 'units'
    }));
  };

  const getFilteredGoals = () => {
    switch (activeTab) {
      case 'active':
        return goals.filter(goal => !goal.completed && new Date(goal.targetDate) >= new Date());
      case 'completed':
        return goals.filter(goal => goal.completed);
      case 'overdue':
        return goals.filter(goal => !goal.completed && new Date(goal.targetDate) < new Date());
      default:
        return goals;
    }
  };

  const getGoalStatus = (goal: StoredGoal) => {
    if (goal.completed) return 'completed';
    if (new Date(goal.targetDate) < new Date()) return 'overdue';
    return 'active';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'overdue':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-blue-500" />;
    }
  };

  const getDaysRemaining = (targetDate: string) => {
    const days = getDaysBetween(new Date(), new Date(targetDate));
    return days;
  };

  const filteredGoals = getFilteredGoals();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Goal Manager</h1>
          <p className="text-muted-foreground">Set, track, and achieve your fitness goals</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Goal
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingGoal ? 'Edit Goal' : 'Add New Goal'}</DialogTitle>
              <DialogDescription>
                {editingGoal ? 'Update your goal details' : 'Create a new fitness goal to track your progress'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Goal Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Lose 10 pounds"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Additional details about your goal"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type">Goal Type</Label>
                  <Select value={formData.type} onValueChange={handleTypeChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GOAL_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData(prev => ({ ...prev, category: value as GoalFormData['category'] }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GOAL_CATEGORIES.map(category => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="currentValue">Current Value</Label>
                  <Input
                    id="currentValue"
                    type="number"
                    value={formData.currentValue}
                    onChange={(e) => setFormData(prev => ({ ...prev, currentValue: parseFloat(e.target.value) || 0 }))}
                    placeholder="0"
                  />
                </div>

                <div>
                  <Label htmlFor="targetValue">Target Value</Label>
                  <Input
                    id="targetValue"
                    type="number"
                    value={formData.targetValue}
                    onChange={(e) => setFormData(prev => ({ ...prev, targetValue: parseFloat(e.target.value) || 0 }))}
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="unit">Unit</Label>
                  <Input
                    id="unit"
                    value={formData.unit}
                    onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                    placeholder="lbs, kg, minutes, etc."
                  />
                </div>

                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value as GoalFormData['priority'] }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="targetDate">Target Date</Label>
                <Input
                  id="targetDate"
                  type="date"
                  value={formData.targetDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, targetDate: e.target.value }))}
                  required
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingGoal ? 'Update Goal' : 'Create Goal'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Goals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              All time goals created
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
            <p className="text-xs text-muted-foreground">
              {stats.completionRate.toFixed(1)}% completion rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Goals</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.active}</div>
            <p className="text-xs text-muted-foreground">
              Currently in progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Progress</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.averageProgress.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Across all goals
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Goals List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Goals</CardTitle>
          <CardDescription>
            Track and manage your fitness goals
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All ({goals.length})</TabsTrigger>
              <TabsTrigger value="active">Active ({stats.active})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({stats.completed})</TabsTrigger>
              <TabsTrigger value="overdue">Overdue ({stats.overdue})</TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab} className="mt-6">
              {filteredGoals.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No goals found</h3>
                  <p className="text-muted-foreground mb-4">
                    {activeTab === 'all' 
                      ? "Start by creating your first fitness goal"
                      : `No ${activeTab} goals at the moment`
                    }
                  </p>
                  {activeTab === 'all' && (
                    <Button onClick={() => setIsDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Your First Goal
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredGoals.map((goal) => {
                    const progress = calculateGoalProgress(goal.currentValue, goal.targetValue);
                    const status = getGoalStatus(goal);
                    const daysRemaining = getDaysRemaining(goal.targetDate);
                    const goalType = GOAL_TYPES.find(t => t.value === goal.type);
                    const category = GOAL_CATEGORIES.find(c => c.value === goal.category);

                    return (
                      <Card key={goal.id} className="relative">
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                {goalType && <goalType.icon className="h-4 w-4" />}
                                <CardTitle className="text-lg">{goal.title}</CardTitle>
                                {getStatusIcon(status)}
                              </div>
                              {goal.description && (
                                <CardDescription>{goal.description}</CardDescription>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="outline" className={`${category?.color} text-white`}>
                                  {category?.label}
                                </Badge>
                                <Badge variant="outline" className={`${PRIORITY_COLORS[goal.priority]} text-white`}>
                                  {goal.priority}
                                </Badge>
                                <Badge variant="outline">
                                  {goal.type.replace('_', ' ')}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEdit(goal)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDelete(goal.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {/* Progress Bar */}
                            <div>
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Progress</span>
                                <span className="text-sm text-muted-foreground">
                                  {goal.currentValue} / {goal.targetValue} {goal.unit}
                                </span>
                              </div>
                              <Progress 
                                value={progress} 
                                className="h-2"
                              />
                              <div className="flex justify-between items-center mt-1">
                                <span className="text-sm text-muted-foreground">
                                  {progress.toFixed(1)}% complete
                                </span>
                                <span className={`text-sm ${
                                  status === 'overdue' ? 'text-red-500' : 
                                  status === 'completed' ? 'text-green-500' : 'text-blue-500'
                                }`}>
                                  {status === 'completed' ? 'Completed!' :
                                   status === 'overdue' ? `${Math.abs(daysRemaining)} days overdue` :
                                   `${daysRemaining} days remaining`}
                                </span>
                              </div>
                            </div>

                            {/* Progress Update */}
                            {!goal.completed && (
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  placeholder="Update progress"
                                  className="flex-1"
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter') {
                                      const value = parseFloat((e.target as HTMLInputElement).value);
                                      if (!isNaN(value)) {
                                        handleProgressUpdate(goal, value);
                                        (e.target as HTMLInputElement).value = '';
                                      }
                                    }
                                  }}
                                />
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleToggleComplete(goal)}
                                >
                                  Mark Complete
                                </Button>
                              </div>
                            )}

                            {/* Goal Details */}
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Target Date:</span>
                                <div>{formatDate(goal.targetDate)}</div>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Created:</span>
                                <div>{formatDate(goal.createdAt)}</div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}