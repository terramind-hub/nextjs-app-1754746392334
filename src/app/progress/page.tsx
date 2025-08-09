import type { Metadata } from 'next';
import ProgressCharts from '@/components/ProgressCharts';

export const metadata: Metadata = {
  title: 'Progress - Fitness Tracker',
  description: 'Track your fitness progress with detailed charts and analytics',
};

export default function ProgressPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Progress Tracking</h1>
        <p className="text-muted-foreground mt-2">
          Visualize your fitness journey with comprehensive charts and analytics
        </p>
      </div>
      
      <ProgressCharts />
    </div>
  );
}