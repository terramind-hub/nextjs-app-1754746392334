import type { Metadata } from 'next'
import Dashboard from '@/components/Dashboard'

export const metadata: Metadata = {
  title: 'Fitness Tracker - Dashboard',
  description: 'Track your fitness journey with comprehensive workout logging, progress monitoring, and goal achievement.',
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2">
            Fitness Tracker
          </h1>
          <p className="text-xl text-muted-foreground">
            Your personal fitness journey starts here
          </p>
        </div>
        
        <Dashboard />
      </div>
    </main>
  )
}