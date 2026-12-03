import api from "./api";

const adminApi = {
  async getOverview() {
    const res = await api.get("/admin/overview");
    return res.data?.data;
  },

  async listUsers(params = {}) {
    const res = await api.get("/admin/users", { params });
    return res.data?.data;
  },

  async updateUser(id, payload) {
    const res = await api.patch(`/admin/users/${id}`, payload);
    return res.data;
  },

  async listWeddings(params = {}) {
    const res = await api.get("/admin/weddings", { params });
    return res.data?.data;
  },

  async listOrders(params = {}) {
    const res = await api.get("/admin/orders", { params });
    return res.data?.data;
  },

  async approveOrder(id) {
    const res = await api.post(`/admin/orders/${id}/approve`);
    return res.data;
  },

  async rejectOrder(id, reason = "") {
    const res = await api.post(`/admin/orders/${id}/reject`, { reason });
    return res.data;
  },

  async getAiOps() {
    const res = await api.get("/admin/ai-ops");
    return res.data?.data;
  },

  async updateAiSettings(payload) {
    const res = await api.patch("/admin/ai-ops/settings", payload);
    return res.data;
  },

  async listPhotoReports(params = {}) {
    const res = await api.get("/admin/photo-reports", { params });
    return res.data?.data;
  },

  async resolvePhotoReport(id, action) {
    const res = await api.post(`/admin/photo-reports/${id}/resolve`, { action });
    return res.data;
  },

  async listAuditLogs(params = {}) {
    const res = await api.get("/admin/audit-logs", { params });
    return res.data?.data;
  },

  async listFeedbacks(params = {}) {
    const res = await api.get("/admin/feedbacks", { params });
    return res.data?.data;
  },

  async updateFeedback(id, payload) {
    const res = await api.patch(`/admin/feedbacks/${id}`, payload);
    return res.data;
  },

  // --- NHÓM 3: MASTER DATA & CẤU HÌNH ---
  async listInvitationTemplates() {
    const res = await api.get("/admin/invitation-templates");
    return res.data?.data || [];
  },

  async createInvitationTemplate(payload) {
    const res = await api.post("/admin/invitation-templates", payload);
    return res.data;
  },

  async updateInvitationTemplate(id, payload) {
    const res = await api.patch(`/admin/invitation-templates/${id}`, payload);
    return res.data;
  },

  async deleteInvitationTemplate(id) {
    const res = await api.delete(`/admin/invitation-templates/${id}`);
    return res.data;
  },

  async listBudgetTemplates() {
    const res = await api.get("/admin/budget-templates");
    return res.data?.data || { items: [], totalPercent: 0 };
  },

  async createBudgetTemplate(payload) {
    const res = await api.post("/admin/budget-templates", payload);
    return res.data;
  },

  async updateBudgetTemplate(id, payload) {
    const res = await api.patch(`/admin/budget-templates/${id}`, payload);
    return res.data;
  },

  async deleteBudgetTemplate(id) {
    const res = await api.delete(`/admin/budget-templates/${id}`);
    return res.data;
  },

  async listTaskTemplates() {
    const res = await api.get("/admin/task-templates");
    return res.data?.data || [];
  },

  async createTaskTemplate(payload) {
    const res = await api.post("/admin/task-templates", payload);
    return res.data;
  },

  async deleteTaskTemplate(id) {
    const res = await api.delete(`/admin/task-templates/${id}`);
    return res.data;
  },

  async addTaskTemplateItem(templateId, payload) {
    const res = await api.post(`/admin/task-templates/${templateId}/items`, payload);
    return res.data;
  },

  async deleteTaskTemplateItem(itemId) {
    const res = await api.delete(`/admin/task-template-items/${itemId}`);
    return res.data;
  },

  async listServiceCategories() {
    const res = await api.get("/admin/service-categories");
    return res.data?.data || [];
  },

  async createServiceCategory(payload) {
    const res = await api.post("/admin/service-categories", payload);
    return res.data;
  },

  async updateServiceCategory(id, payload) {
    const res = await api.patch(`/admin/service-categories/${id}`, payload);
    return res.data;
  },

  async deleteServiceCategory(id) {
    const res = await api.delete(`/admin/service-categories/${id}`);
    return res.data;
  },

  async listSystemSettings() {
    const res = await api.get("/admin/settings");
    return res.data?.data || [];
  },

  async upsertSystemSetting(key, value) {
    const res = await api.put(`/admin/settings/${encodeURIComponent(key)}`, { value });
    return res.data;
  },

  async deleteSystemSetting(key) {
    const res = await api.delete(`/admin/settings/${encodeURIComponent(key)}`);
    return res.data;
  },
};

export default adminApi;

