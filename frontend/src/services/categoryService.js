import api from './api';

export const categoryService = {
  // Lấy danh sách danh mục (hỗ trợ search, all=true để lấy cả danh mục ẩn)
  getCategories: async (params = {}) => {
    return await api.get('/categories', { params });
  },

  // Lấy chi tiết danh mục theo ID
  getCategoryById: async (id) => {
    return await api.get(`/categories/${id}`);
  },

  // Tạo danh mục mới (Admin)
  createCategory: async (categoryData) => {
    return await api.post('/categories', categoryData);
  },

  // Cập nhật danh mục (Admin)
  updateCategory: async (id, categoryData) => {
    return await api.put(`/categories/${id}`, categoryData);
  },

  // Xóa danh mục (Admin)
  deleteCategory: async (id) => {
    return await api.delete(`/categories/${id}`);
  },
};
