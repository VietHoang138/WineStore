import api from './api';

export const productService = {
  getProducts: async (params) => {
    return await api.get('/products', { params });
  },

  getProductByIdOrSlug: async (idOrSlug) => {
    return await api.get(`/products/${idOrSlug}`);
  },

  getCategories: async () => {
    return await api.get('/categories');
  },
};

