import React from 'react';
import { WorkoutHistory } from '../components/WorkoutHistory';

export const History: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--sl-border)] pb-4">
        <p className="sl-eyebrow">// Combat Logs</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sl-text)]">Workout History</h1>
        <p className="mt-0.5 text-sm text-[var(--sl-muted)]">Inspect and manage all recorded training sessions.</p>
      </div>

      <WorkoutHistory />
    </div>
  );
};