import type { Metadata } from 'next'
import GoalManager from '@/components/GoalManager'

export const metadata: Metadata = {
  title: 'Goals - Fitness Tracker',
  description: 'Set and track your fitness goals',
}

export default function GoalsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Goals</h1>
        <p className="text-muted-foreground mt-2">
          Set, track, and achieve your fitness goals
        </p>
      </div>
      <GoalManager />
    </div>
  )
}