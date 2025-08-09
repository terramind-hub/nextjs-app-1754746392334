'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Minus, Save, X, Timer, Dumbbell, Heart, Activity, Target, Clock, Edit, Trash2 } from 'lucide-react';
import { storage, StoredWorkout, StoredExercise, StoredSet } from '@/lib/storage';
import { formatDate, formatDuration, generateId, calculateCaloriesBurned } from '@/lib/utils';

interface WorkoutFormProps {
  workout?: StoredWorkout;
  onSave?: (workout: StoredWorkout) => void;
  onCancel?: () => void;
  isTemplate?: boolean;
}

interface ExerciseFormData {
  id: string;
  name: string;
  type: 'strength' | 'cardio' | 'flexibility';
  category: string;
  sets: SetFormData[];
  notes?: string;
  restTime?: number;
}

interface SetFormData {
  id: string;
  reps?: number;
  weight?: number;
  duration?: number;
  distance?: number;
  calories?: number;
  completed: boolean;
  notes?: string;
}

interface WorkoutFormData {
  id: string;
  name: string;
  type: 'strength' | 'cardio' | 'flexibility' | 'mixed';
  date: string;
  exercises: ExerciseFormData[];
  notes?: string;
  duration?: number;
  calories?: number;
  isTemplate: boolean;
}

const EXERCISE_TYPES = [
  { value: 'strength', label: 'Strength Training', icon: Dumbbell },
  { value: 'cardio', label: 'Cardio', icon: Heart },
  { value: 'flexibility', label: 'Flexibility', icon: Activity },
];

const EXERCISE_CATEGORIES = {
  strength: [
    'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Full Body'
  ],
  cardio: [
    'Running', 'Cycling', 'Swimming', 'HIIT', 'Walking', 'Dancing', 'Sports'
  ],
  flexibility: [
    'Yoga', 'Stretching', 'Pilates', 'Mobility', 'Recovery'
  ]
};

const COMMON_EXERCISES = {
  strength: {
    'Chest': ['Push-ups', 'Bench Press', 'Dumbbell Press', 'Chest Fly', 'Dips'],
    'Back': ['Pull-ups', 'Rows', 'Lat Pulldown', 'Deadlift', 'Face Pulls'],
    'Shoulders': ['Shoulder Press', 'Lateral Raises', 'Front Raises', 'Rear Delt Fly'],
    'Arms': ['Bicep Curls', 'Tricep Extensions', 'Hammer Curls', 'Close-Grip Push-ups'],
    'Legs': ['Squats', 'Lunges', 'Leg Press', 'Calf Raises', 'Leg Curls'],
    'Core': ['Plank', 'Crunches', 'Russian Twists', 'Mountain Climbers', 'Dead Bug'],
    'Full Body': ['Burpees', 'Thrusters', 'Clean and Press', 'Turkish Get-ups']
  },
  cardio: {
    'Running': ['Treadmill Run', 'Outdoor Run', 'Interval Run', 'Hill Run'],
    'Cycling': ['Stationary Bike', 'Outdoor Cycling', 'Spin Class', 'Mountain Biking'],
    'Swimming': ['Freestyle', 'Backstroke', 'Breaststroke', 'Butterfly'],
    'HIIT': ['Tabata', 'Circuit Training', 'Sprint Intervals', 'Bodyweight HIIT'],
    'Walking': ['Brisk Walk', 'Incline Walk', 'Nature Walk', 'Power Walk'],
    'Dancing': ['Zumba', 'Dance Cardio', 'Hip Hop', 'Ballroom'],
    'Sports': ['Basketball', 'Tennis', 'Soccer', 'Volleyball']
  },
  flexibility: {
    'Yoga': ['Hatha Yoga', 'Vinyasa Flow', 'Yin Yoga', 'Hot Yoga'],
    'Stretching': ['Dynamic Stretching', 'Static Stretching', 'PNF Stretching'],
    'Pilates': ['Mat Pilates', 'Reformer Pilates', 'Clinical Pilates'],
    'Mobility': ['Joint Mobility', 'Foam Rolling', 'Movement Prep'],
    'Recovery': ['Gentle Stretching', 'Restorative Yoga', 'Meditation']
  }
};

export default function WorkoutForm({ workout, onSave, onCancel, isTemplate = false }: WorkoutFormProps) {
  const [formData, setFormData] = useState<WorkoutFormData>({
    id: workout?.id || generateId(),
    name: workout?.name || '',
    type: workout?.type || 'strength',
    date: workout?.date || new Date().toISOString().split('T')[0],
    exercises: workout?.exercises?.map(ex => ({
      id: ex.id,
      name: ex.name,
      type: ex.type,
      category: ex.category || '',
      sets: ex.sets?.map(set => ({
        id: set.id,
        reps: set.reps,
        weight: set.weight,
        duration: set.duration,
        distance: set.distance,
        calories: set.calories,
        completed: set.completed,
        notes: set.notes
      })) || [],
      notes: ex.notes,
      restTime: ex.restTime
    })) || [],
    notes: workout?.notes || '',
    duration: workout?.duration,
    calories: workout?.calories,
    isTemplate: isTemplate
  });

  const [isExerciseDialogOpen, setIsExerciseDialogOpen] = useState(false);
  const [editingExerciseIndex, setEditingExerciseIndex] = useState<number | null>(null);
  const [newExercise, setNewExercise] = useState<ExerciseFormData>({
    id: generateId(),
    name: '',
    type: 'strength',
    category: '',
    sets: [],
    restTime: 60
  });

  const handleInputChange = (field: keyof WorkoutFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleExerciseChange = (index: number, field: keyof ExerciseFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => 
        i === index ? { ...ex, [field]: value } : ex
      )
    }));
  };

  const handleSetChange = (exerciseIndex: number, setIndex: number, field: keyof SetFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => 
        i === exerciseIndex ? {
          ...ex,
          sets: ex.sets.map((set, j) => 
            j === setIndex ? { ...set, [field]: value } : set
          )
        } : ex
      )
    }));
  };

  const addExercise = () => {
    if (editingExerciseIndex !== null) {
      // Update existing exercise
      setFormData(prev => ({
        ...prev,
        exercises: prev.exercises.map((ex, i) => 
          i === editingExerciseIndex ? newExercise : ex
        )
      }));
    } else {
      // Add new exercise
      setFormData(prev => ({
        ...prev,
        exercises: [...prev.exercises, newExercise]
      }));
    }

    // Reset form
    setNewExercise({
      id: generateId(),
      name: '',
      type: 'strength',
      category: '',
      sets: [],
      restTime: 60
    });
    setEditingExerciseIndex(null);
    setIsExerciseDialogOpen(false);
  };

  const editExercise = (index: number) => {
    setNewExercise(formData.exercises[index]);
    setEditingExerciseIndex(index);
    setIsExerciseDialogOpen(true);
  };

  const removeExercise = (index: number) => {
    setFormData(prev => ({
      ...prev,
      exercises: prev.exercises.filter((_, i) => i !== index)
    }));
  };

  const addSet = (exerciseIndex?: number) => {
    const targetIndex = exerciseIndex !== undefined ? exerciseIndex : editingExerciseIndex;
    
    if (targetIndex !== null && exerciseIndex !== undefined) {
      // Add set to existing exercise in form
      const exercise = formData.exercises[exerciseIndex];
      const lastSet = exercise.sets[exercise.sets.length - 1];
      
      const newSet: SetFormData = {
        id: generateId(),
        completed: false,
        reps: lastSet?.reps || (exercise.type === 'strength' ? 10 : undefined),
        weight: lastSet?.weight || (exercise.type === 'strength' ? 0 : undefined),
        duration: lastSet?.duration || (exercise.type === 'cardio' ? 300 : undefined),
        distance: lastSet?.distance || (exercise.type === 'cardio' ? 0 : undefined),
        calories: lastSet?.calories || 0
      };

      handleExerciseChange(exerciseIndex, 'sets', [...exercise.sets, newSet]);
    } else {
      // Add set to new exercise being created
      const lastSet = newExercise.sets[newExercise.sets.length - 1];
      
      const newSet: SetFormData = {
        id: generateId(),
        completed: false,
        reps: lastSet?.reps || (newExercise.type === 'strength' ? 10 : undefined),
        weight: lastSet?.weight || (newExercise.type === 'strength' ? 0 : undefined),
        duration: lastSet?.duration || (newExercise.type === 'cardio' ? 300 : undefined),
        distance: lastSet?.distance || (newExercise.type === 'cardio' ? 0 : undefined),
        calories: lastSet?.calories || 0
      };

      setNewExercise(prev => ({
        ...prev,
        sets: [...prev.sets, newSet]
      }));
    }
  };

  const removeSet = (exerciseIndex: number, setIndex: number) => {
    const exercise = formData.exercises[exerciseIndex];
    handleExerciseChange(exerciseIndex, 'sets', exercise.sets.filter((_, i) => i !== setIndex));
  };

  const removeSetFromNew = (setIndex: number) => {
    setNewExercise(prev => ({
      ...prev,
      sets: prev.sets.filter((_, i) => i !== setIndex)
    }));
  };

  const calculateWorkoutStats = () => {
    let totalDuration = 0;
    let totalCalories = 0;

    formData.exercises.forEach(exercise => {
      exercise.sets.forEach(set => {
        if (set.duration) totalDuration += set.duration;
        if (set.calories) totalCalories += set.calories;
      });
    });

    return { totalDuration, totalCalories };
  };

  const handleSave = () => {
    const { totalDuration, totalCalories } = calculateWorkoutStats();
    
    const workoutToSave: StoredWorkout = {
      id: formData.id,
      name: formData.name || 'Untitled Workout',
      type: formData.type,
      date: formData.date,
      exercises: formData.exercises.map(ex => ({
        id: ex.id,
        name: ex.name,
        type: ex.type,
        category: ex.category,
        sets: ex.sets.map(set => ({
          id: set.id,
          reps: set.reps,
          weight: set.weight,
          duration: set.duration,
          distance: set.distance,
          calories: set.calories,
          completed: set.completed,
          notes: set.notes
        })),
        notes: ex.notes,
        restTime: ex.restTime
      })),
      duration: formData.duration || totalDuration,
      calories: formData.calories || totalCalories,
      notes: formData.notes,
      completed: !isTemplate,
      isTemplate: formData.isTemplate
    };

    if (isTemplate) {
      storage.saveWorkoutTemplate(workoutToSave);
    } else {
      storage.saveWorkout(workoutToSave);
    }

    if (onSave) {
      onSave(workoutToSave);
    }
  };

  const getExerciseIcon = (type: string) => {
    switch (type) {
      case 'strength': return Dumbbell;
      case 'cardio': return Heart;
      case 'flexibility': return Activity;
      default: return Target;
    }
  };

  const renderSetInputs = (set: SetFormData, setIndex: number, exerciseType: string, isNewExercise: boolean = false) => {
    const handleSetInputChange = (field: keyof SetFormData, value: any) => {
      if (isNewExercise) {
        setNewExercise(prev => ({
          ...prev,
          sets: prev.sets.map((s, i) => 
            i === setIndex ? { ...s, [field]: value } : s
          )
        }));
      }
    };

    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 border rounded-lg">
        <div className="flex items-center space-x-2">
          <Checkbox
            checked={set.completed}
            onCheckedChange={(checked) => 
              isNewExercise 
                ? handleSetInputChange('completed', checked)
                : null
            }
          />
          <Label className="text-sm">Set {setIndex + 1}</Label>
        </div>

        {exerciseType === 'strength' && (
          <>
            <div>
              <Label className="text-xs text-muted-foreground">Reps</Label>
              <Input
                type="number"
                value={set.reps || ''}
                onChange={(e) => 
                  isNewExercise 
                    ? handleSetInputChange('reps', parseInt(e.target.value) || 0)
                    : null
                }
                placeholder="0"
                className="h-8"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Weight (lbs)</Label>
              <Input
                type="number"
                value={set.weight || ''}
                onChange={(e) => 
                  isNewExercise 
                    ? handleSetInputChange('weight', parseFloat(e.target.value) || 0)
                    : null
                }
                placeholder="0"
                className="h-8"
              />
            </div>
          </>
        )}

        {exerciseType === 'cardio' && (
          <>
            <div>
              <Label className="text-xs text-muted-foreground">Duration (min)</Label>
              <Input
                type="number"
                value={set.duration ? Math.round(set.duration / 60) : ''}
                onChange={(e) => 
                  isNewExercise 
                    ? handleSetInputChange('duration', (parseInt(e.target.value) || 0) * 60)
                    : null
                }
                placeholder="0"
                className="h-8"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Distance</Label>
              <Input
                type="number"
                value={set.distance || ''}
                onChange={(e) => 
                  isNewExercise 
                    ? handleSetInputChange('distance', parseFloat(e.target.value) || 0)
                    : null
                }
                placeholder="0"
                className="h-8"
              />
            </div>
          </>
        )}

        {exerciseType === 'flexibility' && (
          <div>
            <Label className="text-xs text-muted-foreground">Duration (min)</Label>
            <Input
              type="number"
              value={set.duration ? Math.round(set.duration / 60) : ''}
              onChange={(e) => 
                isNewExercise 
                  ? handleSetInputChange('duration', (parseInt(e.target.value) || 0) * 60)
                  : null
              }
              placeholder="0"
              className="h-8"
            />
          </div>
        )}

        <div className="flex items-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => isNewExercise ? removeSetFromNew(setIndex) : null}
            className="h-8"
          >
            <Minus className="h-3 w-3" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            {isTemplate ? 'Workout Template' : 'Workout Details'}
          </CardTitle>
          <CardDescription>
            {isTemplate ? 'Create a reusable workout template' : 'Plan and track your workout'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="workout-name">Workout Name</Label>
              <Input
                id="workout-name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter workout name"
              />
            </div>
            <div>
              <Label htmlFor="workout-type">Workout Type</Label>
              <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select workout type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="strength">Strength Training</SelectItem>
                  <SelectItem value="cardio">Cardio</SelectItem>
                  <SelectItem value="flexibility">Flexibility</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {!isTemplate && (
            <div>
              <Label htmlFor="workout-date">Date</Label>
              <Input
                id="workout-date"
                type="date"
                value={formData.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
              />
            </div>
          )}

          <div>
            <Label htmlFor="workout-notes">Notes</Label>
            <Textarea
              id="workout-notes"
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              placeholder="Add any notes about this workout..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Dumbbell className="h-5 w-5" />
                Exercises
              </CardTitle>
              <CardDescription>
                Add exercises to your workout
              </CardDescription>
            </div>
            <Dialog open={isExerciseDialogOpen} onOpenChange={setIsExerciseDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Exercise
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingExerciseIndex !== null ? 'Edit Exercise' : 'Add Exercise'}
                  </DialogTitle>
                  <DialogDescription>
                    Configure your exercise details and sets
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="exercise-name">Exercise Name</Label>
                      <Input
                        id="exercise-name"
                        value={newExercise.name}
                        onChange={(e) => setNewExercise(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter exercise name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="exercise-type">Exercise Type</Label>
                      <Select 
                        value={newExercise.type} 
                        onValueChange={(value: 'strength' | 'cardio' | 'flexibility') => 
                          setNewExercise(prev => ({ ...prev, type: value, category: '' }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {EXERCISE_TYPES.map(type => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="exercise-category">Category</Label>
                    <Select 
                      value={newExercise.category} 
                      onValueChange={(value) => setNewExercise(prev => ({ ...prev, category: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXERCISE_CATEGORIES[newExercise.type]?.map(category => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {newExercise.category && COMMON_EXERCISES[newExercise.type]?.[newExercise.category] && (
                    <div>
                      <Label>Common Exercises</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {COMMON_EXERCISES[newExercise.type][newExercise.category].map(exercise => (
                          <Badge
                            key={exercise}
                            variant="outline"
                            className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                            onClick={() => setNewExercise(prev => ({ ...prev, name: exercise }))}
                          >
                            {exercise}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="rest-time">Rest Time (seconds)</Label>
                      <Input
                        id="rest-time"
                        type="number"
                        value={newExercise.restTime || ''}
                        onChange={(e) => setNewExercise(prev => ({ 
                          ...prev, 
                          restTime: parseInt(e.target.value) || 60 
                        }))}
                        placeholder="60"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="exercise-notes">Exercise Notes</Label>
                    <Textarea
                      id="exercise-notes"
                      value={newExercise.notes || ''}
                      onChange={(e) => setNewExercise(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Add notes about this exercise..."
                      rows={2}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <Label>Sets</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addSet()}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Set
                      </Button>
                    </div>
                    
                    <div className="space-y-2">
                      {newExercise.sets.map((set, setIndex) => (
                        <div key={set.id}>
                          {renderSetInputs(set, setIndex, newExercise.type, true)}
                        </div>
                      ))}
                      
                      {newExercise.sets.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                          <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>No sets added yet</p>
                          <p className="text-sm">Click "Add Set" to get started</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsExerciseDialogOpen(false);
                        setEditingExerciseIndex(null);
                        setNewExercise({
                          id: generateId(),
                          name: '',
                          type: 'strength',
                          category: '',
                          sets: [],
                          restTime: 60
                        });
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={addExercise}
                      disabled={!newExercise.name || newExercise.sets.length === 0}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {editingExerciseIndex !== null ? 'Update Exercise' : 'Add Exercise'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {formData.exercises.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Dumbbell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No exercises added</h3>
              <p className="mb-4">Start building your workout by adding exercises</p>
              <Button onClick={() => setIsExerciseDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Exercise
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {formData.exercises.map((exercise, exerciseIndex) => {
                const ExerciseIcon = getExerciseIcon(exercise.type);
                return (
                  <Card key={exercise.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <ExerciseIcon className="h-5 w-5" />
                          <div>
                            <h4 className="font-medium">{exercise.name}</h4>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Badge variant="outline" className="text-xs">
                                {exercise.type}
                              </Badge>
                              {exercise.category && (
                                <Badge variant="outline" className="text-xs">
                                  {exercise.category}
                                </Badge>
                              )}
                              {exercise.restTime && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {exercise.restTime}s rest
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => editExercise(exerciseIndex)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeExercise(exerciseIndex)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {exercise.sets.map((set, setIndex) => (
                          <div key={set.id} className="grid grid-cols-2 md:grid-cols-5 gap-2 p-3 border rounded-lg">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                checked={set.completed}
                                onCheckedChange={(checked) => 
                                  handleSetChange(exerciseIndex, setIndex, 'completed', checked)
                                }
                              />
                              <Label className="text-sm">Set {setIndex + 1}</Label>
                            </div>

                            {exercise.type === 'strength' && (
                              <>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Reps</Label>
                                  <Input
                                    type="number"
                                    value={set.reps || ''}
                                    onChange={(e) => 
                                      handleSetChange(exerciseIndex, setIndex, 'reps', parseInt(e.target.value) || 0)
                                    }
                                    placeholder="0"
                                    className="h-8"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Weight (lbs)</Label>
                                  <Input
                                    type="number"
                                    value={set.weight || ''}
                                    onChange={(e) => 
                                      handleSetChange(exerciseIndex, setIndex, 'weight', parseFloat(e.target.value) || 0)
                                    }
                                    placeholder="0"
                                    className="h-8"
                                  />
                                </div>
                              </>
                            )}

                            {exercise.type === 'cardio' && (
                              <>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Duration (min)</Label>
                                  <Input
                                    type="number"
                                    value={set.duration ? Math.round(set.duration / 60) : ''}
                                    onChange={(e) => 
                                      handleSetChange(exerciseIndex, setIndex, 'duration', (parseInt(e.target.value) || 0) * 60)
                                    }
                                    placeholder="0"
                                    className="h-8"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Distance</Label>
                                  <Input
                                    type="number"
                                    value={set.distance || ''}
                                    onChange={(e) => 
                                      handleSetChange(exerciseIndex, setIndex, 'distance', parseFloat(e.target.value) || 0)
                                    }
                                    placeholder="0"
                                    className="h-8"
                                  />
                                </div>
                              </>
                            )}

                            {exercise.type === 'flexibility' && (
                              <div>
                                <Label className="text-xs text-muted-foreground">Duration (min)</Label>
                                <Input
                                  type="number"
                                  value={set.duration ? Math.round(set.duration / 60) : ''}
                                  onChange={(e) => 
                                    handleSetChange(exerciseIndex, setIndex, 'duration', (parseInt(e.target.value) || 0) * 60)
                                  }
                                  placeholder="0"
                                  className="h-8"
                                />
                              </div>
                            )}

                            <div className="flex items-end gap-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => addSet(exerciseIndex)}
                                className="h-8"
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => removeSet(exerciseIndex, setIndex)}
                                className="h-8"
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                        
                        {exercise.sets.length === 0 && (
                          <div className="text-center py-4 text-muted-foreground">
                            <p className="text-sm">No sets added</p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => addSet(exerciseIndex)}
                              className="mt-2"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Add Set
                            </Button>
                          </div>
                        )}
                      </div>

                      {exercise.notes && (
                        <div className="mt-3 p-2 bg-muted rounded-md">
                          <p className="text-sm text-muted-foreground">{exercise.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        )}
        <Button 
          type="button" 
          onClick={handleSave}
          disabled={!formData.name || formData.exercises.length === 0}
        >
          <Save className="h-4 w-4 mr-2" />
          {isTemplate ? 'Save Template' : 'Save Workout'}
        </Button>
      </div>
    </div>
  );
}