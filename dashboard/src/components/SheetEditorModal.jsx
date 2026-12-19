import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Check, X } from 'lucide-react';

export default function SheetEditorModal({
  heading,
  initialTitle = '',
  initialBodyMd = '',
  initialTags = '',
  submitLabel = 'Save changes',
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState(initialTitle);
  const [bodyMd, setBodyMd] = useState(initialBodyMd);
  const [tagsText, setTagsText] = useState(initialTags);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !bodyMd.trim()) return;
    setError('');
    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await onSave({ title: title.trim(), bodyMd: bodyMd.trim(), tags });
    } catch (err) {
      setError(err.message || 'Failed to save cheat-sheet');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-[#1E2C26]/40 backdrop-blur-xs flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-modal-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <motion.form
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FAFBF8] border border-[#CCD6C8] rounded-2xl p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h3
            id="sheet-modal-title"
            className="text-lg font-bold text-[#1E2C26] truncate"
          >
            {heading}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-1 rounded-md text-[#566860] hover:text-[#1E2C26] hover:bg-[#E8EEE4] cursor-pointer disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B5249] mb-1">
            Title
          </label>
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Git Interactive Rebase"
            className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm text-[#1E2C26] placeholder:text-[#8DA898] focus:outline-none focus:ring-2 focus:ring-[#52796F]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B5249] mb-1">
            Markdown Body
          </label>
          <textarea
            required
            rows={7}
            value={bodyMd}
            onChange={(e) => setBodyMd(e.target.value)}
            placeholder="Write the exact snippet or explanation you want to recall next time..."
            className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white font-mono text-xs text-[#1E2C26] placeholder:text-[#8DA898] focus:outline-none focus:ring-2 focus:ring-[#52796F]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B5249] mb-1">
            Tags (comma-separated)
          </label>
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="git, cli, workflow"
            className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm text-[#1E2C26] placeholder:text-[#8DA898] focus:outline-none focus:ring-2 focus:ring-[#52796F]"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 text-xs font-medium text-[#8B2E24] bg-[#F3E2E0] border border-[#E0B4AF] rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#E8EEE4] text-[#2A3B34] text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B5249] hover:bg-[#2D4039] text-[#F4F6F0] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : submitLabel}</span>
          </button>
        </div>
      </motion.form>
    </div>
  );
}
