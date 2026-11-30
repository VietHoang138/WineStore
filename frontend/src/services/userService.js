import api from './api';

export const userService = {
  // Lấy danh sách người dùng (tìm kiếm, lọc, phân trang)
  getUsers: async (params = {}) => {
    return await api.get('/users', { params });
  },

  // Xem chi tiết người dùng theo ID
  getUserById: async (id) => {
    return await api.get(`/users/${id}`);
  },

  // Tạo tài khoản người dùng mới từ trang quản trị
  createUser: async (userData) => {
    return await api.post('/users', userData);
  },

  // Cập nhật thông tin người dùng
  updateUser: async (id, userData) => {
    return await api.put(`/users/${id}`, userData);
  },

  // Thay đổi trạng thái tài khoản (ACTIVE, INACTIVE, BLOCKED)
  updateUserStatus: async (id, trangThai) => {
    return await api.patch(`/users/${id}/status`, { trangThai });
  },
};
