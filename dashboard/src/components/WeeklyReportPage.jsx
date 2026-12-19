import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { BarChart3, FileCheck2, ShieldCheck, TrendingUp } from 'lucide-react';

export default function WeeklyReportPage({ stats }) {
  const perDay = stats?.repeatSearchesPerDay || [];
  const top5 = stats?.top5Clusters || [];
  const total7DayHits = perDay.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#3B5249]" />
          <h2 className="text-2xl font-bold text-[#1E2C26]">Weekly Report</h2>
        </div>
        <p className="text-sm text-[#566860] mt-0.5">
          How many repeat searches you caught and turned into permanent memory.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-mono uppercase text-[#566860]">
            <span>Cheat-Sheets Created</span>
            <FileCheck2 className="w-4 h-4 text-[#3B5249]" />
          </div>
          <div className="text-3xl font-bold text-[#3B5249] mt-2">
            {stats?.sheetsCreated ?? 0}
          </div>
        </div>
        <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-mono uppercase text-[#566860]">
            <span>Repeats Prevented</span>
            <ShieldCheck className="w-4 h-4 text-[#52796F]" />
          </div>
          <div className="text-3xl font-bold text-[#52796F] mt-2">
            {stats?.repeatsPrevented ?? 0}
          </div>
        </div>
        <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-mono uppercase text-[#566860]">
            <span>7-Day Topic Hits</span>
            <TrendingUp className="w-4 h-4 text-[#1E2C26]" />
          </div>
          <div className="text-3xl font-bold text-[#1E2C26] mt-2">
            {total7DayHits}
          </div>
        </div>
      </div>

      <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-5">
        <h3 className="text-sm font-bold text-[#1E2C26] mb-4">
          Repeat Searches Per Day (Last 7 Days)
        </h3>
        {total7DayHits === 0 ? (
          <div className="h-48 flex items-center justify-center text-sm text-[#566860] border border-dashed border-[#DCE3D8] rounded-lg">
            No repeat searches recorded in the last 7 days yet.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E9DF" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#566860' }}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#566860' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FAFBF8',
                    borderColor: '#CCD6C8',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#3B5249" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-[#FAFBF8] border border-[#CCD6C8] rounded-xl p-5">
        <h3 className="text-sm font-bold text-[#1E2C26] mb-3">Top 5 Clusters</h3>
        {top5.length === 0 ? (
          <p className="text-sm text-[#566860]">No clusters recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#E6ECE2]">
            {top5.map((c) => (
              <div
                key={c.clientId}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <span className="font-medium text-[#1E2C26]">{c.canonical}</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#E8EEE4] text-[#3B5249]">
                  {c.count}× · {c.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
