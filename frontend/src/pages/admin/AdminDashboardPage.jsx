import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { roleService } from '../../services/roleService';
import { userService } from '../../services/userService';

export const AdminDashboardPage = () => {
  const [rolesSummary, setRolesSummary] = useState([]);
  const [userTotal, setUserTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const [rolesRes, usersRes] = await Promise.all([
          roleService.getAllRoles(),
          userService.getUsers({ limit: 1 }),
        ]);

        if (rolesRes?.success) {
          setRolesSummary(rolesRes.data);
        }
        if (usersRes?.pagination) {
          setUserTotal(usersRes.pagination.total);
        }
      } catch (err) {
        console.error('Lỗi lấy thống kê tổng quan:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  const adminCount =
    rolesSummary.find((r) => r.TenVaiTro === 'ADMIN')?.SoLuongNguoiDung || 0;
  const userCount =
    rolesSummary.find((r) => r.TenVaiTro === 'USER')?.SoLuongNguoiDung || 0;

  return (
    <AdminLayout
      title="Bảng Điều Khiển Quản Trị"
      subtitle="Tổng quan hệ thống, phân quyền vai trò và quản lý tài khoản người dùng"
    >
      <div className="admin-dashboard-view">
        {/* Thẻ thống kê tổng quan */}
        <div className="admin-stats-grid">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <span className="stat-label">Tổng người dùng hệ thống</span>
              <strong className="stat-value">
                {loading ? '...' : `${userTotal} tài khoản`}
              </strong>
              <p className="stat-desc">Bao gồm cả Admin và Khách hàng</p>
            </div>
          </div>

          <div className="stat-card stat-card-admin">
            <div className="stat-icon">🛡️</div>
            <div className="stat-info">
              <span className="stat-label">Quản trị viên (Admin)</span>
              <strong className="stat-value">
                {loading ? '...' : `${adminCount} tài khoản`}
              </strong>
              <p className="stat-desc">Có toàn quyền quản trị hệ thống</p>
            </div>
          </div>

          <div className="stat-card stat-card-user">
            <div className="stat-icon">👤</div>
            <div className="stat-info">
              <span className="stat-label">Khách hàng (User)</span>
              <strong className="stat-value">
                {loading ? '...' : `${userCount} tài khoản`}
              </strong>
              <p className="stat-desc">Truy cập chức năng mua sắm</p>
            </div>
          </div>
        </div>

        {/* Lối tắt chức năng nhanh */}
        <div className="admin-section-box">
          <div className="box-header">
            <h3>Lối Tắt Quản Trị Hệ Thống</h3>
          </div>
          <div className="quick-actions-grid">
            <Link to="/admin/users" className="quick-action-card">
              <span className="action-icon">👥</span>
              <div>
                <h4>Quản Lý Người Dùng</h4>
                <p>Xem danh sách, tìm kiếm, chỉnh sửa và khóa/mở khóa tài khoản</p>
              </div>
            </Link>

            <Link to="/admin/roles" className="quick-action-card">
              <span className="action-icon">🛡️</span>
              <div>
                <h4>Phân Quyền Vai Trò</h4>
                <p>Thăng cấp Admin hoặc hạ quyền User cho tài khoản</p>
              </div>
            </Link>

            <Link to="/products" className="quick-action-card">
              <span className="action-icon">🍷</span>
              <div>
                <h4>Xem Cửa Hàng Rượu Vang</h4>
                <p>Kiểm tra trải nghiệm mua sắm của khách hàng</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
