'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Edit, Trash2, Play, Pause, RotateCcw, Timer, Dumbbell, Heart, Activity, Clock } from 'lucide-react';
import { storage, StoredWorkout, StoredExercise, StoredSet } from '@/lib/storage';
import { formatDate, formatDuration, generateId, isToday } from '@/lib/utils';

interface ActiveWorkout {
  id: string;
  name: string;
  type: 'strength' | 'cardio' | 'flexibility' | 'sports';
  exercises: ActiveExercise[];
  startTime: Date;
  isActive: boolean;
  currentExerciseIndex: number;
}

interface ActiveExercise {
  id: string;
  name: string;
  type: 'strength' | 'cardio' | 'flexibility';
  sets: ActiveSet[];
  notes?: string;
  restTime?: number;
  isCompleted: boolean;
}

interface ActiveSet {
  id: string;
  reps?: number;
  weight?: number;
  duration?: number;
  distance?: number;
  isCompleted: boolean;
}

interface WorkoutTemplate {
  id: string;
  name: string;
  type: 'strength' | 'cardio' | 'flexibility' | 'sports';
  exercises: {
    name: string;
    type: 'strength' | 'cardio' | 'flexibility';
    sets: number;
    reps?: number;
    weight?: number;
    duration?: number;
    restTime?: number;
  }[];
}

const EXERCISE_TYPES = [
  { value: 'strength', label: 'Strength Training', icon: Dumbbell },
  { value: 'cardio', label: 'Cardio', icon: Heart },
  { value: 'flexibility', label: 'Flexibility', icon: Activity },
];

const COMMON_EXERCISES = {
  strength: [
    'Bench Press', 'Squat', 'Deadlift', 'Pull-ups', 'Push-ups', 'Overhead Press',
    'Barbell Row', 'Dips', 'Lunges', 'Bicep Curls', 'Tricep Extensions', 'Lat Pulldowns'
  ],
  cardio: [
    'Running', 'Cycling', 'Swimming', 'Rowing', 'Elliptical', 'Treadmill',
    'Jump Rope', 'Burpees', 'Mountain Climbers', 'High Knees', 'Jumping Jacks'
  ],
  flexibility: [
    'Yoga Flow', 'Static Stretching', 'Dynamic Stretching', 'Foam Rolling',
    'Pilates', 'Meditation', 'Deep Breathing', 'Mobility Work'
  ]
};

export default function WorkoutTracker() {
  const [workouts, setWorkouts] = useState<StoredWorkout[]>([]);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<WorkoutTemplate | null>(null);
  const [workoutTimer, setWorkoutTimer] = useState(0);
  const [restTimer, setRestTimer] = useState(0);
  const [isResting, setIsResting] = useState(false);

  // Load workouts and templates on component mount
  useEffect(() => {
    loadWorkouts();
    loadTemplates();
  }, []);

  // Workout timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (activeWorkout && activeWorkout.isActive) {
      interval = setInterval(() => {
        setWorkoutTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeWorkout?.isActive]);

  // Rest timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isResting && restTimer > 0) {
      interval = setInterval(() => {
        setRestTimer(prev => {
          if (prev <= 1) {
            setIsResting(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isResting, restTimer]);

  const loadWorkouts = () => {
    const storedWorkouts = storage.getWorkouts();
    setWorkouts(storedWorkouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  };

  const loadTemplates = () => {
    // Load from localStorage or use default templates
    const stored = localStorage.getItem('workout-templates');
    if (stored) {
      setTemplates(JSON.parse(stored));
    } else {
      const defaultTemplates: WorkoutTemplate[] = [
        {
          id: generateId(),
          name: 'Push Day',
          type: 'strength',
          exercises: [
            { name: 'Bench Press', type: 'strength', sets: 4, reps: 8, weight: 0, restTime: 180 },
            { name: 'Overhead Press', type: 'strength', sets: 3, reps: 10, weight: 0, restTime: 120 },
            { name: 'Push-ups', type: 'strength', sets: 3, reps: 15, restTime: 90 },
            { name: 'Tricep Extensions', type: 'strength', sets: 3, reps: 12, weight: 0, restTime: 90 }
          ]
        },
        {
          id: generateId(),
          name: 'Cardio Session',
          type: 'cardio',
          exercises: [
            { name: 'Running', type: 'cardio', sets: 1, duration: 1800, restTime: 0 },
            { name: 'Burpees', type: 'cardio', sets: 3, reps: 10, restTime: 60 },
            { name: 'Jump Rope', type: 'cardio', sets: 3, duration: 180, restTime: 60 }
          ]
        }
      ];
      setTemplates(defaultTemplates);
      localStorage.setItem('workout-templates', JSON.stringify(defaultTemplates));
    }
  };

  const startWorkout = (template?: WorkoutTemplate) => {
    const newWorkout: ActiveWorkout = {
      id: generateId(),
      name: template?.name || 'Custom Workout',
      type: template?.type || 'strength',
      exercises: template ? template.exercises.map(ex => ({
        id: generateId(),
        name: ex.name,
        type: ex.type,
        sets: Array.from({ length: ex.sets }, () => ({
          id: generateId(),
          reps: ex.reps,
          weight: ex.weight,
          duration: ex.duration,
          isCompleted: false
        })),
        restTime: ex.restTime,
        isCompleted: false
      })) : [],
      startTime: new Date(),
      isActive: true,
      currentExerciseIndex: 0
    };

    setActiveWorkout(newWorkout);
    setWorkoutTimer(0);
    setIsCreateDialogOpen(false);
    setIsTemplateDialogOpen(false);
  };

  const pauseWorkout = () => {
    if (activeWorkout) {
      setActiveWorkout({ ...activeWorkout, isActive: false });
    }
  };

  const resumeWorkout = () => {
    if (activeWorkout) {
      setActiveWorkout({ ...activeWorkout, isActive: true });
    }
  };

  const finishWorkout = () => {
    if (!activeWorkout) return;

    const completedExercises: StoredExercise[] = activeWorkout.exercises
      .filter(ex => ex.isCompleted)
      .map(ex => ({
        id: ex.id,
        name: ex.name,
        type: ex.type,
        sets: ex.sets
          .filter(set => set.isCompleted)
          .map(set => ({
            id: set.id,
            reps: set.reps,
            weight: set.weight,
            duration: set.duration,
            distance: set.distance
          })),
        notes: ex.notes
      }));

    const workout: StoredWorkout = {
      id: activeWorkout.id,
      name: activeWorkout.name,
      type: activeWorkout.type,
      date: activeWorkout.startTime.toISOString(),
      duration: workoutTimer,
      exercises: completedExercises,
      notes: ''
    };

    storage.addWorkout(workout);
    setActiveWorkout(null);
    setWorkoutTimer(0);
    setIsResting(false);
    setRestTimer(0);
    loadWorkouts();
  };

  const completeSet = (exerciseIndex: number, setIndex: number, values: Partial<ActiveSet>) => {
    if (!activeWorkout) return;

    const updatedWorkout = { ...activeWorkout };
    const exercise = updatedWorkout.exercises[exerciseIndex];
    const set = exercise.sets[setIndex];

    // Update set values
    Object.assign(set, values, { isCompleted: true });

    // Check if exercise is completed
    const allSetsCompleted = exercise.sets.every(s => s.isCompleted);
    if (allSetsCompleted) {
      exercise.isCompleted = true;
    }

    setActiveWorkout(updatedWorkout);

    // Start rest timer if there's a rest time and not the last set
    if (exercise.restTime && setIndex < exercise.sets.length - 1) {
      setRestTimer(exercise.restTime);
      setIsResting(true);
    }
  };

  const addExerciseToActiveWorkout = (exerciseName: string, exerciseType: 'strength' | 'cardio' | 'flexibility') => {
    if (!activeWorkout) return;

    const newExercise: ActiveExercise = {
      id: generateId(),
      name: exerciseName,
      type: exerciseType,
      sets: [
        {
          id: generateId(),
          reps: exerciseType === 'strength' ? 10 : undefined,
          weight: exerciseType === 'strength' ? 0 : undefined,
          duration: exerciseType !== 'strength' ? 300 : undefined,
          isCompleted: false
        }
      ],
      restTime: exerciseType === 'strength' ? 90 : 60,
      isCompleted: false
    };

    setActiveWorkout({
      ...activeWorkout,
      exercises: [...activeWorkout.exercises, newExercise]
    });
  };

  const addSetToExercise = (exerciseIndex: number) => {
    if (!activeWorkout) return;

    const updatedWorkout = { ...activeWorkout };
    const exercise = updatedWorkout.exercises[exerciseIndex];
    const lastSet = exercise.sets[exercise.sets.length - 1];

    const newSet: ActiveSet = {
      id: generateId(),
      reps: lastSet.reps,
      weight: lastSet.weight,
      duration: lastSet.duration,
      isCompleted: false
    };

    exercise.sets.push(newSet);
    setActiveWorkout(updatedWorkout);
  };

  const deleteWorkout = (workoutId: string) => {
    storage.deleteWorkout(workoutId);
    loadWorkouts();
  };

  const todayWorkouts = workouts.filter(workout => isToday(new Date(workout.date)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Workout Tracker</h1>
          <p className="text-muted-foreground">Track your workouts and monitor your progress</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Activity className="h-4 w-4 mr-2" />
                Templates
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Workout Templates</DialogTitle>
                <DialogDescription>Choose a template to start your workout</DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                {templates.map(template => (
                  <Card key={template.id} className="cursor-pointer hover:bg-accent" onClick={() => startWorkout(template)}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium">{template.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {template.exercises.length} exercises • {template.type}
                          </p>
                        </div>
                        <Badge variant="secondary">{template.type}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </DialogContent>
          </Dialog>
          <Button onClick={() => startWorkout()}>
            <Plus className="h-4 w-4 mr-2" />
            Start Workout
          </Button>
        </div>
      </div>

      {/* Active Workout */}
      {activeWorkout && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Timer className="h-5 w-5" />
                  {activeWorkout.name}
                  <Badge variant={activeWorkout.isActive ? "default" : "secondary"}>
                    {activeWorkout.isActive ? "Active" : "Paused"}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Duration: {formatDuration(workoutTimer)}
                  {isResting && (
                    <span className="ml-4 text-orange-600">
                      Rest: {formatDuration(restTimer)}
                    </span>
                  )}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                {activeWorkout.isActive ? (
                  <Button variant="outline" size="sm" onClick={pauseWorkout}>
                    <Pause className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={resumeWorkout}>
                    <Play className="h-4 w-4" />
                  </Button>
                )}
                <Button size="sm" onClick={finishWorkout}>
                  Finish
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activeWorkout.exercises.map((exercise, exerciseIndex) => (
                <Card key={exercise.id} className={exercise.isCompleted ? "bg-green-50 dark:bg-green-950" : ""}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{exercise.name}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{exercise.type}</Badge>
                        {exercise.isCompleted && <Badge variant="default">Completed</Badge>}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {exercise.sets.map((set, setIndex) => (
                        <div key={set.id} className="flex items-center gap-4 p-3 border rounded-lg">
                          <span className="font-medium w-12">Set {setIndex + 1}</span>
                          {exercise.type === 'strength' && (
                            <>
                              <div className="flex items-center gap-2">
                                <Label className="text-sm">Reps:</Label>
                                <Input
                                  type="number"
                                  value={set.reps || ''}
                                  onChange={(e) => {
                                    const updatedWorkout = { ...activeWorkout };
                                    updatedWorkout.exercises[exerciseIndex].sets[setIndex].reps = parseInt(e.target.value) || 0;
                                    setActiveWorkout(updatedWorkout);
                                  }}
                                  className="w-20"
                                  disabled={set.isCompleted}
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <Label className="text-sm">Weight:</Label>
                                <Input
                                  type="number"
                                  value={set.weight || ''}
                                  onChange={(e) => {
                                    const updatedWorkout = { ...activeWorkout };
                                    updatedWorkout.exercises[exerciseIndex].sets[setIndex].weight = parseFloat(e.target.value) || 0;
                                    setActiveWorkout(updatedWorkout);
                                  }}
                                  className="w-20"
                                  disabled={set.isCompleted}
                                />
                              </div>
                            </>
                          )}
                          {exercise.type === 'cardio' && (
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">Duration (min):</Label>
                              <Input
                                type="number"
                                value={set.duration ? Math.round(set.duration / 60) : ''}
                                onChange={(e) => {
                                  const updatedWorkout = { ...activeWorkout };
                                  updatedWorkout.exercises[exerciseIndex].sets[setIndex].duration = (parseInt(e.target.value) || 0) * 60;
                                  setActiveWorkout(updatedWorkout);
                                }}
                                className="w-20"
                                disabled={set.isCompleted}
                              />
                            </div>
                          )}
                          {exercise.type === 'flexibility' && (
                            <div className="flex items-center gap-2">
                              <Label className="text-sm">Duration (min):</Label>
                              <Input
                                type="number"
                                value={set.duration ? Math.round(set.duration / 60) : ''}
                                onChange={(e) => {
                                  const updatedWorkout = { ...activeWorkout };
                                  updatedWorkout.exercises[exerciseIndex].sets[setIndex].duration = (parseInt(e.target.value) || 0) * 60;
                                  setActiveWorkout(updatedWorkout);
                                }}
                                className="w-20"
                                disabled={set.isCompleted}
                              />
                            </div>
                          )}
                          <div className="flex items-center gap-2 ml-auto">
                            <Checkbox
                              checked={set.isCompleted}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  completeSet(exerciseIndex, setIndex, {
                                    reps: set.reps,
                                    weight: set.weight,
                                    duration: set.duration
                                  });
                                }
                              }}
                            />
                            <Label className="text-sm">Complete</Label>
                          </div>
                        </div>
                      ))}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addSetToExercise(exerciseIndex)}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Set
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {/* Add Exercise */}
              <Card className="border-dashed">
                <CardContent className="p-6">
                  <div className="text-center">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="ghost" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Exercise
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Exercise</DialogTitle>
                        </DialogHeader>
                        <Tabs defaultValue="strength">
                          <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="strength">Strength</TabsTrigger>
                            <TabsTrigger value="cardio">Cardio</TabsTrigger>
                            <TabsTrigger value="flexibility">Flexibility</TabsTrigger>
                          </TabsList>
                          {EXERCISE_TYPES.map(type => (
                            <TabsContent key={type.value} value={type.value} className="space-y-2">
                              {COMMON_EXERCISES[type.value as keyof typeof COMMON_EXERCISES].map(exercise => (
                                <Button
                                  key={exercise}
                                  variant="outline"
                                  className="w-full justify-start"
                                  onClick={() => addExerciseToActiveWorkout(exercise, type.value as any)}
                                >
                                  {exercise}
                                </Button>
                              ))}
                            </TabsContent>
                          ))}
                        </Tabs>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Today's Workouts */}
      {todayWorkouts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Today's Workouts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todayWorkouts.map(workout => (
                <div key={workout.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h3 className="font-medium">{workout.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {workout.exercises.length} exercises • {formatDuration(workout.duration)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{workout.type}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => deleteWorkout(workout.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Workouts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Workouts</CardTitle>
        </CardHeader>
        <CardContent>
          {workouts.length === 0 ? (
            <div className="text-center py-8">
              <Dumbbell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No workouts yet</h3>
              <p className="text-muted-foreground mb-4">Start your first workout to begin tracking your progress</p>
              <Button onClick={() => startWorkout()}>
                <Plus className="h-4 w-4 mr-2" />
                Start First Workout
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {workouts.slice(0, 10).map(workout => (
                <div key={workout.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h3 className="font-medium">{workout.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(new Date(workout.date))} • {workout.exercises.length} exercises • {formatDuration(workout.duration)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{workout.type}</Badge>
                    <Button variant="ghost" size="sm" onClick={() => deleteWorkout(workout.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}