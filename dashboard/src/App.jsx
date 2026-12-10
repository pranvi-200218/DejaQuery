import { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './api.js';
import AuthPage from './components/AuthPage.jsx';
import TopRepeatsPage from './components/TopRepeatsPage.jsx';
import LibraryPage from './components/LibraryPage.jsx';
import HeatmapPage from './components/HeatmapPage.jsx';
import WeeklyReportPage from './components/WeeklyReportPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';

const TABS = [
  { id: 'repeats', label: 'Top Repeats' },
  { id: 'library', label: 'Library' },
  { id: 'heatmap', label: 'Heatmap' },
  { id: 'weekly', label: 'Weekly Report' },
  { id: 'settings', label: 'Settings' },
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
      <header className="border-b border-[#CCD6C8] bg-[#FAFBF8]/90 backdrop-blur-xs sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-lg bg-[#3B5249] text-[#F4F6F0]">
              DejaQuery
            </span>
            <span className="text-xs text-[#566860] hidden sm:inline">
              {user.email}
            </span>
          </div>

          <nav className="flex items-center gap-1.5 flex-wrap">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#3B5249] text-[#F4F6F0]'
                    : 'text-[#2A3B34] hover:bg-[#E8EEE4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleLogout}
              className="ml-2 px-3 py-1.5 rounded-lg text-xs font-medium text-[#566860] hover:bg-[#F3E2E0] hover:text-[#8B2E24] cursor-pointer"
            >
              Log out
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-[#F3E2E0] border border-[#E0B4AF] text-xs font-medium text-[#8B2E24]">
            {error}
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
