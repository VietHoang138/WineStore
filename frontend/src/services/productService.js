import api from './api';

export const productService = {
  // Lấy danh sách sản phẩm (hỗ trợ search, category, minPrice, maxPrice, status, all, page, limit)
  getProducts: async (params = {}) => {
    return await api.get('/products', { params });
  },

  // Xem chi tiết sản phẩm theo ID hoặc Slug
  getProductByIdOrSlug: async (idOrSlug) => {
    return await api.get(`/products/${idOrSlug}`);
  },

  // Lấy danh mục (dùng cho bộ lọc)
  getCategories: async (params = {}) => {
    return await api.get('/categories', { params });
  },

  // Thêm sản phẩm mới (Admin)
  createProduct: async (productData) => {
    return await api.post('/products', productData);
  },

  // Chỉnh sửa sản phẩm (Admin)
  updateProduct: async (id, productData) => {
    return await api.put(`/products/${id}`, productData);
  },

  // Xóa sản phẩm (Admin)
  deleteProduct: async (id) => {
    return await api.delete(`/products/${id}`);
  },
};
