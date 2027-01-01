import api from './api';

export const membershipService = {
  listPlans: async (params) => {
    const { data } = await api.get('/plans', { params });
    return data.data.plans;
  },
  createPlan: async (payload) => {
    const { data } = await api.post('/plans', payload);
    return data.data.plan;
  },
  updatePlan: async (id, payload) => {
    const { data } = await api.put(`/plans/${id}`, payload);
    return data.data.plan;
  },
  togglePlanStatus: async (id, isActive) => {
    const { data } = await api.patch(`/plans/${id}/status`, { isActive });
    return data.data.plan;
  },
  listMemberships: async (params) => {
    const { data } = await api.get('/memberships', { params });
    return data.data;
  },
  assign: async (payload) => {
    const { data } = await api.post('/memberships/assign', payload);
    return data;
  },
  renew: async (id, payload) => {
    const { data } = await api.post(`/memberships/${id}/renew`, payload);
    return data;
  },
  getExpiring: async (params) => {
    const { data } = await api.get('/memberships/expiring', { params });
    return data.data.members;
  },
  getExpired: async (params) => {
    const { data } = await api.get('/memberships/expired', { params });
    return data.data;
  },
};
