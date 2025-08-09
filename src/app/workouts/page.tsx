import type { Metadata } from 'next'
import WorkoutTracker from '@/components/WorkoutTracker'

export const metadata: Metadata = {
  title: 'Workouts - Fitness Tracker',
  description: 'Track your workouts, log exercises, and monitor your fitness progress',
}

export default function WorkoutsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Workouts</h1>
        <p className="text-muted-foreground mt-2">
          Track your workouts, log exercises, and build your fitness routine
        </p>
      </div>
      
      <WorkoutTracker />
    </div>
  )
}