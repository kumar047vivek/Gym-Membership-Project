import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Save } from 'lucide-react';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';

export default function MembershipForm({
  isOpen,
  onClose,
  plan = null,
  onSubmit,
  submitting = false,
}) {
  const isEdit = Boolean(plan?._id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      description: '',
      durationDays: 30,
      price: 1000,
      isActive: true,
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        name: plan?.name || '',
        description: plan?.description || '',
        durationDays: plan?.durationDays ?? 30,
        price: plan?.price ?? 1000,
        isActive: plan?.isActive !== false,
      });
    }
  }, [isOpen, plan, reset]);

  const handleFormSubmit = (values) => {
    onSubmit({
      name: values.name.trim(),
      description: values.description?.trim() || '',
      durationDays: parseInt(values.durationDays, 10),
      price: Number(values.price),
      isActive: Boolean(values.isActive),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Membership Plan' : 'Create Membership Plan'}
      subtitle={
        isEdit
          ? 'Updates apply to future assignments; historical records remain unchanged.'
          : 'Add a new membership plan for gym registrations and renewals.'
      }
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <Input
          label="Plan Name"
          required
          placeholder="e.g., Quarterly"
          error={errors.name?.message}
          {...register('name', {
            required: 'Plan name is required',
            maxLength: { value: 80, message: 'Cannot exceed 80 characters' },
          })}
        />

        <div>
          <label htmlFor="planDescription" className="block text-sm font-medium text-ink mb-1.5">
            Description
          </label>
          <textarea
            id="planDescription"
            rows={3}
            placeholder="Describe what this plan includes..."
            className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            {...register('description')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Duration (Days)"
            type="number"
            min="1"
            step="1"
            required
            error={errors.durationDays?.message}
            {...register('durationDays', {
              required: 'Duration is required',
              min: { value: 1, message: 'Must be at least 1 day' },
            })}
          />
          <Input
            label="Price (INR)"
            type="number"
            min="0"
            step="1"
            required
            error={errors.price?.message}
            {...register('price', {
              required: 'Price is required',
              min: { value: 0, message: 'Price cannot be negative' },
            })}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="rounded text-brand focus:ring-brand"
            {...register('isActive')}
          />
          Plan is active and available for assignment
        </label>

        <div className="flex justify-end gap-3 pt-4 border-t border-line">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" icon={Save} loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Plan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
