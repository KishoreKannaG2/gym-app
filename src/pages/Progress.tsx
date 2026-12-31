import React from 'react';
import { ProgressCharts } from '../components/ProgressCharts';

export const Progress: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="sl-page-banner sl-reticle">
        <p className="sl-eyebrow">// Analytics</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Progress &amp; Metrics</h1>
        <p className="sl-banner-copy mt-0.5 text-sm">Track strength progression curves, volume milestones, and overload targets.</p>
      </div>

      <ProgressCharts />
    </div>
  );
};