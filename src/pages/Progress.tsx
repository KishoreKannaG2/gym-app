import React from 'react';
import { ProgressCharts } from '../components/ProgressCharts';

export const Progress: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Progress & Analytics</h1>
        <p className="text-gray-500 dark:text-gray-400">Track your strength gains and training patterns</p>
      </div>

      <ProgressCharts />
    </div>
  );
};