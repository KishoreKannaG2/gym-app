# Changelog

All notable changes to Gym Tracker will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-31

### Added
- Year-round calendar with gym day tracking and streak counter
- 100+ pre-loaded exercises across all muscle groups:
  - Chest: Bench press, incline/decline bench, flies, push-ups, dips
  - Back: Lat pulldowns, pull-ups, barbell/T-bar rows, deadlifts
  - Shoulders: Overhead press, lateral/front/rear raises, shrugs
  - Arms: Bicep curls (barbell, dumbbell, preacher, spider, hammer), tricep pushdowns, skull crushers
  - Legs: Squats, leg press, extensions, curls, RDLs, lunges, hip thrusts
  - Core: Planks, ab rollouts, hanging knee/leg raises, cable crunches
- Workout builder with set/rep/weight/RPE tracking
- Progressive overload tracking with 1RM estimation
- Interactive progress charts (weight, volume, 1RM, reps over time)
- Personal records dashboard
- Weekly volume heatmap (52 weeks)
- Monthly gym frequency chart
- Muscle group volume distribution
- Workout history with search/filter and export/import
- Settings: Dark/Light/System theme, Metric/Imperial units, rest timers, goals
- Local-first data storage (localStorage + Tauri plugin-store)
- Data export/import as JSON

### Technical
- Tauri v2 + React 19 + TypeScript + Vite
- Zustand state management with persistence
- Tailwind CSS v4 for styling
- Lucide React icons
- macOS DMG build support