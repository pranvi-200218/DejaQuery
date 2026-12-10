import { useCallback, useEffect, useState } from 'react';
import {
  Flame,
  BookOpen,
  CalendarDays,
  BarChart3,
  Settings,
  LogOut,
  Terminal,
  AlertCircle,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api.js';
import AuthPage from './components/AuthPage.jsx';
import TopRepeatsPage from './components/TopRepeatsPage.jsx';
import LibraryPage from './components/LibraryPage.jsx';
import HeatmapPage from './components/HeatmapPage.jsx';
import WeeklyReportPage from './components/WeeklyReportPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';

const TABS = [
  { id: 'repeats', label: 'Top Repeats', icon: Flame },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'heatmap', label: 'Heatmap', icon: CalendarDays },
  { id: 'weekly', label: 'Weekly Report', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('repeats');
  const [clusters, setClusters] = useState([]);
  const [sheets, setSheets] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setError('');
      const [meRes, clustersRes, sheetsRes, statsRes] = await Promise.all([
        api.getMe(),
        api.getClusters(),
        api.getSheets(),
        api.getWeeklyStats(),
      ]);
      setUser(meRes.user);
      setClusters(clustersRes.clusters || []);
      setSheets(sheetsRes.sheets || []);
      setStats(statsRes);
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
      } else {
        setError(err.message);
      }
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    if (getStoredToken()) {
      loadData();
    } else {
      setCheckingAuth(false);
    }
  }, [loadData]);

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setClusters([]);
    setSheets([]);
    setStats(null);
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F0] text-sm font-mono text-[#566860]">
        Loading DejaQuery...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        onAuthSuccess={(u) => {
          setUser(u);
          loadData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F0] text-[#1E2C26]">
      <header className="border-b border-[#CCD6C8] bg-[#FAFBF8]/95 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 font-mono text-sm font-bold px-2.5 py-1 rounded-md bg-[#3B5249] text-[#F4F6F0]">
              <Terminal className="w-4 h-4" />
              <span>DejaQuery</span>
            </div>
            <span className="text-xs text-[#566860] hidden md:inline font-mono">
              {user.email}
            </span>
          </div>

          <nav className="flex items-center gap-1 flex-wrap">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#3B5249] text-[#F4F6F0]'
                      : 'text-[#2A3B34] hover:bg-[#E8EEE4]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[#566860] hover:bg-[#F3E2E0] hover:text-[#8B2E24] transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {error && (
          <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-xl bg-[#F3E2E0] border border-[#E0B4AF] text-xs font-medium text-[#8B2E24]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {activeTab === 'repeats' && (
          <TopRepeatsPage
            clusters={clusters}
            sheets={sheets}
            onRefresh={loadData}
          />
        )}
        {activeTab === 'library' && (
          <LibraryPage sheets={sheets} onRefresh={loadData} />
        )}
        {activeTab === 'heatmap' && <HeatmapPage stats={stats} />}
        {activeTab === 'weekly' && <WeeklyReportPage stats={stats} />}
        {activeTab === 'settings' && (
          <SettingsPage
            user={user}
            onUserUpdated={setUser}
            onDeletedAll={handleLogout}
          />
        )}
      </main>
    </div>
  );
}
