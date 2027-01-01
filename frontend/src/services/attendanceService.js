import api from './api';

export const attendanceService = {
  checkIn: async (memberId) => {
    const { data } = await api.post('/attendance/check-in', { memberId });
    return data;
  },
  getToday: async () => {
    const { data } = await api.get('/attendance/today');
    return data.data;
  },
  list: async (params) => {
    const { data } = await api.get('/attendance', { params });
    return data.data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/attendance/${id}`);
    return data.data.record;
  },
};
