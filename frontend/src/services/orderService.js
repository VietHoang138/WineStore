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

  // Xem chi tiết đơn hàng của tài khoản hiện tại
  getOrderById: async (id) => {
    return await api.get(`/orders/${id}`);
  },

  // ADMIN: Lấy tất cả đơn hàng (tìm kiếm, lọc, phân trang)
  getAdminOrders: async (params = {}) => {
    return await api.get('/orders/admin/all', { params });
  },

  // ADMIN: Xem chi tiết đơn hàng bất kỳ
  getAdminOrderById: async (id) => {
    return await api.get(`/orders/admin/${id}`);
  },

  // ADMIN: Cập nhật trạng thái đơn hàng & thanh toán
  updateOrderStatus: async (id, payload) => {
    return await api.patch(`/orders/admin/${id}/status`, payload);
  },
};
