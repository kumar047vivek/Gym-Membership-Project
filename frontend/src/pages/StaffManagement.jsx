import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Power, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/dateUtils';
import { getErrorMessage } from '../utils/formatters';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import EmptyState from '../components/common/EmptyState';
import Loader from '../components/common/Loader';

export default function StaffManagement() {
  const { user: currentUser } = useAuth();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [submitting, setSubmitting] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authService.listStaff({ limit: 50 });
      setStaffList(data.staff || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load staff accounts'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const openCreateModal = () => {
    setEditingStaff(null);
    setForm({ name: '', email: '', password: '', role: 'staff' });
    setModalOpen(true);
  };

  const openEditModal = (staff) => {
    setEditingStaff(staff);
    setForm({ name: staff.name, email: staff.email, password: '', role: staff.role });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingStaff) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
        };
        if (form.password.trim()) {
          payload.password = form.password;
        }
        await authService.updateStaff(editingStaff._id, payload);
        toast.success('Staff account updated');
      } else {
        await authService.createStaff({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        });
        toast.success('Staff account created');
      }
      setModalOpen(false);
      await loadStaff();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save staff account'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      await authService.toggleStaffStatus(toggleTarget._id, !toggleTarget.isActive);
      toast.success(
        `${toggleTarget.name} ${!toggleTarget.isActive ? 'activated' : 'deactivated'}`
      );
      setToggleTarget(null);
      await loadStaff();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update account status'));
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Staff Management</h2>
          <p className="text-sm text-ink-secondary">
            Admin-only portal to manage gym owner and staff login accounts
          </p>
        </div>
        <Button icon={Plus} onClick={openCreateModal}>
          Add Staff Account
        </Button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Loader label="Loading staff accounts..." />
        ) : staffList.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No staff accounts found"
            description="Create a staff account to grant gym desk access."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="table-header">Name</th>
                  <th className="table-header">Email</th>
                  <th className="table-header">Role</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Created</th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((staff) => {
                  const isSelf = staff._id === currentUser?._id;
                  return (
                    <tr key={staff._id} className="hover:bg-slate-50/70">
                      <td className="table-cell font-medium text-ink">
                        {staff.name}
                        {isSelf && (
                          <span className="ml-2 text-[11px] font-medium text-brand">(You)</span>
                        )}
                      </td>
                      <td className="table-cell text-ink-secondary">{staff.email}</td>
                      <td className="table-cell">
                        <span
                          className={
                            staff.role === 'admin'
                              ? 'badge bg-purple-100 text-purple-800'
                              : 'badge badge-info'
                          }
                        >
                          {staff.role}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={staff.isActive ? 'badge badge-active' : 'badge badge-expired'}>
                          {staff.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="table-cell text-ink-secondary whitespace-nowrap">
                        {formatDate(staff.createdAt)}
                      </td>
                      <td className="table-cell text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(staff)}
                            className="p-1.5 rounded-lg text-ink-secondary hover:bg-slate-100 hover:text-blue-600"
                            title="Edit staff"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setToggleTarget(staff)}
                              className={`p-1.5 rounded-lg text-ink-secondary ${
                                staff.isActive
                                  ? 'hover:bg-red-50 hover:text-red-600'
                                  : 'hover:bg-green-50 hover:text-brand'
                              }`}
                              title={staff.isActive ? 'Deactivate' : 'Activate'}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStaff ? 'Edit Staff Account' : 'Create Staff Account'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Email Address"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          />
          <Input
            label={editingStaff ? 'New Password (leave blank to keep current)' : 'Password'}
            type="password"
            required={!editingStaff}
            minLength={8}
            placeholder="Minimum 8 characters"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
          />
          <div>
            <label htmlFor="staffRole" className="block text-sm font-medium text-ink mb-1.5">
              Role
            </label>
            <select
              id="staffRole"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              disabled={editingStaff?._id === currentUser?._id}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand disabled:bg-slate-50"
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-line">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingStaff ? 'Save Changes' : 'Create Account'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleStatus}
        variant={toggleTarget?.isActive ? 'danger' : 'primary'}
        title={toggleTarget?.isActive ? 'Deactivate Staff Account' : 'Activate Staff Account'}
        message={
          toggleTarget?.isActive
            ? `Deactivate ${toggleTarget.name}? They will no longer be able to log in or access FitTrack.`
            : `Reactivate ${toggleTarget?.name}'s login access?`
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        loading={toggling}
      />
    </div>
  );
}
