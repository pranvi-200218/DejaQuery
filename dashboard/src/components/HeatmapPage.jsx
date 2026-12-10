import { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';

function getCellColor(count) {
  if (!count) return 'bg-[#E8EEE4]';
  if (count === 1) return 'bg-[#B7CBBF]';
  if (count === 2) return 'bg-[#84A999]';
  if (count <= 4) return 'bg-[#52796F]';
  return 'bg-[#2D4039]';
}

export default function HeatmapPage({ stats }) {
  const dayCounts = useMemo(() => {
    const map = new Map();
    for (const item of stats?.heatmap || []) {
      map.set(item.date, item.count);
    }
    return map;
  }, [stats]);

  const weeks = useMemo(() => {
    const totalDays = 112;
    const today = new Date();
    const cells = [];

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() - i);
      const iso = d.toISOString().slice(0, 10);
      cells.push({ date: iso, count: dayCounts.get(iso) || 0 });
    }

    const grouped = [];
    for (let i = 0; i < cells.length; i += 7) {
      grouped.push(cells.slice(i, i + 7));
    }
    return grouped;
  }, [dayCounts]);

  const totalHits = (stats?.heatmap || []).reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-[#3B5249]" />
          <h2 className="text-2xl font-bold text-[#1E2C26]">
            Repeat Search Heatmap
          </h2>
        </div>
        <p className="text-sm text-[#566860] mt-0.5">
          Last 16 weeks of developer repeat-search activity ({totalHits} topic-day hits).
        </p>
      </div>

      <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-6 overflow-x-auto">
        <div className="inline-flex gap-1.5">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.count} topic searches`}
                  className={`w-4 h-4 rounded-[3px] border border-[#CCD6C8]/60 ${getCellColor(
                    day.count
                  )}`}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 mt-5 text-xs text-[#566860] font-mono">
          <span>Less</span>
          <span className="w-3.5 h-3.5 rounded-[3px] bg-[#E8EEE4] border border-[#CCD6C8]" />
          <span className="w-3.5 h-3.5 rounded-[3px] bg-[#B7CBBF]" />
          <span className="w-3.5 h-3.5 rounded-[3px] bg-[#84A999]" />
          <span className="w-3.5 h-3.5 rounded-[3px] bg-[#52796F]" />
          <span className="w-3.5 h-3.5 rounded-[3px] bg-[#2D4039]" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
