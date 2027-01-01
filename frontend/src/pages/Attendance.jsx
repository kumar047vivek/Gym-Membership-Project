import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Search, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { attendanceService } from '../services/attendanceService';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate } from '../utils/dateUtils';
import { getErrorMessage } from '../utils/formatters';
import CheckInForm from '../components/attendance/CheckInForm';
import AttendanceTable from '../components/attendance/AttendanceTable';

export default function Attendance() {
  const [tab, setTab] = useState('today');
  const [todayData, setTodayData] = useState({ date: '', count: 0, records: [] });
  const [todayLoading, setTodayLoading] = useState(true);

  const [historyRecords, setHistoryRecords] = useState([]);
  const [historyPagination, setHistoryPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const debouncedSearch = useDebounce(historySearch, 350);
  const [historyDate, setHistoryDate] = useState('');
  const [historyPage, setHistoryPage] = useState(1);

  const loadToday = useCallback(async () => {
    setTodayLoading(true);
    try {
      const data = await attendanceService.getToday();
      setTodayData(data);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load today's attendance"));
    } finally {
      setTodayLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const data = await attendanceService.list({
        search: debouncedSearch || undefined,
        date: historyDate || undefined,
        page: historyPage,
        limit: 15,
      });
      setHistoryRecords(data.records || []);
      setHistoryPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load attendance history'));
    } finally {
      setHistoryLoading(false);
    }
  }, [debouncedSearch, historyDate, historyPage]);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  useEffect(() => {
    if (tab === 'history') {
      loadHistory();
    }
  }, [tab, loadHistory]);

  useEffect(() => {
    setHistoryPage(1);
  }, [debouncedSearch, historyDate]);

  const handleCheckedIn = () => {
    loadToday();
    if (tab === 'history') loadHistory();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Attendance Management</h2>
          <p className="text-sm text-ink-secondary">
            Record daily member check-ins and inspect attendance history
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-50 border border-green-200 text-sm font-semibold text-green-800">
          <CalendarCheck className="w-4 h-4 text-brand" />
          Today ({todayData.date ? formatDate(todayData.date) : 'Today'}): {todayData.count} Check-Ins
        </div>
      </div>

      {/* Quick Check-In Widget */}
      <CheckInForm onCheckedIn={handleCheckedIn} />

      {/* Today vs History Tabs */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('today')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'today'
                ? 'bg-brand text-white shadow-sm'
                : 'bg-white border border-line text-ink-secondary hover:text-ink'
            }`}
          >
            <Clock className="w-4 h-4" />
            Today’s Check-Ins ({todayData.count})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'history'
                ? 'bg-brand text-white shadow-sm'
                : 'bg-white border border-line text-ink-secondary hover:text-ink'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            Attendance History
          </button>
        </div>

        {tab === 'today' ? (
          <AttendanceTable
            records={todayData.records}
            loading={todayLoading}
            emptyMessage="No members have checked in yet today."
          />
        ) : (
          <div className="space-y-4">
            <div className="card p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="relative lg:col-span-2">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search member name, phone, or ID..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-white text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={historyDate}
                    onChange={(e) => setHistoryDate(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                    aria-label="Filter by date"
                  />
                  {historyDate && (
                    <button
                      type="button"
                      onClick={() => setHistoryDate('')}
                      className="text-xs font-medium text-ink-secondary hover:text-ink px-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <AttendanceTable
              records={historyRecords}
              pagination={historyPagination}
              loading={historyLoading}
              onPageChange={setHistoryPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
