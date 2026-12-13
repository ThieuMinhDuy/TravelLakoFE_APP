/**
 * Kiểu dữ liệu cho Trợ lý AI (chat + gợi ý/tối ưu lịch trình).
 * Khớp với các API /ai/chat, /ai/suggest, /ai/optimize/:tripId của backend.
 */

// Vai trò người gửi tin nhắn: 'user' = người dùng, 'model' = AI (Gemini)
export type AIChatRole = 'user' | 'model';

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
  parts: AIChatPart[]; // Nội dung tin nhắn, ghép các parts lại để hiển thị
  createdAt?: string;
}

/**
 * Tin nhắn dùng để hiển thị trên giao diện (đã chuyển đổi từ dữ liệu server).
 */
export interface AIChatMessageUI {
  id: string; // ID duy nhất để render list và đánh dấu trạng thái "Đã lưu"
  role: AIChatRole;
  text: string; // Nội dung đã ghép từ parts
  createdAt: string;
  status?: 'sending' | 'sent' | 'error'; // Trạng thái gửi (dùng cho tin nhắn của user)
  isItinerary?: boolean; // Đánh dấu tin nhắn là lịch trình để hiện nút "Lưu lịch trình"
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
  placeType: 'Hotel' | 'Attraction' | 'Restaurant' | 'Cafe' | string; // Loại địa điểm
  placeId: string; // ID địa điểm trong DB
  order: number; // Thứ tự đi trong ngày (0, 1, 2...)
  note?: string; // Gợi ý/ghi chú của AI cho địa điểm này
  timeSlot?: string;
  name?: string;
  price?: number;
  address?: string;
  image?: string;
}

// Lịch trình của một ngày trong gợi ý AI
export interface AISuggestDay {
  day: number; // Số thứ tự ngày (1, 2, 3...)
  places: AISuggestPlace[];
}

// Thành phố mà AI nhận diện được cho lịch trình
export interface AISuggestCity {
  _id: string; // Bắt buộc có để tạo chuyến đi (POST /trips)
  name: string;
  image?: string;
}

/**
 * Kết quả trả về từ POST /ai/suggest (chưa lưu DB, dùng để xem trước).
 */
export interface AISuggestResponse {
  success: boolean;
  city: AISuggestCity;
  suggestedTitle: string; // Tên chuyến đi do AI gợi ý
  estimatedTotalCost: number; // Tổng chi phí ước tính (VNĐ), dùng làm ngân sách chuyến đi
  schedule: AISuggestDay[]; // Lịch trình theo từng ngày
}

/**
 * Dữ liệu gửi lên POST /ai/suggest.
 * - Sinh lịch trình mới: truyền cityId, ngày, ngân sách, sở thích.
 * - Bóc tách từ chat: truyền notes (nội dung tin nhắn AI) và isParse = true.
 */
export interface AISuggestPayload {
  cityId?: string; // ID thành phố (không bắt buộc nếu notes có tên thành phố)
  startDate?: string;
  endDate?: string;
  budget?: string; // 'Tiết kiệm' | 'Trung bình' | 'Sang trọng'
  preferences?: string; // Sở thích du lịch
  notes?: string; // Lời nhắn thêm, hoặc văn bản lịch trình cần bóc tách
  isParse?: boolean; // true = bóc tách lịch trình từ chat, false = sinh mới
}

/**
 * Dữ liệu gửi lên POST /ai/optimize/:tripId (tối ưu thứ tự di chuyển).
 */
export interface AIOptimizePayload {
  notes?: string; // Yêu cầu tối ưu đặc biệt của người dùng
  preview?: boolean; // true = chỉ xem trước, false = lưu vào DB
  optimizedSchedule?: any[]; // Lịch trình đã xem trước, gửi kèm khi lưu để không gọi AI lần nữa
}
