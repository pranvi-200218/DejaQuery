import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  Flame,
  BookOpen,
  CalendarDays,
  BarChart3,
  Settings,
  LogOut,
  Terminal,
  AlertCircle,
  Layers,
  FileCheck2,
  ShieldCheck,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api.js';
import AuthPage from './components/AuthPage.jsx';
import TopRepeatsPage from './components/TopRepeatsPage.jsx';

const LibraryPage = lazy(() => import('./components/LibraryPage.jsx'));
const HeatmapPage = lazy(() => import('./components/HeatmapPage.jsx'));
const WeeklyReportPage = lazy(() => import('./components/WeeklyReportPage.jsx'));
const SettingsPage = lazy(() => import('./components/SettingsPage.jsx'));

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('repeats');
  const [clusters, setClusters] = useState([]);
  const [sheets, setSheets] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError('');
      setRefreshing(true);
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
      setRefreshing(false);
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

  useEffect(() => {
    function onUnauthorized() {
      handleLogout();
    }
    window.addEventListener('dejaquery:unauthorized', onUnauthorized);
    return () =>
      window.removeEventListener('dejaquery:unauthorized', onUnauthorized);
  }, []);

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

  const navItems = [
    { id: 'repeats', label: 'Top Repeats', icon: Flame, count: clusters.length },
    { id: 'library', label: 'Library', icon: BookOpen, count: sheets.length },
    { id: 'heatmap', label: 'Heatmap', icon: CalendarDays },
    { id: 'weekly', label: 'Weekly Report', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeNav = navItems.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen bg-[#F4F6F0] text-[#1E2C26] flex flex-col lg:flex-row">
      {/* Left Sidebar (Desktop) */}
      <aside className="lg:w-64 lg:shrink-0 bg-[#FAFBF8] border-b lg:border-b-0 lg:border-r border-[#CCD6C8] flex flex-col justify-between">
        <div>
          {/* Brand Header */}
          <div className="px-5 py-4 border-b border-[#E6ECE2] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#3B5249] text-[#F4F6F0] flex items-center justify-center">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <div className="font-mono text-sm font-bold text-[#1E2C26] leading-tight">
                  DejaQuery
                </div>
                <div className="text-[11px] text-[#566860]">Recall Vault</div>
              </div>
            </div>
            <button
              type="button"
              onClick={loadData}
              title="Refresh data"
              className="p-1.5 rounded-md text-[#566860] hover:text-[#1E2C26] hover:bg-[#E8EEE4] transition cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#3B5249] text-[#F4F6F0]'
                      : 'text-[#2A3B34] hover:bg-[#E8EEE4]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-[#2D4039] text-[#E8EEE4]'
                          : 'bg-[#E8EEE4] text-[#3B5249]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Footer (Desktop) */}
        <div className="hidden lg:block p-4 border-t border-[#E6ECE2] space-y-3">
          <div className="bg-[#F4F6F0] border border-[#DCE3D8] rounded-lg px-3 py-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#566860]">
              Signed in
            </div>
            <div className="text-xs font-mono text-[#1E2C26] truncate mt-0.5">
              {user.email}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#566860] hover:bg-[#F3E2E0] hover:text-[#8B2E24] transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Bar */}
        <header className="bg-[#FAFBF8]/80 backdrop-blur-xs border-b border-[#DCE3D8] px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono text-[#566860]">
            <span>vault</span>
            <span>/</span>
            <span className="text-[#1E2C26] font-semibold">
              {activeNav?.label}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-[#566860] lg:hidden">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-[#8B2E24] bg-[#F3E2E0] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-7 space-y-6">
          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#F3E2E0] border border-[#E0B4AF] text-xs font-medium text-[#8B2E24]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Persistent Overview Strip (hidden on Settings) */}
          {activeTab !== 'settings' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#566860]">
                  <span>Tracked Topics</span>
                  <Layers className="w-4 h-4 text-[#3B5249]" />
                </div>
                <div className="text-2xl font-bold text-[#1E2C26] mt-1.5">
                  {clusters.length}
                </div>
              </div>
              <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#566860]">
                  <span>Cheat-Sheets</span>
                  <FileCheck2 className="w-4 h-4 text-[#3B5249]" />
                </div>
                <div className="text-2xl font-bold text-[#3B5249] mt-1.5">
                  {sheets.length}
                </div>
              </div>
              <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#566860]">
                  <span>Repeats Saved</span>
                  <ShieldCheck className="w-4 h-4 text-[#52796F]" />
                </div>
                <div className="text-2xl font-bold text-[#52796F] mt-1.5">
                  {stats?.repeatsPrevented ?? 0}
                </div>
              </div>
              <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-4">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase text-[#566860]">
                  <span>Nudge At</span>
                  <SlidersHorizontal className="w-4 h-4 text-[#566860]" />
                </div>
                <div className="text-2xl font-bold text-[#1E2C26] mt-1.5">
                  {user.nudgeThreshold ?? 5}×
                </div>
              </div>
            </div>
          )}

          <Suspense
            fallback={
              <div className="py-10 text-center text-xs font-mono text-[#566860]">
                Loading view...
              </div>
            }
          >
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
          </Suspense>
        </main>
      </div>
    </div>
  );
}
