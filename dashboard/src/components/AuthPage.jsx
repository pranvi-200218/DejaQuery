import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  FileEdit,
  BookmarkCheck,
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  Terminal,
  AlertCircle,
  Copy,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api, setStoredToken } from '../api.js';

function BrowserStoryMockup() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="bg-[#FAFBF8] border border-[#C8D3C5] rounded-xl overflow-hidden shadow-xs"
    >
      {/* Minimal Browser Address Bar */}
      <div className="bg-[#E8EEE4] border-b border-[#D2DDD0] px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 bg-white border border-[#CCD6C8] rounded-md px-2.5 py-1 flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-[#52796F] shrink-0" />
          <span className="font-mono text-[11.5px] text-[#2A3B34] truncate">
            google.com/search?q=git+rebase+-i
          </span>
        </div>
        <div
          className="flex items-center gap-0.5 shrink-0"
          title="5 repeated searches"
          aria-label="5 repeated searches"
        >
          <span className="w-2 h-3 rounded-[2px] bg-[#8DA898]" />
          <span className="w-2 h-3 rounded-[2px] bg-[#D99B52]" />
          <span className="w-2 h-3 rounded-[2px] bg-[#D27055]" />
          <span className="w-2 h-3 rounded-[2px] bg-[#B84335]" />
          <span className="w-2 h-3 rounded-[2px] bg-[#B84335]" />
        </div>
      </div>

      {/* Browser Viewport: Pinned Recall Card Above Search Results */}
      <div className="p-4 space-y-3 bg-[#F7F9F4]">
        <div className="bg-white border border-[#3B5249] border-l-4 rounded-lg p-3.5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E2C26]">
              <BookmarkCheck className="w-4 h-4 text-[#3B5249]" />
              <span>Your Cheat-Sheet · Git Interactive Rebase</span>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#3B5249] bg-[#E8EEE4] px-2 py-0.5 rounded">
              <Copy className="w-3 h-3" />
              Copy
            </span>
          </div>
          <div className="bg-[#22302A] text-[#E8EEE4] rounded-md px-3 py-2 font-mono text-[11.5px] leading-relaxed">
            <span className="text-[#84A999]"># Squash last 3 commits</span>
            <br />
            git rebase -i HEAD~3
          </div>
        </div>

        {/* Dimmed Search Result Skeletons */}
        <div className="space-y-2 px-1 opacity-55">
          <div className="space-y-1">
            <div className="h-2.5 w-2/5 bg-[#B7C6B3] rounded" />
            <div className="h-2 w-4/5 bg-[#DCE3D8] rounded" />
          </div>
          <div className="space-y-1">
            <div className="h-2.5 w-1/3 bg-[#B7C6B3] rounded" />
            <div className="h-2 w-3/4 bg-[#DCE3D8] rounded" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const fn = mode === 'login' ? api.login : api.register;
      const data = await fn(email, password);
      setStoredToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6F0] text-[#1E2C26] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Visual Story Panel (Matched Height to Login Card) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5 py-1">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#3B5249]">
              <Terminal className="w-4 h-4" />
              <span>DejaQuery</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#1E2C26]">
              Stop googling the same fix twice.
            </h1>
            <p className="text-sm text-[#566860]">
              Spot repeated dev searches, write a note once, recall it above results.
            </p>
          </div>

          <BrowserStoryMockup />

          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-[#2A3B34]">
              <Search className="w-4 h-4 text-[#3B5249] shrink-0" />
              <span className="font-medium">Detects repeats</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#2A3B34]">
              <FileEdit className="w-4 h-4 text-[#3B5249] shrink-0" />
              <span className="font-medium">You write once</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#2A3B34]">
              <ShieldCheck className="w-4 h-4 text-[#3B5249] shrink-0" />
              <span className="font-medium">Local-first, zero AI</span>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-5 w-full bg-[#FAFBF8] border border-[#CCD6C8] rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col justify-between"
        >
          <div>
            <div className="grid grid-cols-2 bg-[#E8EEE4] p-1 rounded-lg mb-6 border border-[#D4DDD0]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#FAFBF8] text-[#1E2C26] shadow-xs'
                    : 'text-[#566860] hover:text-[#1E2C26]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#FAFBF8] text-[#1E2C26] shadow-xs'
                    : 'text-[#566860] hover:text-[#1E2C26]'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mb-5">
              <h2 className="text-xl font-bold text-[#1E2C26]">
                {mode === 'login' ? 'Welcome back' : 'Create your vault'}
              </h2>
              <p className="text-xs text-[#566860] mt-1">
                {mode === 'login'
                  ? 'Sync your cheat-sheets across devices.'
                  : 'Connect with the Chrome & Edge extension.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3B5249] mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6A8575] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#CCD6C8] bg-white text-sm text-[#1E2C26] placeholder:text-[#8DA898] focus:outline-none focus:ring-2 focus:ring-[#52796F]"
                    placeholder="dev@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3B5249] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6A8575] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-[#CCD6C8] bg-white text-sm text-[#1E2C26] placeholder:text-[#8DA898] focus:outline-none focus:ring-2 focus:ring-[#52796F]"
                    placeholder="Minimum 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6A8575] hover:text-[#1E2C26] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 text-xs font-medium text-[#8B2E24] bg-[#F3E2E0] border border-[#E0B4AF] rounded-lg px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-[#3B5249] hover:bg-[#2D4039] text-[#F4F6F0] text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <span>
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="pt-5 mt-5 border-t border-[#E6ECE2] text-[11px] text-[#566860] font-mono">
            Only normalized dev tokens sync. Raw history stays off-cloud.
          </div>
        </motion.div>
      </div>
    </div>
  );
}
