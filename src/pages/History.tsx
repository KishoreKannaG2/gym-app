import React from 'react';
import { WorkoutHistory } from '../components/WorkoutHistory';

export const History: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Workout History</h1>
        <p className="text-gray-500 dark:text-gray-400">View and manage all your past workouts</p>
      </div>

      <WorkoutHistory />
    </div>
  );
};