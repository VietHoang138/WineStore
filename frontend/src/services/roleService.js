import api from './api';

export const roleService = {
  // Lấy danh sách tất cả các vai trò
  getAllRoles: async () => {
    return await api.get('/roles');
  },

  // Lấy danh sách người dùng kèm vai trò
  getUsersWithRoles: async (params = {}) => {
    return await api.get('/roles/users', { params });
  },

  // Cập nhật vai trò cho người dùng (ADMIN hoặc USER)
  updateUserRole: async (userId, tenVaiTro) => {
    return await api.put(`/roles/users/${userId}`, { tenVaiTro });
  },

  // Kiểm tra quyền Admin
  checkAdminPermission: async () => {
    return await api.get('/roles/check-admin');
  },
};
