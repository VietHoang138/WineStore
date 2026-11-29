import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export const AdminDashboardPage = () => {
  const { user } = useAuth();

  return (
    <div className="section-container admin-dashboard">
      <div className="admin-header">
        <div>
          <h2>🛡️ Bảng Điều Khiển Quản Trị (Admin Dashboard)</h2>
          <p>Xin chào <strong>{user?.fullName}</strong>, bạn đang đăng nhập với quyền Quản trị viên.</p>
        </div>
        <Link to="/" className="btn-secondary">
          Về Trang Bán Hàng
        </Link>
      </div>

      <div className="admin-stats-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <h4>Quản lý người dùng</h4>
            <p>Xem, phân quyền và khóa tài khoản</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🍷</div>
          <div className="stat-info">
            <h4>Quản lý sản phẩm</h4>
            <p>Danh sách, thêm, sửa, xóa rượu vang</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📂</div>
          <div className="stat-info">
            <h4>Quản lý danh mục</h4>
            <p>Phân loại vang đỏ, vang trắng, nổ...</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-info">
            <h4>Đơn hàng</h4>
            <p>Duyệt và cập nhật trạng thái giao dịch</p>
          </div>
        </div>
      </div>
    </div>
  );
};
