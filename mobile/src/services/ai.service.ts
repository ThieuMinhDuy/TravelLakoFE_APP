import { apiClient } from './api/apiClient';
import { API_URLS } from '@constants/apiUrls';
import type {
  AIChatHistoryItem,
  SendChatPayload,
  SendChatResponse,
  AISuggestPayload,
  AISuggestResponse,
  AIOptimizePayload,
  AIOptimizePreviewResponse,
} from '@appTypes';

// Các API gọi Gemini (kèm cold start server) thường cần thời gian phản hồi lâu hơn mức mặc định 30s
const AI_REQUEST_TIMEOUT = 90000;

export const aiService = {
  /**
   * GET /api/ai/chat
   * Lấy lịch sử trò chuyện của user hiện tại
   */
  async getChatHistory(): Promise<AIChatHistoryItem[]> {
    const res = await apiClient.get<any>(API_URLS.AI.CHAT);
    const data = res.data;

    if (Array.isArray(data)) {
      return data;
    }
    if (Array.isArray(data?.data)) {
      return data.data;
    }
    if (Array.isArray(data?.messages)) {
      return data.messages;
    }
    return [];
  },

  /**
   * POST /api/ai/chat
   * Gửi tin nhắn đến Gemini AI
   */
  async sendMessage(payload: SendChatPayload): Promise<SendChatResponse> {
    const res = await apiClient.post<any>(API_URLS.AI.CHAT, payload, {
      timeout: AI_REQUEST_TIMEOUT,
    });
    const data = res.data;

    if (typeof data?.reply === 'string') {
      return { reply: data.reply, success: true };
    }
    if (typeof data?.data?.reply === 'string') {
      return { reply: data.data.reply, success: true };
    }
    if (typeof data?.message === 'string') {
      return { reply: data.message, success: true };
    }

    return {
      reply: typeof data === 'string' ? data : 'Rất tiếc, AI tạm thời không thể phản hồi.',
      success: true,
    };
  },

  /**
   * DELETE /api/ai/chat
   * Xóa toàn bộ lịch sử trò chuyện
   */
  async clearChatHistory(): Promise<{ message: string }> {
    const res = await apiClient.delete<any>(API_URLS.AI.CHAT);
    const data = res.data;
    return {
      message: data?.message || data?.data?.message || 'Đã xóa lịch sử trò chuyện thành công.',
    };
  },

  /**
   * POST /api/ai/suggest
   * Bóc tách hoặc gợi ý lịch trình thông minh dạng JSON
   */
  async suggestItinerary(payload: AISuggestPayload): Promise<AISuggestResponse> {
    const res = await apiClient.post<any>(API_URLS.AI.SUGGEST, payload, {
      timeout: AI_REQUEST_TIMEOUT,
    });
    const data = res.data;

    if (data?.data?.schedule) {
      return data.data as AISuggestResponse;
    }
    return data as AISuggestResponse;
  },

  /**
   * POST /api/ai/optimize/{tripId}
   * Tối ưu hóa thứ tự di chuyển của chuyến đi
   */
  async optimizeTrip(tripId: string, payload: AIOptimizePayload): Promise<any> {
    const res = await apiClient.post<any>(API_URLS.AI.OPTIMIZE(tripId), payload, {
      timeout: AI_REQUEST_TIMEOUT,
    });
    return res.data;
  },

  /**
   * POST /api/ai/optimize/{tripId}?preview=true
   * Lấy bản xem trước thứ tự tối ưu, chưa lưu vào DB
   */
  async previewOptimizeTrip(
    tripId: string,
    payload: AIOptimizePayload,
  ): Promise<AIOptimizePreviewResponse> {
    const res = await apiClient.post<AIOptimizePreviewResponse>(
      API_URLS.AI.OPTIMIZE(tripId),
      { ...payload, preview: true },
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data;
  },
};

