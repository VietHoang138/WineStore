const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SERVER_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

// Ảnh SVG dự phòng cục bộ (không phụ thuộc URL bên ngoài)
export const LOCAL_WINE_PLACEHOLDER =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='400' viewBox='0 0 300 400'><rect width='300' height='400' fill='%23f7f4f0'/><text x='150' y='195' font-size='64' text-anchor='middle' dominant-baseline='middle'>🍷</text><text x='150' y='255' font-family='sans-serif' font-size='16' fill='%23722f37' text-anchor='middle'>WineStore</text></svg>";

/**
 * Chuyển đường dẫn ảnh từ API/Database (vd: "Images/Products/sp1.jpg")
 * thành địa chỉ tĩnh phục vụ trực tiếp từ Backend ("http://localhost:5000/Images/Products/sp1.jpg")
 */
export const getImageUrl = (imagePath) => {
  if (!imagePath || typeof imagePath !== 'string' || !imagePath.trim()) {
    return LOCAL_WINE_PLACEHOLDER;
  }

  const normalized = imagePath.trim().replace(/\\/g, '/');

  if (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('data:')
  ) {
    return normalized;
  }

  const cleanPath = normalized.replace(/^\/+/, '');
  return `${SERVER_ORIGIN}/${cleanPath}`;
};
