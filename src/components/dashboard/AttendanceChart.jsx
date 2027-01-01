import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function AttendanceChart({ data = [] }) {
  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-ink">Attendance Overview</h3>
        <p className="text-xs text-ink-secondary mt-0.5">
          Daily gym check-ins over the last 7 days
        </p>
      </div>

      <div className="flex-1 min-h-[260px]">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="shortDate"
              tick={{ fill: '#64748B', fontSize: 12 }}
              axisLine={{ stroke: '#E2E8F0' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#64748B', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: '#F1F5F9' }}
              formatter={(value) => [`${value} check-ins`, 'Attendance']}
              contentStyle={{
                borderRadius: '0.5rem',
                border: '1px solid #E2E8F0',
                fontSize: '0.75rem',
              }}
            />
            <Bar
              dataKey="checkIns"
              fill="#16A34A"
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
