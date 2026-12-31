import React from 'react';
import { ProgressCharts } from '../components/ProgressCharts';

export const Progress: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--sl-border)] pb-4">
        <p className="sl-eyebrow">// Analytics</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sl-text)]">Progress &amp; Metrics</h1>
        <p className="mt-0.5 text-sm text-[var(--sl-muted)]">Track strength progression and training patterns.</p>
      </div>

      <ProgressCharts />
    </div>
  );
};