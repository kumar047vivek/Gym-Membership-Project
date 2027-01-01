import api from './api';

export const loyaltyService = {
  getSettings: async () => {
    const { data } = await api.get('/loyalty/settings');
    return data.data.settings;
  },
  updateSettings: async (payload) => {
    const { data } = await api.put('/loyalty/settings', payload);
    return data.data.settings;
  },
  adjustPoints: async (payload) => {
    const { data } = await api.post('/loyalty/adjust', payload);
    return data;
  },
  listTransactions: async (params) => {
    const { data } = await api.get('/loyalty/transactions', { params });
    return data.data;
  },
  getMemberHistory: async (memberId, params) => {
    const { data } = await api.get(`/loyalty/member/${memberId}`, { params });
    return data.data;
  },
};
