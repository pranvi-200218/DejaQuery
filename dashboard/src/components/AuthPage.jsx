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
} from 'lucide-react';
import { api, setStoredToken } from '../api.js';

function StoryIllustrations() {
  return (
    <div className="space-y-4">
      {/* Step 1 Illustration: Repeat Search -> Memory Blocks */}
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-4 shadow-xs"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3B5249]">
            <Search className="w-4 h-4" />
            <span>1. Repeated query detected</span>
          </div>
          <span className="font-mono text-[11px] font-bold text-[#B84335] bg-[#F8EAE7] border border-[#E5C2BC] px-2 py-0.5 rounded">
            5x repeats
          </span>
        </div>
        <div className="bg-white border border-[#DCE3D8] rounded-lg px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs text-[#2A3B34]">
            <span className="text-[#84A999]">?q=</span>
            <span>git rebase -i squash</span>
          </div>
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="w-2.5 h-3 rounded-[2px] bg-[#8DA898]" />
            <span className="w-2.5 h-3 rounded-[2px] bg-[#D99B52]" />
            <span className="w-2.5 h-3 rounded-[2px] bg-[#D27055]" />
            <span className="w-2.5 h-3 rounded-[2px] bg-[#B84335]" />
            <span className="w-2.5 h-3 rounded-[2px] bg-[#B84335]" />
          </div>
        </div>
      </motion.div>

      {/* Connector Arrow */}
      <div className="flex justify-center" aria-hidden="true">
        <svg width="20" height="18" viewBox="0 0 20 18" fill="none">
          <path
            d="M10 1V15M10 15L5 10M10 15L15 10"
            stroke="#84A999"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Step 2 Illustration: Write Cheat-Sheet Once */}
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-4 shadow-xs"
      >
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#3B5249]">
            <FileEdit className="w-4 h-4" />
            <span>2. Write your own note once</span>
          </div>
          <span className="font-mono text-[11px] text-[#566860]">Markdown</span>
        </div>
        <div className="bg-[#22302A] text-[#E8EEE4] rounded-lg px-3 py-2.5 font-mono text-[11.5px] leading-relaxed">
          <div className="text-[#84A999]"># Squash last 3 commits</div>
          <div>git rebase -i HEAD~3</div>
        </div>
      </motion.div>

      {/* Connector Arrow */}
      <div className="flex justify-center" aria-hidden="true">
        <svg width="20" height="18" viewBox="0 0 20 18" fill="none">
          <path
            d="M10 1V15M10 15L5 10M10 15L15 10"
            stroke="#84A999"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Step 3 Illustration: Instant Recall Above Search Results */}
      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.25 }}
        className="bg-[#FAFBF8] border border-[#3B5249] border-l-4 rounded-xl p-4 shadow-xs"
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E2C26]">
            <BookmarkCheck className="w-4 h-4 text-[#3B5249]" />
            <span>3. Recalled above search results</span>
          </div>
          <span className="font-mono text-[11px] text-[#3B5249] bg-[#E8EEE4] px-2 py-0.5 rounded">
            Count frozen
          </span>
        </div>
        <div className="space-y-1.5 opacity-60">
          <div className="h-2 w-3/4 bg-[#DCE3D8] rounded" />
          <div className="h-2 w-1/2 bg-[#E8EEE4] rounded" />
        </div>
      </motion.div>
    </div>
  );
}

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Visual Story Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#3B5249] bg-[#E8EEE4] border border-[#CCD6C8] px-2.5 py-1 rounded">
              <Terminal className="w-3.5 h-3.5" />
              <span>DejaQuery</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1E2C26]">
              Stop googling the same fix twice.
            </h1>
            <p className="text-sm text-[#566860] max-w-md">
              Turn repeated developer searches into your own searchable Markdown recall vault.
            </p>
          </div>

          <StoryIllustrations />

          <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-[#566860]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#3B5249]" />
              Local-first storage
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#3B5249]" />
              Zero AI, no page scraping
            </span>
          </div>
        </div>

        {/* Right Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-6 w-full max-w-md mx-auto bg-[#FAFBF8] border border-[#CCD6C8] rounded-2xl p-7 sm:p-8 shadow-sm"
        >
          {/* Rectangular Mode Switcher */}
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

          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#1E2C26]">
              {mode === 'login' ? 'Welcome back' : 'Start your recall vault'}
            </h2>
            <p className="text-xs text-[#566860] mt-1">
              {mode === 'login'
                ? 'Sync your cheat-sheets and search clusters across devices.'
                : 'Create an account to sync with the Chrome & Edge extension.'}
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
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#CCD6C8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#52796F]"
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
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#CCD6C8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#52796F]"
                  placeholder="Minimum 6 characters"
                />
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
        </motion.div>
      </div>
    </div>
  );
}
