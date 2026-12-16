import api from './api';

export const orderService = {
  // Tạo đơn hàng mới từ giỏ hàng
  createOrder: async (orderData) => {
    return await api.post('/orders', orderData);
  },

  // Lấy danh sách đơn hàng của tài khoản hiện tại
  getMyOrders: async () => {
    return await api.get('/orders/my-orders');
  },

  // Xem chi tiết đơn hàng
  getOrderById: async (id) => {
    return await api.get(`/orders/${id}`);
  },
};
