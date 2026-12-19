import { useEffect, useState } from 'react';
import {
  SlidersHorizontal,
  Download,
  FileJson,
  FileArchive,
  AlertTriangle,
  AlertCircle,
  Check,
} from 'lucide-react';
import { api } from '../api.js';

export default function SettingsPage({ user, onUserUpdated, onDeletedAll }) {
  const [threshold, setThreshold] = useState(user?.nudgeThreshold ?? 5);
  const [paused, setPaused] = useState(Boolean(user?.paused));
  const [denylistText, setDenylistText] = useState(
    (user?.domainDenylist || []).join('\n')
  );
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setThreshold(user?.nudgeThreshold ?? 5);
    setPaused(Boolean(user?.paused));
    setDenylistText((user?.domainDenylist || []).join('\n'));
  }, [user]);

  async function handleSaveSettings(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const domainDenylist = denylistText
        .split(/\r?\n/)
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean);

      const res = await api.updateMe({
        nudgeThreshold: Number(threshold),
        paused,
        domainDenylist,
      });
      onUserUpdated(res.user);
      setMessage('Settings saved.');
    } catch (err) {
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleExportJson() {
    setError('');
    try {
      const data = await api.exportJson();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dejaquery-sheets.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'JSON export failed');
    }
  }

  async function handleExportZip() {
    setError('');
    try {
      const blob = await api.exportZipBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dejaquery-sheets.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'ZIP export failed');
    }
  }

  async function handleDeleteAll() {
    setError('');
    try {
      await api.deleteMe();
      onDeletedAll();
    } catch (err) {
      setError(err.message || 'Failed to delete account');
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-[#3B5249]" />
          <h2 className="text-2xl font-bold text-[#1E2C26]">
            Settings &amp; Privacy
          </h2>
        </div>
        <p className="text-sm text-[#566860] mt-0.5">
          Control nudge thresholds, export your Markdown library, or wipe your account.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#F3E2E0] border border-[#E0B4AF] text-xs font-medium text-[#8B2E24]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSaveSettings}
        className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold text-[#3B5249] mb-1">
            Nudge Threshold (searches before prompting)
          </label>
          <input
            type="number"
            min={1}
            max={100}
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            className="w-32 px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm text-[#1E2C26]"
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="pause-toggle"
            type="checkbox"
            checked={paused}
            onChange={(e) => setPaused(e.target.checked)}
            className="w-4 h-4 accent-[#3B5249]"
          />
          <label htmlFor="pause-toggle" className="text-sm text-[#1E2C26]">
            Pause tracking across synced devices
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B5249] mb-1">
            Domain Denylist (one domain per line)
          </label>
          <textarea
            rows={4}
            value={denylistText}
            onChange={(e) => setDenylistText(e.target.value)}
            placeholder="internal.company.com"
            className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white font-mono text-xs text-[#1E2C26] placeholder:text-[#8DA898]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B5249] hover:bg-[#2D4039] text-[#F4F6F0] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save settings'}</span>
          </button>
          {message && (
            <span className="text-xs text-[#3B5249] font-medium">{message}</span>
          )}
        </div>
      </form>

      <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Download className="w-4 h-4 text-[#3B5249]" />
          <h3 className="text-sm font-bold text-[#1E2C26]">
            Export Cheat-Sheets
          </h3>
        </div>
        <p className="text-xs text-[#566860]">
          Download all of your cheat-sheets as structured JSON or a ZIP of Markdown files.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E8EEE4] hover:bg-[#D7E2D2] text-[#2A3B34] text-xs font-semibold cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B5249] hover:bg-[#2D4039] text-[#F4F6F0] text-xs font-semibold cursor-pointer"
          >
            <FileArchive className="w-3.5 h-3.5" />
            <span>Export Markdown ZIP</span>
          </button>
        </div>
      </div>

      <div className="bg-[#FAFBF8] border border-[#E0B4AF] rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-[#8B2E24]">
          <AlertTriangle className="w-4 h-4" />
          <h3 className="text-sm font-bold">Danger Zone</h3>
        </div>
        <p className="text-xs text-[#566860]">
          Permanently delete your account, clusters, and cheat-sheets from the server.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-lg bg-[#F3E2E0] text-[#8B2E24] text-xs font-semibold cursor-pointer"
          >
            Delete all my data
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDeleteAll}
              className="px-4 py-2 rounded-lg bg-[#8B2E24] text-white text-xs font-semibold cursor-pointer"
            >
              Confirm permanent deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-2 rounded-lg bg-[#E8EEE4] text-[#2A3B34] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
