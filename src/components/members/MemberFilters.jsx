import { Search } from 'lucide-react';

export default function MemberFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  planId,
  onPlanChange,
  sort,
  onSortChange,
  plans = [],
}) {
  return (
    <div className="card p-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, phone, email, or ID..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          />
        </div>

        <select
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          aria-label="Filter by membership status"
        >
          <option value="">All Statuses</option>
          <option value="active">Active (&gt; 7 days)</option>
          <option value="expiring_soon">Expiring Soon (≤ 7 days)</option>
          <option value="expired">Expired</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={planId}
          onChange={(e) => onPlanChange(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          aria-label="Filter by membership plan"
        >
          <option value="">All Plans</option>
          {plans.map((plan) => (
            <option key={plan._id} value={plan._id}>
              {plan.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          aria-label="Sort by registration date"
        >
          <option value="newest">Newest Registered</option>
          <option value="oldest">Oldest Registered</option>
        </select>
      </div>
    </div>
  );
}
