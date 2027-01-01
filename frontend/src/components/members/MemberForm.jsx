import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Save } from 'lucide-react';
import Input from '../common/Input';
import Button from '../common/Button';
import { getTodayInputDate, toInputDate, WEEKDAY_OPTIONS } from '../../utils/dateUtils';
import { validateEmail, validatePhone } from '../../utils/validators';
import { formatCurrency } from '../../utils/formatters';

export default function MemberForm({
  mode = 'create',
  defaultValues = {},
  plans = [],
  potentialReferrers = [],
  onSubmit,
  onCancel,
  submitting = false,
}) {
  const isEdit = mode === 'edit';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: defaultValues.name || '',
      phone: defaultValues.phone || '',
      email: defaultValues.email || '',
      gender: defaultValues.gender || '',
      dateOfBirth: toInputDate(defaultValues.dateOfBirth),
      address: defaultValues.address || '',
      emergencyContact: defaultValues.emergencyContact || '',
      membershipPlanId: defaultValues.membershipPlanId?._id || defaultValues.membershipPlanId || '',
      membershipStartDate: toInputDate(defaultValues.membershipStartDate) || getTodayInputDate(),
      scheduleType: defaultValues.attendanceSchedule?.type || 'daily',
      scheduleDays: defaultValues.attendanceSchedule?.days || ['monday', 'wednesday', 'friday'],
      referredBy: defaultValues.referredBy?._id || defaultValues.referredBy || '',
    },
  });

  const [scheduleError, setScheduleError] = useState('');

  useEffect(() => {
    if (isEdit && defaultValues?._id) {
      reset({
        name: defaultValues.name || '',
        phone: defaultValues.phone || '',
        email: defaultValues.email || '',
        gender: defaultValues.gender || '',
        dateOfBirth: toInputDate(defaultValues.dateOfBirth),
        address: defaultValues.address || '',
        emergencyContact: defaultValues.emergencyContact || '',
      });
    }
  }, [isEdit, defaultValues, reset]);

  const scheduleType = watch('scheduleType');
  const scheduleDays = watch('scheduleDays') || [];

  const toggleDay = (dayKey) => {
    const current = new Set(scheduleDays);
    if (current.has(dayKey)) {
      current.delete(dayKey);
    } else {
      current.add(dayKey);
    }
    setValue('scheduleDays', Array.from(current));
    setScheduleError('');
  };

  const handleFormSubmit = (values) => {
    if (!isEdit && values.scheduleType === 'custom' && (!values.scheduleDays || values.scheduleDays.length === 0)) {
      setScheduleError('Please select at least one expected attendance day.');
      return;
    }

    const payload = {
      name: values.name.trim(),
      phone: values.phone.trim(),
      email: values.email?.trim() || '',
      gender: values.gender || '',
      dateOfBirth: values.dateOfBirth || null,
      address: values.address?.trim() || '',
      emergencyContact: values.emergencyContact?.trim() || '',
    };

    if (!isEdit) {
      payload.membershipPlanId = values.membershipPlanId;
      payload.membershipStartDate = values.membershipStartDate;
      payload.attendanceSchedule = {
        type: values.scheduleType,
        days: values.scheduleType === 'custom' ? values.scheduleDays : [],
        enabled: true,
      };
      if (values.referredBy) {
        payload.referredBy = values.referredBy;
      }
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* Personal Information */}
      <div className="card p-6">
        <h3 className="text-base font-semibold text-ink mb-4">Personal Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            required
            placeholder="e.g., Rahul Sharma"
            error={errors.name?.message}
            {...register('name', {
              required: 'Full name is required',
              maxLength: { value: 120, message: 'Name cannot exceed 120 characters' },
            })}
          />
          <Input
            label="Phone Number"
            required
            placeholder="e.g., 9876543210"
            error={errors.phone?.message}
            {...register('phone', {
              validate: validatePhone,
            })}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="e.g., rahul@example.com (optional)"
            error={errors.email?.message}
            {...register('email', {
              validate: validateEmail,
            })}
          />
          <div>
            <label htmlFor="gender" className="block text-sm font-medium text-ink mb-1.5">
              Gender
            </label>
            <select
              id="gender"
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              {...register('gender')}
            >
              <option value="">Select gender (optional)</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>
          <Input
            label="Date of Birth"
            type="date"
            error={errors.dateOfBirth?.message}
            {...register('dateOfBirth')}
          />
          <Input
            label="Emergency Contact"
            placeholder="Emergency phone number (optional)"
            error={errors.emergencyContact?.message}
            {...register('emergencyContact')}
          />
          <div className="md:col-span-2">
            <label htmlFor="address" className="block text-sm font-medium text-ink mb-1.5">
              Address
            </label>
            <textarea
              id="address"
              rows={2}
              placeholder="Residential address (optional)"
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              {...register('address')}
            />
          </div>
        </div>
      </div>

      {/* Membership & Schedule (Create Mode) */}
      {!isEdit && (
        <>
          <div className="card p-6">
            <h3 className="text-base font-semibold text-ink mb-4">Membership & Referral</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="membershipPlanId"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Membership Plan <span className="text-red-500">*</span>
                </label>
                <select
                  id="membershipPlanId"
                  className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand ${
                    errors.membershipPlanId ? 'border-red-400' : 'border-line'
                  }`}
                  {...register('membershipPlanId', {
                    required: 'Please select a membership plan',
                  })}
                >
                  <option value="">Select a plan</option>
                  {plans.map((plan) => (
                    <option key={plan._id} value={plan._id}>
                      {plan.name} — {plan.durationDays} days ({formatCurrency(plan.price)})
                    </option>
                  ))}
                </select>
                {errors.membershipPlanId && (
                  <p className="mt-1 text-xs text-red-600">{errors.membershipPlanId.message}</p>
                )}
              </div>

              <Input
                label="Membership Start Date"
                type="date"
                required
                error={errors.membershipStartDate?.message}
                {...register('membershipStartDate', {
                  required: 'Start date is required',
                })}
              />

              <div className="md:col-span-2">
                <label htmlFor="referredBy" className="block text-sm font-medium text-ink mb-1.5">
                  Referred By (optional)
                </label>
                <select
                  id="referredBy"
                  className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  {...register('referredBy')}
                >
                  <option value="">No referrer</option>
                  {potentialReferrers.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.memberCode} · {m.phone})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-ink-secondary mt-1">
                  The referrer will receive loyalty bonus points once a paid membership activates.
                </p>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="text-base font-semibold text-ink mb-1">Attendance Schedule</h3>
            <p className="text-xs text-ink-secondary mb-4">
              Used to accurately calculate missed scheduled days, streaks, and consistency.
            </p>
            <div className="flex flex-wrap gap-3 mb-4">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-line cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  value="daily"
                  className="text-brand focus:ring-brand"
                  {...register('scheduleType')}
                />
                <span className="text-sm font-medium text-ink">Daily (every day)</span>
              </label>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-line cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  value="custom"
                  className="text-brand focus:ring-brand"
                  {...register('scheduleType')}
                />
                <span className="text-sm font-medium text-ink">Custom weekly schedule</span>
              </label>
            </div>

            {scheduleType === 'custom' && (
              <div>
                <p className="text-xs font-medium text-ink-secondary mb-2">
                  Select expected attendance days:
                </p>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_OPTIONS.map((day) => {
                    const selected = scheduleDays.includes(day.key);
                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => toggleDay(day.key)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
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
                {scheduleError && <p className="mt-2 text-xs text-red-600">{scheduleError}</p>}
              </div>
            )}
          </div>
        </>
      )}

      <div className="flex items-center justify-end gap-3">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" icon={Save} loading={submitting}>
          {isEdit ? 'Save Changes' : 'Register Member'}
        </Button>
      </div>
    </form>
  );
}
