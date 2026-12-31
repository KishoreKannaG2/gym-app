import React, { useEffect, useState } from 'react';
import {
  Home,
  BarChart2,
  History,
  Settings,
  Dumbbell,
  Menu
} from 'lucide-react';
import { cn } from './utils/helpers';
import { useGymStore } from './store';
import { Dashboard } from './pages/Dashboard';
import { Progress } from './pages/Progress';
import { History as HistoryPage } from './pages/History';
import { Settings as SettingsPage } from './pages/Settings';
import { Button } from './components/ui/Button';
import { StatueOfGod3D } from './components/StatueOfGod3D';

type Page = 'dashboard' | 'progress' | 'history' | 'settings';

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'progress', label: 'Progress', icon: BarChart2 },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { settings } = useGymStore();

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark' || (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Listen for system theme changes
  useEffect(() => {
    if (settings.theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const root = document.documentElement;
      if (mediaQuery.matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [settings.theme]);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'progress':
        return <Progress />;
      case 'history':
        return <HistoryPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="system-shell min-h-screen transition-colors duration-200">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'system-sidebar fixed inset-y-0 left-0 z-50 w-64 border-r',
        'transform transition-transform duration-300 ease-in-out lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="system-logo flex items-center gap-3 px-6 py-5 border-b">
            <div className="system-logo-mark p-2">
              <Dumbbell className="w-5 h-5 text-[#85c9fa]" />
            </div>
            <div>
              <h1 className="system-logo-title font-bold">System</h1>
              <p className="system-logo-subtitle">Training HUD</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
            {navigation.map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                className={cn(
                  'w-full justify-start gap-3 system-nav-item',
                  currentPage === item.id && 'system-nav-active'
                )}
                onClick={() => { setCurrentPage(item.id as Page); setSidebarOpen(false); }}
              >
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Button>
            ))}
          </nav>

          {/* Statue of God 3D Figurine */}
          <div className="sidebar-statue-slot">
            <StatueOfGod3D />
          </div>

          {/* Footer */}
          <div className="system-sidebar-footer px-4 py-3 border-t">
            <div className="text-[10px] font-mono text-center">
              v1.0.0 · Local · Offline
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="system-main lg:pl-64 min-h-screen">
        {/* Mobile Header */}
        <header className="system-mobile-header lg:hidden sticky top-0 z-30 border-b">
          <div className="flex items-center justify-between p-4">
            <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu className="w-6 h-6" />
            </Button>
            <h1 className="text-xs font-mono uppercase tracking-[0.18em] text-[#e6edf5]">System HUD</h1>
            <div className="w-10" />
          </div>
        </header>

        {/* Page Content */}
        <main className="system-main-content p-4 lg:p-8 max-w-7xl mx-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
};

export default App;