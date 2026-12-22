import { apiClient } from './api/apiClient';

/** Định dạng ảnh backend chấp nhận (POST /api/upload) */
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

/** Dung lượng ảnh tối đa backend cho phép: 5MB */
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

/** Thông tin tối thiểu của 1 ảnh cần upload (tương thích Asset của react-native-image-picker) */
export interface UploadableImage {
  uri?: string;
  type?: string;
  fileName?: string;
  fileSize?: number;
}

/**
 * Kiểm tra ảnh trước khi upload.
 * @returns thông báo lỗi nếu không hợp lệ, `null` nếu hợp lệ
 */
export const validateImage = (image: UploadableImage): string | null => {
  if (!image.uri) return 'Không đọc được ảnh đã chọn.';
  if (image.type && !ACCEPTED_IMAGE_TYPES.includes(image.type.toLowerCase())) {
    return 'Chỉ chấp nhận ảnh định dạng PNG, JPG hoặc WEBP.';
  }
  if (image.fileSize && image.fileSize > MAX_IMAGE_SIZE) {
    return 'Kích thước ảnh không được vượt quá 5MB.';
  }
  return null;
};

export const uploadService = {
  /**
   * Tải 1 ảnh lên máy chủ qua POST /api/upload (form-data key: `image`)
   * @returns URL ảnh đã upload
   */
  async uploadImage(image: UploadableImage): Promise<string> {
    const error = validateImage(image);
    if (error) throw new Error(error);

    const rawType = (image.type || 'image/jpeg').toLowerCase();
    // BE chỉ chấp nhận image/jpeg, image/png, image/webp (không nhận image/jpg)
    const type = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
    const extension = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
    const formData = new FormData();
    formData.append('image', {
      uri: image.uri,
      type,
      name: image.fileName || `photo-${Date.now()}.${extension}`,
    } as any);

    const res = await apiClient.post<any>('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      // Ảnh lớn qua mạng chậm có thể vượt timeout mặc định 30 giây
      timeout: 120000,
    });

    const url = res.data?.url || res.data?.data?.url;
    if (!url) throw new Error('Máy chủ không trả về đường dẫn ảnh.');
    return url;
  },
};
