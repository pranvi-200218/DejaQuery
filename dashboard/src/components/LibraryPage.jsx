import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Search,
  Copy,
  Check,
  Pencil,
  Trash2,
  Hash,
  X,
} from 'lucide-react';
import { api } from '../api.js';

export default function LibraryPage({ sheets, onRefresh }) {
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');
  const [copiedId, setCopiedId] = useState(null);
  const [editing, setEditing] = useState(null);

  const allTags = useMemo(() => {
    const set = new Set();
    for (const s of sheets) {
      for (const t of s.tags || []) set.add(t);
    }
    return ['all', ...Array.from(set).sort()];
  }, [sheets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sheets.filter((s) => {
      if (selectedTag !== 'all' && !(s.tags || []).includes(selectedTag)) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.bodyMd.toLowerCase().includes(q) ||
        (s.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sheets, query, selectedTag]);

  async function handleCopy(sheet) {
    await navigator.clipboard.writeText(sheet.bodyMd);
    setCopiedId(sheet._id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function handleDelete(sheet) {
    await api.deleteSheet(sheet._id);
    await onRefresh();
  }

  async function handleUpdate(e) {
    e.preventDefault();
    if (!editing) return;
    await api.updateSheet(editing._id, {
      title: editing.title,
      bodyMd: editing.bodyMd,
      tags: editing.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setEditing(null);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#3B5249]" />
          <h2 className="text-2xl font-bold text-[#1E2C26]">Cheat-Sheet Library</h2>
        </div>
        <p className="text-sm text-[#566860] mt-0.5">
          Your manually authored answers, searchable and ready to copy.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6A8575] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, snippets, or tags..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-[#CCD6C8] bg-[#FAFBF8] text-sm focus:outline-none focus:ring-2 focus:ring-[#52796F]"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-mono cursor-pointer transition ${
                selectedTag === tag
                  ? 'bg-[#3B5249] text-[#F4F6F0]'
                  : 'bg-[#E8EEE4] text-[#2A3B34] hover:bg-[#D7E2D2]'
              }`}
            >
              {tag !== 'all' && <Hash className="w-3 h-3" />}
              <span>{tag === 'all' ? 'All tags' : tag}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-10 text-center text-sm text-[#566860]">
          No cheat-sheets match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((sheet) => (
            <motion.div
              key={sheet._id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-base font-bold text-[#1E2C26]">
                    {sheet.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy(sheet)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E8EEE4] hover:bg-[#D7E2D2] text-[#2A3B34] text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {copiedId === sheet._id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#3B5249]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="dq-markdown text-sm text-[#2A3B34]">
                  <ReactMarkdown>{sheet.bodyMd}</ReactMarkdown>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#E6ECE2]">
                <div className="flex gap-1.5 flex-wrap">
                  {(sheet.tags || []).map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-0.5 font-mono text-[11px] px-2 py-0.5 rounded bg-[#E8EEE4] text-[#3B5249]"
                    >
                      <Hash className="w-2.5 h-2.5" />
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...sheet,
                        tagsText: (sheet.tags || []).join(', '),
                      })
                    }
                    className="inline-flex items-center gap-1 text-[#3B5249] hover:underline font-medium cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(sheet)}
                    className="inline-flex items-center gap-1 text-[#8B2E24] hover:underline font-medium cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-[#1E2C26]/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-lg bg-[#FAFBF8] border border-[#CCD6C8] rounded-2xl p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1E2C26]">Edit Cheat-Sheet</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 rounded-md text-[#566860] hover:bg-[#E8EEE4] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm"
            />
            <textarea
              required
              rows={7}
              value={editing.bodyMd}
              onChange={(e) => setEditing({ ...editing, bodyMd: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white font-mono text-xs"
            />
            <input
              type="text"
              value={editing.tagsText}
              onChange={(e) =>
                setEditing({ ...editing, tagsText: e.target.value })
              }
              placeholder="Tags (comma-separated)"
              className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg bg-[#E8EEE4] text-[#2A3B34] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#3B5249] text-[#F4F6F0] text-xs font-semibold cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
