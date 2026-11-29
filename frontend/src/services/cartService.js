import api from './api';

export const cartService = {
  getCart: async () => {
    return await api.get('/cart');
  },

  addToCart: async (maSanPham, soLuong = 1) => {
    return await api.post('/cart/add', { maSanPham, soLuong });
  },

  updateCartItem: async (itemId, soLuong) => {
    return await api.put(`/cart/items/${itemId}`, { soLuong });
  },
};

