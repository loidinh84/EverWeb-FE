import api from "./api";

/**
 * Service giao tiếp với module AI Trợ lý Kế hoạch Cưới ở Backend
 */
export const aiApi = {
  /**
   * Gửi tin nhắn chat nhanh (quick chat hoặc truyền mảng messages)
   * @param {Object} payload
   * @param {string} [payload.message] - Tin nhắn đơn
   * @param {Array<{role: string, content: string}>} [payload.messages] - Lịch sử trò chuyện
   * @param {string} [payload.weddingId] - ID đám cưới (để nhúng ngữ cảnh)
   * @param {'gemini'|'openai'} [payload.provider] - Chọn "gemini" hoặc "openai"
   * @param {string} [payload.model] - Tên model
   */
  async chat(payload) {
    const response = await api.post("/ai/chat", payload);
    return response.data;
  },

  /**
   * Chat theo phiên lưu trữ (lưu vào database)
   * @param {Object} payload
   * @param {string} [payload.sessionId] - ID phiên chat hiện tại (nếu có)
   * @param {string} payload.weddingId - ID đám cưới
   * @param {string} payload.message - Nội dung tin nhắn
   * @param {'gemini'|'openai'} [payload.provider]
   */
  async sessionChat(payload) {
    const response = await api.post("/ai/session-chat", payload);
    return response.data;
  },

  /**
   * Lấy nội dung System Prompt của Trợ lý Kế hoạch Cưới
   * @param {string} [weddingId] - ID đám cưới (tùy chọn)
   */
  async getSystemPrompt(weddingId) {
    const response = await api.get("/ai/prompt", {
      params: weddingId ? { weddingId } : {},
    });
    return response.data;
  },

  /**
   * Thực thi AI Tool (VD: submit_guest_rsvp) sau khi người dùng xác nhận
   * @param {Object} payload
   */
  async executeTool(payload) {
    const response = await api.post("/ai/tools/execute", payload);
    return response.data?.data ?? response.data;
  },

  async listPrompts(mode) {
    const response = await api.get("/ai/training/prompts", {
      params: mode ? { mode } : {},
    });
    return response.data?.data ?? [];
  },

  async createPrompt(payload) {
    const response = await api.post("/ai/training/prompts", payload);
    return response.data?.data;
  },

  async activatePrompt(id) {
    const response = await api.patch(`/ai/training/prompts/${id}/activate`);
    return response.data?.data;
  },

  async listKnowledge() {
    const response = await api.get("/ai/training/knowledge");
    return response.data?.data ?? [];
  },

  async createKnowledge(payload) {
    const response = await api.post("/ai/training/knowledge", payload);
    return response.data?.data;
  },

  async updateKnowledge(id, payload) {
    const response = await api.patch(`/ai/training/knowledge/${id}`, payload);
    return response.data?.data;
  },

  async deleteKnowledge(id) {
    const response = await api.delete(`/ai/training/knowledge/${id}`);
    return response.data?.data;
  },

  async searchKnowledge(query, mode = "owner") {
    const response = await api.post("/ai/training/search", { query, mode });
    return response.data?.data ?? [];
  },

  async exportTrainingJsonl() {
    const response = await api.get("/ai/training/export-jsonl");
    return response.data?.data;
  },
};

export default aiApi;

