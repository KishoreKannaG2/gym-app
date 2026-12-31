import React, { useState } from 'react';
import {
  Scale,
  Moon,
  Sun,
  Monitor,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  User,
  Palette,
  CheckCircle2
} from 'lucide-react';
import { useGymStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button, Input, Select } from '../components/ui';
import { Modal } from '../components/ui/Modal';

export const Settings: React.FC = () => {
  const { settings, updateSettings, resetSettings, exportData, importData, clearAllData } = useGymStore();
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleImport = () => {
    if (importJson.trim()) {
      importData(importJson);
      setShowImportModal(false);
      setImportJson('');
    }
  };

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gym-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-[var(--sl-border)] pb-4">
        <p className="sl-eyebrow">// System Config</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--sl-text)]">Settings</h1>
        <p className="mt-0.5 text-sm text-[var(--sl-muted)]">Configure interface theme, units, goals, and local backups.</p>
      </div>

      {/* Appearance */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Appearance
          </CardTitle>
          <CardDescription>Customize how the app looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Theme</label>
            <div className="grid grid-cols-3 gap-3">
              {(['light', 'dark', 'system'] as const).map((theme) => (
                <Button
                  key={theme}
                  variant={settings.theme === theme ? 'primary' : 'outline'}
                  className="flex flex-col items-center gap-2 h-24"
                  onClick={() => updateSettings({ theme })}
                >
                  {theme === 'light' && <Sun className="w-6 h-6" />}
                  {theme === 'dark' && <Moon className="w-6 h-6" />}
                  {theme === 'system' && <Monitor className="w-6 h-6" />}
                  <span className="font-medium capitalize">{theme}</span>
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Units & Measurements */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scale className="w-5 h-5" />
            Units & Measurements
          </CardTitle>
          <CardDescription>Choose your preferred unit system</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Weight Unit</label>
              <Select
                value={settings.unitSystem}
                onChange={(e) => updateSettings({ unitSystem: e.target.value as 'metric' | 'imperial' })}
                options={[
                  { value: 'metric', label: 'Metric (kg)' },
                  { value: 'imperial', label: 'Imperial (lbs)' },
                ]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Body Weight Unit</label>
              <Select
                value={settings.bodyWeightUnit}
                onChange={(e) => updateSettings({ bodyWeightUnit: e.target.value as 'kg' | 'lbs' })}
                options={[
                  { value: 'kg', label: 'Kilograms (kg)' },
                  { value: 'lbs', label: 'Pounds (lbs)' },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Default Rest Time (seconds)</label>
            <Input
              type="number"
              min="15"
              max="600"
              step="15"
              value={settings.defaultRestTime}
              onChange={(e) => updateSettings({ defaultRestTime: parseInt(e.target.value) || 90 })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Goals */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Goals & Profile
          </CardTitle>
          <CardDescription>Set your fitness goals</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Weekly Gym Goal</label>
              <Input
                type="number"
                min="1"
                max="7"
                value={settings.weeklyGoal}
                onChange={(e) => updateSettings({ weeklyGoal: parseInt(e.target.value) || 4 })}
                helperText="Target gym days per week"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Current Body Weight</label>
              <Input
                type="number"
                min="30"
                max="300"
                step="0.1"
                value={settings.bodyWeight || ''}
                onChange={(e) => updateSettings({ bodyWeight: parseFloat(e.target.value) || undefined })}
                placeholder="Optional"
                helperText="For tracking body weight changes"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Data Management
          </CardTitle>
          <CardDescription>Backup, restore, or reset your data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={handleExport} icon={<Download className="w-4 h-4" />}>
              Export Data
            </Button>
            <Button variant="outline" onClick={() => setShowImportModal(true)} icon={<Upload className="w-4 h-4" />}>
              Import Data
            </Button>
          </div>

          <div className="pt-4 border-t border-[var(--sl-border)]">
            <Button variant="outline" onClick={() => setShowResetConfirm(true)} icon={<AlertTriangle className="w-4 h-4" />}>
              Reset Settings to Defaults
            </Button>
          </div>

          <div className="pt-4 border-t border-[var(--sl-border)]">
            <Button variant="danger" onClick={() => setShowClearConfirm(true)} icon={<Trash2 className="w-4 h-4" />}>
              Clear All Data
            </Button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              This will permanently delete all workouts, exercises, and settings. Cannot be undone.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            About
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
            <p><strong>Gym Tracker</strong> v1.0.0</p>
            <p>A local-first fitness tracking app built with Tauri, React, and TypeScript.</p>
            <p>Your data stays on your device. No cloud sync, no accounts required.</p>
            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
              <p className="font-medium">Features:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Workout logging with sets, reps, weight, RPE</li>
                <li>Progress tracking with charts and analytics</li>
                <li>Calendar view for gym attendance</li>
                <li>100+ built-in exercises</li>
                <li>Custom exercise creation</li>
                <li>Progressive overload tracking</li>
                <li>Data export/import (JSON)</li>
                <li>Dark/Light/System theme support</li>
                <li>Metric & Imperial units</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Import Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => { setShowImportModal(false); setImportJson(''); }}
        title="Import Data"
        description="Paste JSON data from a previous export"
        size="lg"
      >
        <div className="space-y-4">
          <textarea
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='Paste your exported JSON data here...'
            className="w-full h-64 p-4 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => { setShowImportModal(false); setImportJson(''); }}>
              Cancel
            </Button>
            <Button onClick={handleImport} disabled={!importJson.trim()}>
              Import
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reset Confirm Modal */}
      <Modal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        title="Reset Settings?"
        description="This will reset all settings to their default values. Your workouts and exercises will not be affected."
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowResetConfirm(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => { resetSettings(); setShowResetConfirm(false); }}>
            Reset Settings
          </Button>
        </div>
      </Modal>

      {/* Clear All Data Confirm Modal */}
      <Modal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="Clear All Data?"
        description="This will permanently delete ALL your workouts, custom exercises, gym days, and settings. This action CANNOT be undone."
      >
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowClearConfirm(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => { clearAllData(); setShowClearConfirm(false); }}>
            Delete Everything
          </Button>
        </div>
      </Modal>
    </div>
  );
};