import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  FileEdit,
  Clock,
  EyeOff,
  CheckCircle2,
  Calendar,
  Tag,
  AlertCircle,
  Search,
  GitMerge,
  Scissors,
} from 'lucide-react';
import { api } from '../api.js';
import SheetEditorModal from './SheetEditorModal.jsx';

function getBlockColor(count, status) {
  if (status === 'sheeted') return 'bg-[#52796F] border-[#3B5249]';
  if (count >= 8) return 'bg-[#B84335] border-[#8B2E24]';
  if (count >= 5) return 'bg-[#D27055] border-[#A84D35]';
  if (count >= 3) return 'bg-[#D99B52] border-[#B27834]';
  return 'bg-[#8DA898] border-[#6A8575]';
}

export default function TopRepeatsPage({ clusters, sheets, onRefresh }) {
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCluster, setEditingCluster] = useState(null);
  const [mergingClusterId, setMergingClusterId] = useState(null);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [collectingId, setCollectingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const collectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (collectTimerRef.current) {
        clearTimeout(collectTimerRef.current);
      }
    };
  }, []);

  const sheetByCluster = useMemo(
    () =>
      new Map(
        sheets.filter((s) => s.clusterClientId).map((s) => [s.clusterClientId, s])
      ),
    [sheets]
  );

  const filteredClusters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clusters.filter((c) => {
      if (filter === 'muted') {
        if (c.status !== 'snoozed' && c.status !== 'ignored') return false;
      } else if (filter !== 'all' && c.status !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        c.canonical.toLowerCase().includes(q) ||
        (c.tokens || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [clusters, filter, searchQuery]);

  async function handleSaveSheet({ title, bodyMd, tags }) {
    if (!editingCluster) return;
    const existing = sheetByCluster.get(editingCluster.clientId);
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

    const targetClientId = editingCluster.clientId;
    setEditingCluster(null);
    setCollectingId(targetClientId);
    if (collectTimerRef.current) {
      clearTimeout(collectTimerRef.current);
    }
    collectTimerRef.current = setTimeout(async () => {
      setCollectingId(null);
      try {
        await onRefresh();
      } catch (err) {
        setActionError(err.message || 'Failed to refresh topics');
      }
    }, 650);
  }

  async function handleSnooze(cluster) {
    setActionError('');
    try {
      await api.patchCluster(cluster._id, { action: 'snooze', days: 7 });
      await onRefresh();
    } catch (err) {
      setActionError(err.message || 'Failed to snooze topic');
    }
  }

  async function handleIgnore(cluster) {
    setActionError('');
    try {
      await api.patchCluster(cluster._id, { action: 'ignore' });
      await onRefresh();
    } catch (err) {
      setActionError(err.message || 'Failed to ignore topic');
    }
  }

  async function handleMerge(sourceId) {
    if (!mergeTargetId) return;
    setActionError('');
    try {
      await api.patchCluster(sourceId, {
        action: 'merge',
        targetClusterId: mergeTargetId,
      });
      setMergingClusterId(null);
      setMergeTargetId('');
      await onRefresh();
    } catch (err) {
      setActionError(err.message || 'Failed to merge topic');
    }
  }

  async function handleSplit(cluster) {
    setActionError('');
    try {
      await api.patchCluster(cluster._id, { action: 'split' });
      await onRefresh();
    } catch (err) {
      setActionError(err.message || 'Failed to split topic');
    }
  }

  const editingExistingSheet = editingCluster
    ? sheetByCluster.get(editingCluster.clientId)
    : null;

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

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6A8575] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter topics..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-[#CCD6C8] bg-[#FAFBF8] text-xs text-[#1E2C26] placeholder:text-[#8DA898] focus:outline-none focus:ring-2 focus:ring-[#52796F] w-44 sm:w-52"
            />
          </div>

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
      </div>

      {actionError && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#F3E2E0] border border-[#E0B4AF] text-xs font-medium text-[#8B2E24]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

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
                        onClick={() => setEditingCluster(cluster)}
                        className="text-left font-semibold text-[#1E2C26] hover:text-[#3B5249] truncate cursor-pointer"
                      >
                        {cluster.canonical}
                      </button>
                      <span className="font-mono text-[10.5px] uppercase px-2 py-0.5 rounded bg-[#F4F6F0] border border-[#DCE3D8] text-[#566860]">
                        {cluster.status}
                      </span>
                    </div>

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

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setEditingCluster(cluster)}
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
                    {clusters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const firstOther = clusters.find(
                            (c) => c._id !== cluster._id
                          );
                          setMergingClusterId(
                            mergingClusterId === cluster._id ? null : cluster._id
                          );
                          setMergeTargetId(firstOther?._id || '');
                        }}
                        title="Merge into another topic"
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#E8EEE4] hover:bg-[#D7E2D2] text-[#2A3B34] text-xs font-medium cursor-pointer"
                      >
                        <GitMerge className="w-3.5 h-3.5" />
                        <span>Merge</span>
                      </button>
                    )}
                    {Array.isArray(cluster.tokens) &&
                      cluster.tokens.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleSplit(cluster)}
                          title="Split topic tokens"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#E8EEE4] hover:bg-[#D7E2D2] text-[#2A3B34] text-xs font-medium cursor-pointer"
                        >
                          <Scissors className="w-3.5 h-3.5" />
                          <span>Split</span>
                        </button>
                      )}
                  </div>
                  {mergingClusterId === cluster._id && (
                    <div className="w-full pt-2 mt-2 border-t border-[#E6ECE2] flex flex-wrap items-center gap-2">
                      <span className="text-xs text-[#566860]">Merge into:</span>
                      <select
                        value={mergeTargetId}
                        onChange={(e) => setMergeTargetId(e.target.value)}
                        className="px-2.5 py-1 rounded-md border border-[#CCD6C8] bg-white text-xs text-[#1E2C26]"
                      >
                        {clusters
                          .filter((c) => c._id !== cluster._id)
                          .map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.canonical} ({c.count}×)
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleMerge(cluster._id)}
                        className="px-2.5 py-1 rounded-md bg-[#3B5249] text-[#F4F6F0] text-xs font-semibold cursor-pointer"
                      >
                        Confirm merge
                      </button>
                      <button
                        type="button"
                        onClick={() => setMergingClusterId(null)}
                        className="px-2 py-1 text-xs text-[#566860] hover:underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {editingCluster && (
        <SheetEditorModal
          heading={`Cheat-Sheet for "${editingCluster.canonical}"`}
          initialTitle={editingExistingSheet?.title || editingCluster.canonical}
          initialBodyMd={editingExistingSheet?.bodyMd || ''}
          initialTags={editingExistingSheet?.tags?.join(', ') || ''}
          submitLabel="Save & Collect"
          onClose={() => setEditingCluster(null)}
          onSave={handleSaveSheet}
        />
      )}
    </div>
  );
}
