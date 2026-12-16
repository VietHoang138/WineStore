import api from './api';

export const imageService = {
  // Lấy danh sách file ảnh trong thư mục Images/Categories hoặc Images/Products
  getImages: async (folder) => {
    return await api.get(`/images/${folder}`);
  },
};
