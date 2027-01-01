import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';

const STATUS_COLORS = {
  active: '#16A34A',
  expiring_soon: '#F59E0B',
  expired: '#DC2626',
};

export default function MembershipChart({ data = [] }) {
  const total = data.reduce((sum, item) => sum + (item.value || 0), 0);

  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-ink">Membership Overview</h3>
        <p className="text-xs text-ink-secondary mt-0.5">
          Distribution of active, expiring soon, and expired plans
        </p>
      </div>

      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center py-10 text-sm text-ink-secondary">
          No membership data yet
        </div>
      ) : (
        <div className="flex-1 min-h-[260px]">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={62}
                outerRadius={92}
                paddingAngle={3}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_COLORS[entry.status] || '#94A3B8'}
                    stroke="none"
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${value} members`, name]}
                contentStyle={{
                  borderRadius: '0.5rem',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.75rem',
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                formatter={(value, entry) => (
                  <span className="text-xs font-medium text-ink">
                    {value} ({entry.payload.value})
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
