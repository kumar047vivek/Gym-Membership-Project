import api from './api';

export const dashboardService = {
  getOverview: async () => {
    const { data } = await api.get('/dashboard/overview');
    return data.data;
  },
  getAttendance: async () => {
    const { data } = await api.get('/dashboard/attendance');
    return data.data.days;
  },
  getRecentMembers: async () => {
    const { data } = await api.get('/dashboard/recent-members');
    return data.data.members;
  },
  getExpiringMemberships: async () => {
    const { data } = await api.get('/dashboard/expiring-memberships');
    return data.data.members;
  },
  getRecentActivities: async () => {
    const { data } = await api.get('/dashboard/recent-activities');
    return data.data.activities;
  },
};
