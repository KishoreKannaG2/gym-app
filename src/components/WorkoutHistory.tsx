import React, { useState, useMemo } from 'react';
import {
  Dumbbell,
  Clock,
  Zap,
  Trash2,
  Edit,
  Eye,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  Search
} from 'lucide-react';
import { cn, formatDate, formatDuration, sortWorkoutsByDate, groupWorkoutsByDate, getRelativeTime } from '../utils/helpers';
import { useGymStore } from '../store';
import { Card } from './ui/Card';
import { Button, Input, Select } from './ui';
import { Modal } from './ui/Modal';
import type { Workout } from '../types';

export const WorkoutHistory: React.FC = () => {
  const {
    workouts,
    deleteWorkout,
    exportData,
    importData,
    settings
  } = useGymStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'incomplete'>('all');
  const [expandedWorkouts, setExpandedWorkouts] = useState<Set<string>>(new Set());
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState('');

  const sortedWorkouts = useMemo(() => sortWorkoutsByDate(workouts), [workouts]);

  const filteredWorkouts = useMemo(() => {
    return sortedWorkouts.filter((workout) => {
      const matchesSearch = searchQuery === '' ||
        workout.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        workout.exercises.some((e) => e.name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = filterStatus === 'all' ||
        (filterStatus === 'completed' && workout.completed) ||
        (filterStatus === 'incomplete' && !workout.completed);

      return matchesSearch && matchesStatus;
    });
  }, [sortedWorkouts, searchQuery, filterStatus]);

  const groupedWorkouts = useMemo(() => groupWorkoutsByDate(filteredWorkouts), [filteredWorkouts]);

  const toggleExpanded = (workoutId: string) => {
    setExpandedWorkouts((prev) => {
      const next = new Set(prev);
      if (next.has(workoutId)) next.delete(workoutId);
      else next.add(workoutId);
      return next;
    });
  };

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gym-tracker-backup-${formatDate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    if (importJson.trim()) {
      importData(importJson);
      setShowImportModal(false);
      setImportJson('');
    }
  };

  const getWorkoutStats = (workout: Workout) => {
    const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
    const completedSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0);
    const totalVolume = workout.exercises.reduce((sum, ex) =>
      sum + ex.sets.filter((s) => s.completed).reduce((s, set) => s + set.weight * set.reps, 0), 0);
    const totalReps = workout.exercises.reduce((sum, ex) =>
      sum + ex.sets.filter((s) => s.completed).reduce((s, set) => s + set.reps, 0), 0);

    return { totalSets, completedSets, totalVolume, totalReps };
  };

  return (
    <div className="space-y-6">
      {/* Header with Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Workout History</h1>
          <p className="text-gray-500 dark:text-gray-400">
            {workouts.length} total workouts • {workouts.filter((w) => w.completed).length} completed
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} icon={<Download className="w-4 h-4" />}>
            Export
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowImportModal(true)} icon={<Upload className="w-4 h-4" />}>
            Import
          </Button>
        </div>
      </div>

      {/* Search & Filter */}
      <Card padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search workouts, exercises..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
            options={[
              { value: 'all', label: 'All Workouts' },
              { value: 'completed', label: 'Completed Only' },
              { value: 'incomplete', label: 'In Progress' },
            ]}
            className="w-48"
          />
        </div>
      </Card>

      {/* Workout List */}
      {filteredWorkouts.length === 0 ? (
        <Card padding="lg" className="text-center">
          <Dumbbell className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            {searchQuery || filterStatus !== 'all' ? 'No workouts found' : 'No workouts yet'}
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            {searchQuery || filterStatus !== 'all'
              ? 'Try adjusting your search or filter'
              : 'Start your first workout from the Dashboard'}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedWorkouts).map(([date, dayWorkouts]) => (
            <div key={date} className="space-y-3">
              {/* Date Header */}
              <div className="flex items-center gap-3 px-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {new Date(date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  ({getRelativeTime(date)})
                </span>
                <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">
                  {dayWorkouts.length} workout{dayWorkouts.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Workouts for this date */}
              {dayWorkouts.map((workout) => {
                const isExpanded = expandedWorkouts.has(workout.id);
                const stats = getWorkoutStats(workout);

                return (
                  <Card key={workout.id} variant="outlined" padding="none" className="overflow-hidden">
                    {/* Workout Summary */}
                    <button
                      onClick={() => toggleExpanded(workout.id)}
                      className="w-full p-4 flex items-center justify-between gap-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className={cn(
                          'p-3 rounded-xl',
                          workout.completed
                            ? 'bg-green-100 dark:bg-green-900/30'
                            : 'bg-yellow-100 dark:bg-yellow-900/30'
                        )}>
                          <Dumbbell className={cn(
                            'w-6 h-6',
                            workout.completed
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-yellow-600 dark:text-yellow-400'
                          )} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate">
                              {workout.name}
                            </h3>
                            <span className={cn(
                              'px-2 py-0.5 text-xs font-medium rounded-full',
                              workout.completed
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                            )}>
                              {workout.completed ? 'Completed' : 'In Progress'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
                            <span className="flex items-center gap-1">
                              <Zap className="w-3 h-3" />
                              {workout.exercises.length} exercises
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {stats.completedSets}/{stats.totalSets} sets
                            </span>
                            {workout.duration && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDuration(workout.duration)}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Zap className="w-3 h-3" />
                              {Math.round(stats.totalVolume).toLocaleString()} vol
                            </span>
                            <span className="flex items-center gap-1">
                              <Dumbbell className="w-3 h-3" />
                              {stats.totalReps} reps
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                        <Button variant="ghost" size="sm" className="text-blue-600 dark:text-blue-400" onClick={(e) => { e.stopPropagation(); }} aria-label="View details">
                          <Eye className="w-4 h-4" />
                        </Button>
                        {!workout.completed && (
                          <Button variant="ghost" size="sm" className="text-green-600 dark:text-green-400" onClick={(e) => { e.stopPropagation(); }} aria-label="Edit workout">
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" className="text-red-600 dark:text-red-400" onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Delete this workout?')) deleteWorkout(workout.id);
                        }} aria-label="Delete workout">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </button>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <div className="px-4 pb-4 animate-fade-in border-t border-gray-200 dark:border-gray-700">
                        {workout.exercises.length === 0 ? (
                          <p className="text-gray-500 dark:text-gray-400 text-center py-4">No exercises in this workout</p>
                        ) : (
                          <div className="space-y-3">
                            {workout.exercises.map((exercise) => (
                              <div key={exercise.id} className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="font-medium text-gray-900 dark:text-gray-100">{exercise.name}</h4>
                                  <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {exercise.sets.filter((s) => s.completed).length}/{exercise.sets.length} sets
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                                  {exercise.sets.map((set) => (
                                    <div key={set.id} className={cn(
                                      'px-2 py-1 rounded text-center text-xs font-mono',
                                      set.completed
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                        : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                                    )}>
                                      {set.weight > 0 && set.reps > 0
                                        ? `${set.weight}${settings.unitSystem === 'metric' ? 'kg' : 'lbs'} × ${set.reps}`
                                        : set.completed
                                          ? 'Done'
                                          : '—'
                                      }
                                    </div>
                                  ))}
                                </div>
                                {exercise.notes && (
                                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 italic">
                                    {exercise.notes}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {workout.notes && (
                          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              <strong>Notes:</strong> {workout.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Export Modal */}
      <Modal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        title="Export Data"
        description="Your data will be downloaded as a JSON file"
      >
        <Button onClick={handleExport} icon={<Download className="w-4 h-4" />}>
          Download Backup
        </Button>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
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
            <Button variant="secondary" onClick={() => setShowImportModal(false)}>Cancel</Button>
            <Button onClick={handleImport} disabled={!importJson.trim()}>Import</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};