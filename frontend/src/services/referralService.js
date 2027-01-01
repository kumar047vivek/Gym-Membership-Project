import api from './api';

export const referralService = {
  list: async (params) => {
    const { data } = await api.get('/referrals', { params });
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/referrals', payload);
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/referrals/${id}`);
    return data.data.referral;
  },
};
