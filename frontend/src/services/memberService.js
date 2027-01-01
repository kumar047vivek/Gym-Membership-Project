import api from './api';

export const memberService = {
  list: async (params) => {
    const { data } = await api.get('/members', { params });
    return data.data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/members/${id}`);
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/members', payload);
    return data.data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/members/${id}`, payload);
    return data.data.member;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/members/${id}`);
    return data;
  },
  getAttendance: async (id, params) => {
    const { data } = await api.get(`/members/${id}/attendance`, { params });
    return data.data;
  },
  getCalendar: async (id, { month, year }) => {
    const { data } = await api.get(`/members/${id}/attendance/calendar`, {
      params: { month, year },
    });
    return data.data;
  },
  updateSchedule: async (id, payload) => {
    const { data } = await api.put(`/members/${id}/attendance-schedule`, payload);
    return data.data.attendanceSchedule;
  },
  getLoyalty: async (id, params) => {
    const { data } = await api.get(`/members/${id}/loyalty`, { params });
    return data.data;
  },
  getReferrals: async (id) => {
    const { data } = await api.get(`/members/${id}/referrals`);
    return data.data;
  },
};
