import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  FileEdit,
  Clock,
  EyeOff,
  CheckCircle2,
  X,
  Check,
  Calendar,
  Tag,
} from 'lucide-react';
import { api } from '../api.js';

function getBlockColor(count, status) {
  if (status === 'sheeted') return 'bg-[#52796F] border-[#3B5249]';
  if (count >= 8) return 'bg-[#B84335] border-[#8B2E24]';
  if (count >= 5) return 'bg-[#D27055] border-[#A84D35]';
  if (count >= 3) return 'bg-[#D99B52] border-[#B27834]';
  return 'bg-[#8DA898] border-[#6A8575]';
}

export default function TopRepeatsPage({ clusters, sheets, onRefresh }) {
  const [filter, setFilter] = useState('all');
  const [editingCluster, setEditingCluster] = useState(null);
  const [title, setTitle] = useState('');
  const [bodyMd, setBodyMd] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [collectingId, setCollectingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const sheetByCluster = useMemo(
    () =>
      new Map(
        sheets.filter((s) => s.clusterClientId).map((s) => [s.clusterClientId, s])
      ),
    [sheets]
  );

  const filteredClusters = useMemo(() => {
    if (filter === 'all') return clusters;
    if (filter === 'muted') {
      return clusters.filter(
        (c) => c.status === 'snoozed' || c.status === 'ignored'
      );
    }
    return clusters.filter((c) => c.status === filter);
  }, [clusters, filter]);

  function openEditor(cluster) {
    const existing = sheetByCluster.get(cluster.clientId);
    setEditingCluster(cluster);
    setTitle(existing?.title || cluster.canonical);
    setBodyMd(existing?.bodyMd || '');
    setTagsText(existing?.tags?.join(', ') || '');
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editingCluster || !bodyMd.trim()) return;
    setSaving(true);
    try {
      const existing = sheetByCluster.get(editingCluster.clientId);
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      if (existing) {
        await api.updateSheet(existing._id, { title, bodyMd, tags });
      } else {
        await api.createSheet({
          clusterClientId: editingCluster.clientId,
          title,
          bodyMd,
          tags,
        });
      }

      setCollectingId(editingCluster.clientId);
      setEditingCluster(null);
      setTimeout(async () => {
        setCollectingId(null);
        await onRefresh();
      }, 650);
    } finally {
      setSaving(false);
    }
  }

  async function handleSnooze(cluster) {
    await api.patchCluster(cluster._id, { action: 'snooze', days: 7 });
    await onRefresh();
  }

  async function handleIgnore(cluster) {
    await api.patchCluster(cluster._id, { action: 'ignore' });
    await onRefresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#3B5249]" />
            <h2 className="text-xl font-bold text-[#1E2C26]">Top Repeats</h2>
          </div>
          <p className="text-xs text-[#566860] mt-0.5">
            Repeated searches stack up as memory blocks. Write a cheat-sheet to garbage-collect them.
          </p>
        </div>

        {/* Rectangular Filter Tabs */}
        <div className="inline-flex bg-[#E8EEE4] p-1 rounded-lg border border-[#D4DDD0]">
          {[
            { id: 'all', label: 'All' },
            { id: 'tracking', label: 'Tracking' },
            { id: 'sheeted', label: 'Sheeted' },
            { id: 'muted', label: 'Muted' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#FAFBF8] text-[#1E2C26] shadow-xs'
                  : 'text-[#566860] hover:text-[#1E2C26]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono text-[#566860] bg-[#FAFBF8] border border-[#DCE3D8] rounded-lg px-3.5 py-2">
        <span>Memory block heat:</span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#8DA898] inline-block" /> 1–2
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#D99B52] inline-block" /> 3–4
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#B84335] inline-block" /> 5+
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#52796F] inline-block" /> Sheeted
          </span>
        </div>
      </div>

      {filteredClusters.length === 0 ? (
        <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-10 text-center text-sm text-[#566860]">
          No topic clusters in this view yet.
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredClusters.map((cluster) => {
              const hasSheet =
                sheetByCluster.has(cluster.clientId) ||
                cluster.status === 'sheeted';
              const isCollecting = collectingId === cluster.clientId;
              const blockCount = Math.min(cluster.count, 16);
              const lastDate = cluster.lastSeen
                ? new Date(cluster.lastSeen).toLocaleDateString()
                : 'Today';

              return (
                <motion.div
                  key={cluster._id || cluster.clientId}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={
                    isCollecting
                      ? { opacity: 0.35, scale: 0.97, filter: 'blur(2px)' }
                      : { opacity: 1, scale: 1, filter: 'blur(0px)' }
                  }
                  transition={{ duration: 0.35 }}
                  className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-[#52796F] transition"
                >
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#E8EEE4] border border-[#D4DDD0] text-[#2D4039]">
                        {cluster.count}×
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditor(cluster)}
                        className="text-left font-semibold text-[#1E2C26] hover:text-[#3B5249] truncate cursor-pointer"
                      >
                        {cluster.canonical}
                      </button>
                      <span className="font-mono text-[10.5px] uppercase px-2 py-0.5 rounded bg-[#F4F6F0] border border-[#DCE3D8] text-[#566860]">
                        {cluster.status}
                      </span>
                    </div>

                    {/* Memory blocks */}
                    <div
                      className="flex items-center gap-1 flex-wrap"
                      aria-label={`${cluster.count} repeats`}
                    >
                      {Array.from({ length: blockCount }).map((_, idx) => (
                        <motion.span
                          key={idx}
                          animate={
                            isCollecting
                              ? { y: -14, opacity: 0, scale: 0.4 }
                              : { y: 0, opacity: 1, scale: 1 }
                          }
                          transition={{ delay: idx * 0.025, duration: 0.3 }}
                          className={`h-3 w-3.5 rounded-[2px] border ${getBlockColor(
                            cluster.count,
                            cluster.status
                          )}`}
                        />
                      ))}
                      {isCollecting && (
                        <span className="ml-2 inline-flex items-center gap-1 font-mono text-xs text-[#3B5249] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          garbage collected
                        </span>
                      )}
                    </div>

                    {/* Metadata & tokens */}
                    <div className="flex items-center gap-3 flex-wrap text-[11px] text-[#566860]">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Calendar className="w-3 h-3" />
                        Last: {lastDate}
                      </span>
                      {Array.isArray(cluster.tokens) &&
                        cluster.tokens.length > 0 && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Tag className="w-3 h-3" />
                            {cluster.tokens.slice(0, 4).join(' · ')}
                          </span>
                        )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditor(cluster)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B5249] hover:bg-[#2D4039] text-[#F4F6F0] text-xs font-semibold cursor-pointer"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>{hasSheet ? 'Edit sheet' : 'Write sheet'}</span>
                    </button>
                    {!hasSheet && cluster.status !== 'ignored' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSnooze(cluster)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8EEE4] hover:bg-[#D7E2D2] text-[#2A3B34] text-xs font-medium cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Snooze 7d</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleIgnore(cluster)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8EEE4] hover:bg-[#F3E2E0] text-[#566860] hover:text-[#8B2E24] text-xs font-medium cursor-pointer"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Ignore</span>
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {editingCluster && (
        <div className="fixed inset-0 bg-[#1E2C26]/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.form
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            onSubmit={handleSave}
            className="w-full max-w-lg bg-[#FAFBF8] border border-[#CCD6C8] rounded-2xl p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1E2C26]">
                Cheat-Sheet for &ldquo;{editingCluster.canonical}&rdquo;
              </h3>
              <button
                type="button"
                onClick={() => setEditingCluster(null)}
                className="p-1 rounded-md text-[#566860] hover:text-[#1E2C26] hover:bg-[#E8EEE4] cursor-pointer"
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
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm"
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
                className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white font-mono text-xs"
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
                className="w-full px-3 py-2 rounded-lg border border-[#CCD6C8] bg-white text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCluster(null)}
                className="px-4 py-2 rounded-lg bg-[#E8EEE4] text-[#2A3B34] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B5249] hover:bg-[#2D4039] text-[#F4F6F0] text-xs font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save & Collect'}</span>
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </div>
  );
}
