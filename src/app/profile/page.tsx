'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { User, Edit, Save, X, Camera, Settings, Target, Activity, Calendar, Trophy, Heart, Dumbbell, Flame, Clock, Mail, Phone, MapPin, Cake, Ruler, Weight, Eye, EyeOff } from 'lucide-react';
import { storage, StoredProfile, StoredSettings } from '@/lib/storage';
import { formatDate, formatHeight, formatWeight, calculateBMI, getBMICategory, isValidEmail, capitalizeWords } from '@/lib/utils';

interface ProfileFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  height: number;
  weight: number;
  activityLevel: string;
  fitnessGoals: string[];
  bio: string;
  location: string;
  emergencyContact: string;
  emergencyPhone: string;
  medicalConditions: string;
  allergies: string;
}

interface SettingsFormData {
  units: 'metric' | 'imperial';
  theme: 'light' | 'dark' | 'system';
  notifications: {
    workoutReminders: boolean;
    goalDeadlines: boolean;
    achievements: boolean;
    weeklyReports: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'friends' | 'private';
    shareWorkouts: boolean;
    shareProgress: boolean;
  };
  preferences: {
    defaultWorkoutDuration: number;
    restTimerSound: boolean;
    autoStartTimer: boolean;
    showCalories: boolean;
  };
}

interface ProfileStats {
  totalWorkouts: number;
  totalDuration: number;
  totalCalories: number;
  currentStreak: number;
  longestStreak: number;
  favoriteExercise: string;
  averageWorkoutDuration: number;
  goalsCompleted: number;
  activeGoals: number;
  joinDate: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<StoredProfile | null>(null);
  const [settings, setSettings] = useState<StoredSettings | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileFormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    height: 0,
    weight: 0,
    activityLevel: '',
    fitnessGoals: [],
    bio: '',
    location: '',
    emergencyContact: '',
    emergencyPhone: '',
    medicalConditions: '',
    allergies: ''
  });
  const [settingsForm, setSettingsForm] = useState<SettingsFormData>({
    units: 'metric',
    theme: 'system',
    notifications: {
      workoutReminders: true,
      goalDeadlines: true,
      achievements: true,
      weeklyReports: false
    },
    privacy: {
      profileVisibility: 'private',
      shareWorkouts: false,
      shareProgress: false
    },
    preferences: {
      defaultWorkoutDuration: 60,
      restTimerSound: true,
      autoStartTimer: false,
      showCalories: true
    }
  });

  const FITNESS_GOALS = [
    'Weight Loss',
    'Muscle Gain',
    'Strength Building',
    'Endurance',
    'Flexibility',
    'General Fitness',
    'Athletic Performance',
    'Rehabilitation',
    'Stress Relief',
    'Better Sleep'
  ];

  const ACTIVITY_LEVELS = [
    { value: 'sedentary', label: 'Sedentary (little or no exercise)' },
    { value: 'lightly_active', label: 'Lightly Active (light exercise 1-3 days/week)' },
    { value: 'moderately_active', label: 'Moderately Active (moderate exercise 3-5 days/week)' },
    { value: 'very_active', label: 'Very Active (hard exercise 6-7 days/week)' },
    { value: 'extremely_active', label: 'Extremely Active (very hard exercise, physical job)' }
  ];

  useEffect(() => {
    loadProfileData();
    calculateProfileStats();
  }, []);

  const loadProfileData = () => {
    const storedProfile = storage.getProfile();
    const storedSettings = storage.getSettings();
    
    if (storedProfile) {
      setProfile(storedProfile);
      setProfileForm({
        firstName: storedProfile.firstName || '',
        lastName: storedProfile.lastName || '',
        email: storedProfile.email || '',
        phone: storedProfile.phone || '',
        dateOfBirth: storedProfile.dateOfBirth || '',
        gender: storedProfile.gender || '',
        height: storedProfile.height || 0,
        weight: storedProfile.weight || 0,
        activityLevel: storedProfile.activityLevel || '',
        fitnessGoals: storedProfile.fitnessGoals || [],
        bio: storedProfile.bio || '',
        location: storedProfile.location || '',
        emergencyContact: storedProfile.emergencyContact || '',
        emergencyPhone: storedProfile.emergencyPhone || '',
        medicalConditions: storedProfile.medicalConditions || '',
        allergies: storedProfile.allergies || ''
      });
    }

    if (storedSettings) {
      setSettings(storedSettings);
      setSettingsForm(storedSettings);
    }
  };

  const calculateProfileStats = () => {
    const workouts = storage.getWorkouts();
    const goals = storage.getGoals();
    const profile = storage.getProfile();

    if (!workouts.length) {
      setStats({
        totalWorkouts: 0,
        totalDuration: 0,
        totalCalories: 0,
        currentStreak: 0,
        longestStreak: 0,
        favoriteExercise: 'None',
        averageWorkoutDuration: 0,
        goalsCompleted: 0,
        activeGoals: 0,
        joinDate: profile?.createdAt ? formatDate(new Date(profile.createdAt)) : 'Unknown'
      });
      return;
    }

    const totalWorkouts = workouts.length;
    const totalDuration = workouts.reduce((sum, w) => sum + (w.duration || 0), 0);
    const totalCalories = workouts.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0);
    const averageWorkoutDuration = totalDuration / totalWorkouts;

    // Calculate streaks
    const workoutDates = workouts
      .map(w => new Date(w.date).toDateString())
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();

    for (let i = 0; i < workoutDates.length; i++) {
      const checkDate = workoutDates[i];
      if (i === 0 && (checkDate === today || checkDate === yesterday)) {
        currentStreak = 1;
        tempStreak = 1;
      } else if (i > 0) {
        const prevDate = new Date(workoutDates[i - 1]);
        const currDate = new Date(checkDate);
        const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / (24 * 60 * 60 * 1000));
        
        if (diffDays === 1) {
          tempStreak++;
          if (i === 1) currentStreak = tempStreak;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
          if (i === 1) currentStreak = 0;
        }
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);

    // Find favorite exercise
    const exerciseCount: { [key: string]: number } = {};
    workouts.forEach(workout => {
      workout.exercises.forEach(exercise => {
        exerciseCount[exercise.name] = (exerciseCount[exercise.name] || 0) + 1;
      });
    });
    
    const favoriteExercise = Object.keys(exerciseCount).length > 0
      ? Object.entries(exerciseCount).sort(([,a], [,b]) => b - a)[0][0]
      : 'None';

    // Goal stats
    const completedGoals = goals.filter(g => g.completed).length;
    const activeGoals = goals.filter(g => !g.completed).length;

    setStats({
      totalWorkouts,
      totalDuration,
      totalCalories,
      currentStreak,
      longestStreak,
      favoriteExercise,
      averageWorkoutDuration,
      goalsCompleted: completedGoals,
      activeGoals,
      joinDate: profile?.createdAt ? formatDate(new Date(profile.createdAt)) : 'Unknown'
    });
  };

  const handleProfileInputChange = (field: keyof ProfileFormData, value: any) => {
    setProfileForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSettingsInputChange = (section: keyof SettingsFormData, field: string, value: any) => {
    setSettingsForm(prev => ({
      ...prev,
      [section]: typeof prev[section] === 'object' && prev[section] !== null
        ? { ...prev[section], [field]: value }
        : value
    }));
  };

  const handleGoalToggle = (goal: string) => {
    setProfileForm(prev => ({
      ...prev,
      fitnessGoals: prev.fitnessGoals.includes(goal)
        ? prev.fitnessGoals.filter(g => g !== goal)
        : [...prev.fitnessGoals, goal]
    }));
  };

  const handleSaveProfile = () => {
    if (!isValidEmail(profileForm.email)) {
      alert('Please enter a valid email address');
      return;
    }

    const updatedProfile: StoredProfile = {
      ...profileForm,
      updatedAt: new Date().toISOString()
    };

    storage.saveProfile(updatedProfile);
    setProfile(updatedProfile);
    setIsEditing(false);
    calculateProfileStats();
  };

  const handleSaveSettings = () => {
    storage.saveSettings(settingsForm);
    setSettings(settingsForm);
  };

  const handleCancelEdit = () => {
    loadProfileData();
    setIsEditing(false);
  };

  const getBMIInfo = () => {
    if (!profile?.height || !profile?.weight) return null;
    const bmi = calculateBMI(profile.weight, profile.height);
    const category = getBMICategory(bmi);
    return { bmi, category };
  };

  const getAge = () => {
    if (!profile?.dateOfBirth) return null;
    const today = new Date();
    const birthDate = new Date(profile.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const bmiInfo = getBMIInfo();
  const age = getAge();

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
            {profile?.firstName ? profile.firstName[0].toUpperCase() : <User className="w-8 h-8" />}
          </div>
          <div>
            <h1 className="text-3xl font-bold">
              {profile?.firstName && profile?.lastName 
                ? `${profile.firstName} ${profile.lastName}`
                : 'Your Profile'
              }
            </h1>
            <p className="text-muted-foreground">
              {profile?.bio || 'Manage your profile and settings'}
            </p>
          </div>
        </div>
        <Button
          onClick={() => setIsEditing(!isEditing)}
          variant={isEditing ? "outline" : "default"}
        >
          {isEditing ? (
            <>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </>
          ) : (
            <>
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </>
          )}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="health">Health Info</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Basic Information
                </CardTitle>
                <CardDescription>
                  Your personal details and contact information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    {isEditing ? (
                      <Input
                        id="firstName"
                        value={profileForm.firstName}
                        onChange={(e) => handleProfileInputChange('firstName', e.target.value)}
                        placeholder="Enter first name"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1">
                        {profile?.firstName || 'Not set'}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    {isEditing ? (
                      <Input
                        id="lastName"
                        value={profileForm.lastName}
                        onChange={(e) => handleProfileInputChange('lastName', e.target.value)}
                        placeholder="Enter last name"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1">
                        {profile?.lastName || 'Not set'}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Email</Label>
                  {isEditing ? (
                    <Input
                      id="email"
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => handleProfileInputChange('email', e.target.value)}
                      placeholder="Enter email address"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      {profile?.email || 'Not set'}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="phone">Phone</Label>
                  {isEditing ? (
                    <Input
                      id="phone"
                      value={profileForm.phone}
                      onChange={(e) => handleProfileInputChange('phone', e.target.value)}
                      placeholder="Enter phone number"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      {profile?.phone || 'Not set'}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="location">Location</Label>
                  {isEditing ? (
                    <Input
                      id="location"
                      value={profileForm.location}
                      onChange={(e) => handleProfileInputChange('location', e.target.value)}
                      placeholder="Enter your location"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      {profile?.location || 'Not set'}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="bio">Bio</Label>
                  {isEditing ? (
                    <Textarea
                      id="bio"
                      value={profileForm.bio}
                      onChange={(e) => handleProfileInputChange('bio', e.target.value)}
                      placeholder="Tell us about yourself..."
                      rows={3}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">
                      {profile?.bio || 'No bio added'}
                    </p>
                  )}
                </div>

                {isEditing && (
                  <div className="flex gap-2 pt-4">
                    <Button onClick={handleSaveProfile}>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </Button>
                    <Button variant="outline" onClick={handleCancelEdit}>
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Personal Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Personal Details
                </CardTitle>
                <CardDescription>
                  Physical characteristics and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  {isEditing ? (
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={profileForm.dateOfBirth}
                      onChange={(e) => handleProfileInputChange('dateOfBirth', e.target.value)}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                      <Cake className="w-4 h-4" />
                      {profile?.dateOfBirth ? formatDate(new Date(profile.dateOfBirth)) : 'Not set'}
                      {age && <Badge variant="secondary">{age} years old</Badge>}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="gender">Gender</Label>
                  {isEditing ? (
                    <Select
                      value={profileForm.gender}
                      onValueChange={(value) => handleProfileInputChange('gender', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                        <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">
                      {profile?.gender ? capitalizeWords(profile.gender.replace('_', ' ')) : 'Not set'}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="height">Height (cm)</Label>
                    {isEditing ? (
                      <Input
                        id="height"
                        type="number"
                        value={profileForm.height || ''}
                        onChange={(e) => handleProfileInputChange('height', parseFloat(e.target.value) || 0)}
                        placeholder="Enter height"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                        <Ruler className="w-4 h-4" />
                        {profile?.height ? formatHeight(profile.height) : 'Not set'}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="weight">Weight (kg)</Label>
                    {isEditing ? (
                      <Input
                        id="weight"
                        type="number"
                        value={profileForm.weight || ''}
                        onChange={(e) => handleProfileInputChange('weight', parseFloat(e.target.value) || 0)}
                        placeholder="Enter weight"
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                        <Weight className="w-4 h-4" />
                        {profile?.weight ? formatWeight(profile.weight) : 'Not set'}
                      </p>
                    )}
                  </div>
                </div>

                {bmiInfo && (
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">BMI</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{bmiInfo.bmi.toFixed(1)}</span>
                        <Badge variant={
                          bmiInfo.category === 'Normal weight' ? 'default' :
                          bmiInfo.category === 'Overweight' ? 'secondary' : 'destructive'
                        }>
                          {bmiInfo.category}
                        </Badge>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="activityLevel">Activity Level</Label>
                  {isEditing ? (
                    <Select
                      value={profileForm.activityLevel}
                      onValueChange={(value) => handleProfileInputChange('activityLevel', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select activity level" />
                      </SelectTrigger>
                      <SelectContent>
                        {ACTIVITY_LEVELS.map((level) => (
                          <SelectItem key={level.value} value={level.value}>
                            {level.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      {profile?.activityLevel 
                        ? ACTIVITY_LEVELS.find(l => l.value === profile.activityLevel)?.label || profile.activityLevel
                        : 'Not set'
                      }
                    </p>
                  )}
                </div>

                <div>
                  <Label>Fitness Goals</Label>
                  {isEditing ? (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {FITNESS_GOALS.map((goal) => (
                        <div key={goal} className="flex items-center space-x-2">
                          <Checkbox
                            id={goal}
                            checked={profileForm.fitnessGoals.includes(goal)}
                            onCheckedChange={() => handleGoalToggle(goal)}
                          />
                          <Label htmlFor={goal} className="text-sm">
                            {goal}
                          </Label>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {profile?.fitnessGoals?.length ? (
                        profile.fitnessGoals.map((goal) => (
                          <Badge key={goal} variant="secondary">
                            {goal}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">No goals set</p>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="stats" className="space-y-6">
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
                  <Dumbbell className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalWorkouts}</div>
                  <p className="text-xs text-muted-foreground">
                    Since {stats.joinDate}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{Math.round(stats.totalDuration / 60)}h</div>
                  <p className="text-xs text-muted-foreground">
                    {formatDuration(stats.totalDuration)} total
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Calories Burned</CardTitle>
                  <Flame className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalCalories.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    Total calories burned
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
                  <Trophy className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.currentStreak}</div>
                  <p className="text-xs text-muted-foreground">
                    Days in a row
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Longest Streak</CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.longestStreak}</div>
                  <p className="text-xs text-muted-foreground">
                    Personal best
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average Duration</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{Math.round(stats.averageWorkoutDuration)}m</div>
                  <p className="text-xs text-muted-foreground">
                    Per workout
                  </p>
                </CardContent>
              </Card>

              <Card className="md:col-span-2 lg:col-span-3">
                <CardHeader>
                  <CardTitle>Additional Stats</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-lg font-semibold">{stats.favoriteExercise}</div>
                      <p className="text-sm text-muted-foreground">Favorite Exercise</p>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold">{stats.goalsCompleted}</div>
                      <p className="text-sm text-muted-foreground">Goals Completed</p>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold">{stats.activeGoals}</div>
                      <p className="text-sm text-muted-foreground">Active Goals</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* General Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  General Settings
                </CardTitle>
                <CardDescription>
                  App preferences and display options
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="units">Units</Label>
                  <Select
                    value={settingsForm.units}
                    onValueChange={(value: 'metric' | 'imperial') => 
                      handleSettingsInputChange('units', '', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="metric">Metric (kg, cm)</SelectItem>
                      <SelectItem value="imperial">Imperial (lbs, ft)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="theme">Theme</Label>
                  <Select
                    value={settingsForm.theme}
                    onValueChange={(value: 'light' | 'dark' | 'system') => 
                      handleSettingsInputChange('theme', '', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="defaultDuration">Default Workout Duration (minutes)</Label>
                  <Input
                    id="defaultDuration"
                    type="number"
                    value={settingsForm.preferences.defaultWorkoutDuration}
                    onChange={(e) => 
                      handleSettingsInputChange('preferences', 'defaultWorkoutDuration', parseInt(e.target.value) || 60)
                    }
                    min="15"
                    max="300"
                  />
                </div>

                <div className="space-y-3">
                  <Label>Workout Preferences</Label>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="restTimerSound"
                        checked={settingsForm.preferences.restTimerSound}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('preferences', 'restTimerSound', checked)
                        }
                      />
                      <Label htmlFor="restTimerSound">Rest timer sound</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="autoStartTimer"
                        checked={settingsForm.preferences.autoStartTimer}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('preferences', 'autoStartTimer', checked)
                        }
                      />
                      <Label htmlFor="autoStartTimer">Auto-start rest timer</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="showCalories"
                        checked={settingsForm.preferences.showCalories}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('preferences', 'showCalories', checked)
                        }
                      />
                      <Label htmlFor="showCalories">Show calorie estimates</Label>
                    </div>
                  </div>
                </div>

                <Button onClick={handleSaveSettings} className="w-full">
                  <Save className="w-4 h-4 mr-2" />
                  Save Settings
                </Button>
              </CardContent>
            </Card>

            {/* Notifications & Privacy */}
            <Card>
              <CardHeader>
                <CardTitle>Notifications & Privacy</CardTitle>
                <CardDescription>
                  Control your notifications and privacy settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label className="text-base font-medium">Notifications</Label>
                  <div className="space-y-3 mt-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="workoutReminders"
                        checked={settingsForm.notifications.workoutReminders}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('notifications', 'workoutReminders', checked)
                        }
                      />
                      <Label htmlFor="workoutReminders">Workout reminders</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="goalDeadlines"
                        checked={settingsForm.notifications.goalDeadlines}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('notifications', 'goalDeadlines', checked)
                        }
                      />
                      <Label htmlFor="goalDeadlines">Goal deadline alerts</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="achievements"
                        checked={settingsForm.notifications.achievements}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('notifications', 'achievements', checked)
                        }
                      />
                      <Label htmlFor="achievements">Achievement notifications</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="weeklyReports"
                        checked={settingsForm.notifications.weeklyReports}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('notifications', 'weeklyReports', checked)
                        }
                      />
                      <Label htmlFor="weeklyReports">Weekly progress reports</Label>
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-base font-medium">Privacy</Label>
                  <div className="space-y-3 mt-3">
                    <div>
                      <Label htmlFor="profileVisibility">Profile Visibility</Label>
                      <Select
                        value={settingsForm.privacy.profileVisibility}
                        onValueChange={(value: 'public' | 'friends' | 'private') => 
                          handleSettingsInputChange('privacy', 'profileVisibility', value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">Public</SelectItem>
                          <SelectItem value="friends">Friends Only</SelectItem>
                          <SelectItem value="private">Private</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="shareWorkouts"
                        checked={settingsForm.privacy.shareWorkouts}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('privacy', 'shareWorkouts', checked)
                        }
                      />
                      <Label htmlFor="shareWorkouts">Share workout data</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="shareProgress"
                        checked={settingsForm.privacy.shareProgress}
                        onCheckedChange={(checked) => 
                          handleSettingsInputChange('privacy', 'shareProgress', checked)
                        }
                      />
                      <Label htmlFor="shareProgress">Share progress data</Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="health" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Emergency Contact */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5" />
                  Emergency Contact
                </CardTitle>
                <CardDescription>
                  Important contact information for emergencies
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="emergencyContact">Emergency Contact Name</Label>
                  {isEditing ? (
                    <Input
                      id="emergencyContact"
                      value={profileForm.emergencyContact}
                      onChange={(e) => handleProfileInputChange('emergencyContact', e.target.value)}
                      placeholder="Enter emergency contact name"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">
                      {profile?.emergencyContact || 'Not set'}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="emergencyPhone">Emergency Contact Phone</Label>
                  {isEditing ? (
                    <Input
                      id="emergencyPhone"
                      value={profileForm.emergencyPhone}
                      onChange={(e) => handleProfileInputChange('emergencyPhone', e.target.value)}
                      placeholder="Enter emergency contact phone"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">
                      {profile?.emergencyPhone || 'Not set'}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Medical Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Medical Information
                </CardTitle>
                <CardDescription>
                  Health conditions and allergies to be aware of
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="medicalConditions">Medical Conditions</Label>
                  {isEditing ? (
                    <Textarea
                      id="medicalConditions"
                      value={profileForm.medicalConditions}
                      onChange={(e) => handleProfileInputChange('medicalConditions', e.target.value)}
                      placeholder="List any medical conditions..."
                      rows={3}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">
                      {profile?.medicalConditions || 'None listed'}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="allergies">Allergies</Label>
                  {isEditing ? (
                    <Textarea
                      id="allergies"
                      value={profileForm.allergies}
                      onChange={(e) => handleProfileInputChange('allergies', e.target.value)}
                      placeholder="List any allergies..."
                      rows={3}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground mt-1">
                      {profile?.allergies || 'None listed'}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}