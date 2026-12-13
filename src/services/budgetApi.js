import api from "./api";

export const budgetApi = {
  async getOverview(weddingId) {
    const res = await api.get(`/budget/${weddingId}`);
    return res.data?.data ?? res.data;
  },

  async updateTotalBudget(weddingId, total_budget) {
    const res = await api.patch(`/budget/${weddingId}/total`, { total_budget });
    return res.data?.data ?? res.data;
  },

  async seedDefaults(weddingId, total_budget) {
    const res = await api.post(`/budget/${weddingId}/seed-defaults`, {
      total_budget,
    });
    return res.data?.data ?? res.data;
  },

  async createCategory(weddingId, payload) {
    const res = await api.post(`/budget/${weddingId}/categories`, payload);
    return res.data?.data ?? res.data;
  },

  async updateCategory(weddingId, catId, payload) {
    const res = await api.patch(
      `/budget/${weddingId}/categories/${catId}`,
      payload
    );
    return res.data?.data ?? res.data;
  },

  async deleteCategory(weddingId, catId) {
    const res = await api.delete(`/budget/${weddingId}/categories/${catId}`);
    return res.data?.data ?? res.data;
  },

  async createExpense(weddingId, payload) {
    const res = await api.post(`/budget/${weddingId}/expenses`, payload);
    return res.data?.data ?? res.data;
  },

  async updateExpense(weddingId, expId, payload) {
    const res = await api.patch(
      `/budget/${weddingId}/expenses/${expId}`,
      payload
    );
    return res.data?.data ?? res.data;
  },

  async deleteExpense(weddingId, expId) {
    const res = await api.delete(`/budget/${weddingId}/expenses/${expId}`);
    return res.data?.data ?? res.data;
  },
};

export default budgetApi;
