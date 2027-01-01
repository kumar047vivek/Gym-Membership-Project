import api from './api';

export const authService = {
  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return data.data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },
  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  listStaff: async (params) => {
    const { data } = await api.get('/staff', { params });
    return data.data;
  },
  createStaff: async (payload) => {
    const { data } = await api.post('/staff', payload);
    return data.data.staff;
  },
  updateStaff: async (id, payload) => {
    const { data } = await api.put(`/staff/${id}`, payload);
    return data.data.staff;
  },
  toggleStaffStatus: async (id, isActive) => {
    const { data } = await api.patch(`/staff/${id}/status`, { isActive });
    return data.data.staff;
  },
};
