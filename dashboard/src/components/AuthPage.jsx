import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, setStoredToken } from '../api.js';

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
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F6F0]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-[#FAFBF8] border border-[#CCD6C8] rounded-2xl p-8 shadow-sm"
      >
        <div className="mb-6">
          <span className="inline-block font-mono text-xs uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#E8EEE4] text-[#3B5249] mb-3">
            DejaQuery
          </span>
          <h1 className="text-2xl font-bold text-[#1E2C26]">
            {mode === 'login' ? 'Sign in to your recall vault' : 'Create your account'}
          </h1>
          <p className="text-sm text-[#566860] mt-1">
            Local-first developer memory. Sync your cheat-sheets across devices.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3B5249] mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#52796F]"
              placeholder="dev@example.com"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3B5249] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#52796F]"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="text-xs font-medium text-[#8B2E24] bg-[#F3E2E0] border border-[#E0B4AF] rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#3B5249] hover:bg-[#2D4039] text-[#F4F6F0] text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Log in'
              : 'Create account'}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-[#566860]">
          {mode === 'login' ? (
            <>
              Need an account?{' '}
              <button
                type="button"
                onClick={() => setMode('register')}
                className="font-semibold text-[#3B5249] underline cursor-pointer"
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className="font-semibold text-[#3B5249] underline cursor-pointer"
              >
                Log in
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
