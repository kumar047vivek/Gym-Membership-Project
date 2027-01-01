import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  Calendar as CalendarIcon,
  Edit3,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { memberService } from '../../services/memberService';
import { MONTH_NAMES, WEEKDAY_OPTIONS, formatDate, formatTime } from '../../utils/dateUtils';
import { formatSchedule, getErrorMessage } from '../../utils/formatters';
import AttendanceStats from './AttendanceStats';
import Button from '../common/Button';
import Loader from '../common/Loader';
import Modal from '../common/Modal';

const STATUS_STYLES = {
  attended: 'bg-green-500 text-white hover:bg-green-600 border-green-600',
  missed: 'bg-red-500 text-white hover:bg-red-600 border-red-600',
  future: 'bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200',
  inactive: 'bg-slate-100 text-slate-500 hover:bg-slate-200 border-slate-200',
};

const DAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AttendanceCalendar({ memberId, isAdmin = false }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);

  // Schedule editor modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleType, setScheduleType] = useState('daily');
  const [scheduleDays, setScheduleDays] = useState([]);
  const [scheduleEnabled, setScheduleEnabled] = useState(true);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const data = await memberService.getCalendar(memberId, { month, year });
      setCalendarData(data);
      setScheduleType(data.schedule?.type || 'daily');
      setScheduleDays(data.schedule?.days || []);
      setScheduleEnabled(data.schedule?.enabled !== false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load attendance calendar'));
    } finally {
      setLoading(false);
    }
  }, [memberId, month, year]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const handlePrevMonth = () => {
    setSelectedDay(null);
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setSelectedDay(null);
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleCurrentMonth = () => {
    const today = new Date();
    setSelectedDay(null);
    setMonth(today.getMonth() + 1);
    setYear(today.getFullYear());
  };

  const toggleScheduleDay = (dayKey) => {
    setScheduleDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey]
    );
  };

  const handleSaveSchedule = async () => {
    if (scheduleType === 'custom' && scheduleDays.length === 0) {
      toast.error('Please select at least one expected attendance day');
      return;
    }

    setSavingSchedule(true);
    try {
      await memberService.updateSchedule(memberId, {
        type: scheduleType,
        days: scheduleType === 'custom' ? scheduleDays : [],
        enabled: scheduleEnabled,
      });
      toast.success('Attendance schedule updated');
      setScheduleModalOpen(false);
      await loadCalendar();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update schedule'));
    } finally {
      setSavingSchedule(false);
    }
  };

  // Determine blank cells before the 1st of the month (Sun = 0)
  const firstDayWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const leadingBlanks = Array.from({ length: firstDayWeekday }, (_, i) => i);

  return (
    <div className="space-y-5">
      {/* Stats Row */}
      <AttendanceStats stats={calendarData?.stats} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Calendar Grid */}
        <div className="card p-5 xl:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-semibold text-ink">
                {MONTH_NAMES[month - 1]} {year}
              </h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                Schedule:{' '}
                <span className="font-medium text-ink">
                  {formatSchedule(calendarData?.schedule)}
                </span>{' '}
                · Timezone: {calendarData?.timezone || 'Asia/Kolkata'}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {isAdmin && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Edit3}
                  onClick={() => setScheduleModalOpen(true)}
                >
                  Edit Schedule
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={handleCurrentMonth}>
                Today
              </Button>
              <div className="inline-flex items-center border border-line rounded-lg overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-2 hover:bg-slate-50 text-ink transition-colors"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-2 hover:bg-slate-50 text-ink border-l border-line transition-colors"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <Loader label="Loading attendance calendar..." />
          ) : (
            <>
              <div className="grid grid-cols-7 gap-2 mb-2">
                {DAY_HEADERS.map((label) => (
                  <div
                    key={label}
                    className="text-center text-xs font-semibold uppercase tracking-wide text-ink-secondary py-1"
                  >
                    {label}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {leadingBlanks.map((idx) => (
                  <div key={`blank-${idx}`} className="h-12 sm:h-14" />
                ))}

                {(calendarData?.calendarDates || []).map((entry) => {
                  const isSelected = selectedDay?.date === entry.date;
                  return (
                    <button
                      key={entry.date}
                      type="button"
                      onClick={() => setSelectedDay(entry)}
                      className={`relative h-12 sm:h-14 rounded-lg border text-sm font-semibold transition-all flex flex-col items-center justify-center ${
                        STATUS_STYLES[entry.status] || STATUS_STYLES.inactive
                      } ${isSelected ? 'ring-2 ring-offset-2 ring-slate-900 scale-[1.03]' : ''} ${
                        entry.isToday ? 'ring-2 ring-offset-1 ring-amber-400' : ''
                      }`}
                      title={`${entry.date} — ${entry.status}`}
                    >
                      <span>{entry.day}</span>
                      {entry.isToday && (
                        <span className="text-[9px] font-bold uppercase leading-none opacity-90">
                          Today
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-secondary">
                <LegendItem color="bg-green-500" label="Attended" />
                <LegendItem color="bg-red-500" label="Scheduled Day Missed" />
                <LegendItem color="bg-slate-200 border border-slate-300" label="Inactive / Not Scheduled" />
                <LegendItem color="bg-blue-200 border border-blue-300" label="Future Date" />
              </div>
            </>
          )}
        </div>

        {/* Selected Day Details Panel */}
        <div className="card p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <CalendarIcon className="w-4 h-4 text-brand" />
            <h4 className="text-sm font-semibold text-ink">Day Details</h4>
          </div>

          {!selectedDay ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-xs text-ink-secondary">
              <CalendarIcon className="w-8 h-8 text-slate-300 mb-2" />
              <p className="font-medium text-ink">Select a date on the calendar</p>
              <p className="mt-1">
                Click any date to inspect check-in time, schedule status, and membership coverage.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="pb-3 border-b border-line">
                <p className="text-base font-semibold text-ink">{formatDate(selectedDay.date, 'EEEE, dd MMM yyyy')}</p>
                <div className="mt-2">
                  {selectedDay.status === 'attended' && (
                    <span className="badge badge-active gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Attended
                    </span>
                  )}
                  {selectedDay.status === 'missed' && (
                    <span className="badge badge-expired gap-1">
                      <XCircle className="w-3.5 h-3.5" /> Scheduled Day Missed
                    </span>
                  )}
                  {selectedDay.status === 'future' && (
                    <span className="badge badge-info">Future Date</span>
                  )}
                  {selectedDay.status === 'inactive' && (
                    <span className="badge badge-neutral">Inactive / Not Scheduled</span>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Active Membership</span>
                  <span className="font-medium text-ink">
                    {selectedDay.hasActiveMembership ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Scheduled Day</span>
                  <span className="font-medium text-ink">
                    {selectedDay.isScheduled ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Counts Toward Consistency</span>
                  <span className="font-medium text-ink">
                    {selectedDay.isEligible ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>

              {selectedDay.attendance && (
                <div className="mt-3 p-3.5 rounded-lg bg-green-50 border border-green-200 space-y-2">
                  <p className="text-xs font-semibold text-green-900">Check-In Details</p>
                  <div className="flex items-center gap-2 text-xs text-green-800">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Checked in at {formatTime(selectedDay.attendance.checkInTime)}</span>
                  </div>
                  {selectedDay.attendance.checkedInBy?.name && (
                    <div className="flex items-center gap-2 text-xs text-green-800">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Recorded by {selectedDay.attendance.checkedInBy.name}</span>
                    </div>
                  )}
                </div>
              )}

              {selectedDay.status === 'missed' && (
                <div className="mt-3 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  Member had an active membership and was scheduled to attend on this day, but no
                  check-in was recorded.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Admin Schedule Edit Modal */}
      <Modal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Edit Attendance Schedule"
        subtitle="Changes immediately recalculate missed days, streaks, and consistency."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-line cursor-pointer">
              <input
                type="radio"
                checked={scheduleType === 'daily'}
                onChange={() => setScheduleType('daily')}
              />
              <span className="text-sm font-medium text-ink">Daily</span>
            </label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-line cursor-pointer">
              <input
                type="radio"
                checked={scheduleType === 'custom'}
                onChange={() => setScheduleType('custom')}
              />
              <span className="text-sm font-medium text-ink">Custom Weekly</span>
            </label>
          </div>

          {scheduleType === 'custom' && (
            <div>
              <p className="text-xs font-medium text-ink-secondary mb-2">Expected weekdays:</p>
              <div className="flex flex-wrap gap-2">
                {WEEKDAY_OPTIONS.map((day) => {
                  const selected = scheduleDays.includes(day.key);
                  return (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => toggleScheduleDay(day.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        selected
                          ? 'bg-brand text-white border-brand'
                          : 'bg-white text-ink-secondary border-line hover:bg-slate-50'
                      }`}
                    >
                      {day.full}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-sm text-ink pt-2">
            <input
              type="checkbox"
              checked={scheduleEnabled}
              onChange={(e) => setScheduleEnabled(e.target.checked)}
              className="rounded text-brand focus:ring-brand"
            />
            Schedule tracking enabled
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-line">
            <Button variant="secondary" onClick={() => setScheduleModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSchedule} loading={savingSchedule}>
              Save Schedule
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`w-3.5 h-3.5 rounded ${color}`} />
      <span>{label}</span>
    </span>
  );
}
