import React from 'react';
import { WorkoutHistory } from '../components/WorkoutHistory';

export const History: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="sl-page-banner sl-reticle">
        <p className="sl-eyebrow">// Combat Logs</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Workout History</h1>
        <p className="sl-banner-copy mt-0.5 text-sm">Inspect, filter, and manage all recorded training sessions.</p>
      </div>

      <WorkoutHistory />
    </div>
  );
};