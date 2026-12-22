/**
 * Kiểu dữ liệu cho Trợ lý AI (chat + gợi ý/tối ưu lịch trình).
 * Khớp với các API /ai/chat, /ai/suggest, /ai/optimize/:tripId của backend.
 */

// Vai trò người gửi tin nhắn: 'user' = người dùng, 'model' | 'assistant' = AI (Gemini)
export type AIChatRole = 'user' | 'model' | 'assistant';

// Một đoạn văn bản trong tin nhắn (định dạng của Gemini: mỗi tin nhắn gồm nhiều parts)
export interface AIChatPart {
  text: string;
}

/**
 * Một tin nhắn trong lịch sử chat trả về từ GET /ai/chat (lưu trong DB).
 */
export interface AIChatHistoryItem {
  _id?: string;
  role: AIChatRole;
  parts: AIChatPart[]; 
  createdAt?: string;
}

/**
 * Tin nhắn dùng để hiển thị trên giao diện (đã chuyển đổi từ dữ liệu server).
 */
export interface AIChatMessageUI {
  id: string; 
  role: AIChatRole;
  text: string; 
  createdAt: string;
  status?: 'sending' | 'sent' | 'error'; 
  isItinerary?: boolean; 
}
/**
 * Dữ liệu gửi khi chat: POST /ai/chat
 * Chỉ cần gửi tin nhắn, backend tự lấy lịch sử hội thoại từ DB.
 */
export interface SendChatPayload {
  message: string;
}

// Kết quả trả về khi chat: reply là câu trả lời của AI
export interface SendChatResponse {
  reply: string;
  success?: boolean;
  message?: string;
}

/**
 * Một địa điểm trong lịch trình AI gợi ý.
 * Backend hiện chỉ trả placeType, placeId, order, note.
 * Các trường name, price, address, image, timeSlot là tùy chọn (chưa có từ backend).
 */
export interface AISuggestPlace {
  placeType: 'Hotel' | 'Attraction' | 'Restaurant' | 'Cafe' | string;
  placeId: string;
  note?: string;
  order?: number;
  timeSlot?: string;
  name?: string;
  price?: number;
  address?: string;
  image?: string;
}

// Lịch trình của một ngày trong gợi ý AI
export interface AISuggestDay {
  day: number; 
  places: AISuggestPlace[];
}

// Thành phố mà AI nhận diện được cho lịch trình
export interface AISuggestCity {
  _id: string; 
  name: string;
  image?: string;
}

/**
 * Kết quả trả về từ POST /ai/suggest (chưa lưu DB, dùng để xem trước).
 */
export interface AISuggestResponse {
  success: boolean;
  city: AISuggestCity;
  suggestedTitle: string; 
  estimatedTotalCost: number; 
  schedule: AISuggestDay[]; 
}

/**
 * Dữ liệu gửi lên POST /ai/suggest.
 * - Sinh lịch trình mới: truyền cityId, ngày, ngân sách, sở thích.
 * - Bóc tách từ chat: truyền notes (nội dung tin nhắn AI) và isParse = true.
 */
export interface AISuggestPayload {
  cityId?: string; 
  startDate?: string;
  endDate?: string;
  budget?: string; 
  preferences?: string; 
  notes?: string; 
  isParse?: boolean; 
}

/**
 * Dữ liệu gửi lên POST /ai/optimize/:tripId (tối ưu thứ tự di chuyển).
 */
export interface AIOptimizePayload {
  notes?: string;
  preview?: boolean;
  optimizedSchedule?: any[];
}

/**
 * Kết quả preview từ POST /ai/optimize/:tripId (preview=true, chưa lưu DB).
 * placeId ở đây chỉ là chuỗi ID (không populate), nên FE cần tự tra tên địa điểm
 * từ trip chi tiết đang có để hiển thị.
 */
export interface AIOptimizePreviewResponse {
  _id: string;
  title: string;
  schedule: AISuggestDay[];
  preview: boolean;
}
