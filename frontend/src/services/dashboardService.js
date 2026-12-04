import api from './api';

export const dashboardService = {
  // Lấy số liệu thống kê tổng quan, theo danh mục và theo thời gian
  getStats: async (params = {}) => {
    return await api.get('/dashboard/stats', { params });
  },
};
