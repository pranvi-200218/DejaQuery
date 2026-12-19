import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getCellColor(count) {
  if (!count) return 'bg-[#E8EEE4]';
  if (count === 1) return 'bg-[#B7CBBF]';
  if (count === 2) return 'bg-[#84A999]';
  if (count <= 4) return 'bg-[#52796F]';
  return 'bg-[#2D4039]';
}

export default function HeatmapPage({ stats }) {
  const [selectedDay, setSelectedDay] = useState(null);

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
      cells.push({
        date: iso,
        weekday: d.getUTCDay(),
        count: dayCounts.get(iso) || 0,
      });
    }

    const grouped = [];
    let currentWeek = Array(7).fill(null);
    for (const cell of cells) {
      currentWeek[cell.weekday] = cell;
      if (cell.weekday === 6) {
        grouped.push(currentWeek);
        currentWeek = Array(7).fill(null);
      }
    }
    if (currentWeek.some(Boolean)) {
      grouped.push(currentWeek);
    }
    return grouped;
  }, [dayCounts]);

  const monthMarkers = useMemo(() => {
    let lastMonth = -1;
    return weeks.map((week) => {
      const firstDay = week.find(Boolean);
      if (!firstDay) return '';
      const month = Number(firstDay.date.slice(5, 7)) - 1;
      if (month !== lastMonth) {
        lastMonth = month;
        return MONTH_LABELS[month] || '';
      }
      return '';
    });
  }, [weeks]);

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
        <div className="inline-flex flex-col gap-1.5">
          <div className="inline-flex gap-2">
            <div className="w-7 pr-1" />
            <div className="inline-flex gap-1.5 text-[10px] font-mono text-[#566860]">
              {monthMarkers.map((label, idx) => (
                <div key={idx} className="w-4 overflow-visible whitespace-nowrap">
                  {label}
                </div>
              ))}
            </div>
          </div>

          <div className="inline-flex gap-2 items-start">
            <div className="flex flex-col gap-1.5 pr-1 text-[10px] font-mono text-[#566860] w-7">
              {WEEKDAY_LABELS.map((label, idx) => (
                <div key={label} className="h-4 flex items-center">
                  {idx % 2 === 1 ? label : ''}
                </div>
              ))}
            </div>

            <div className="inline-flex gap-1.5">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((day, dIdx) =>
                    day ? (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        title={`${day.date}: ${day.count} topic searches`}
                        aria-label={`${day.date}: ${day.count} topic searches`}
                        className={`w-4 h-4 rounded-[3px] border border-[#CCD6C8]/60 cursor-pointer ${getCellColor(
                          day.count
                        )} ${
                          selectedDay?.date === day.date
                            ? 'ring-2 ring-[#3B5249]'
                            : ''
                        }`}
                      />
                    ) : (
                      <div key={`empty-${wIdx}-${dIdx}`} className="w-4 h-4" />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mt-5">
          <div className="flex items-center gap-2 text-xs text-[#566860] font-mono">
            <span>Less</span>
            <span className="w-3.5 h-3.5 rounded-[3px] bg-[#E8EEE4] border border-[#CCD6C8]" />
            <span className="w-3.5 h-3.5 rounded-[3px] bg-[#B7CBBF]" />
            <span className="w-3.5 h-3.5 rounded-[3px] bg-[#84A999]" />
            <span className="w-3.5 h-3.5 rounded-[3px] bg-[#52796F]" />
            <span className="w-3.5 h-3.5 rounded-[3px] bg-[#2D4039]" />
            <span>More</span>
          </div>

          {selectedDay && (
            <div className="text-xs font-mono text-[#1E2C26] bg-[#E8EEE4] px-2.5 py-1 rounded">
              {selectedDay.date}: {selectedDay.count} topic{' '}
              {selectedDay.count === 1 ? 'search' : 'searches'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
