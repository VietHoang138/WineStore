import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { roleService } from '../../services/roleService';

export const AdminDashboardPage = () => {
  const [rolesSummary, setRolesSummary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await roleService.getAllRoles();
        if (res?.success) {
          setRolesSummary(res.data);
        }
      } catch (err) {
        console.error('Lỗi lấy thống kê vai trò:', err);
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
      subtitle="Tổng quan hệ thống và phân quyền vai trò quản trị viên"
    >
      <div className="admin-dashboard-view">
        {/* Thẻ thống kê tổng quan */}
        <div className="admin-stats-grid">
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
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <span className="stat-label">Khách hàng (User)</span>
              <strong className="stat-value">
                {loading ? '...' : `${userCount} tài khoản`}
              </strong>
              <p className="stat-desc">Chỉ truy cập chức năng mua sắm</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🍾</div>
            <div className="stat-info">
              <span className="stat-label">Chức năng phân quyền</span>
              <strong className="stat-value">Đang hoạt động</strong>
              <p className="stat-desc">Kiểm soát bằng JWT & Middleware</p>
            </div>
          </div>
        </div>

        {/* Lối tắt chức năng nhanh */}
        <div className="admin-section-box">
          <div className="box-header">
            <h3>Lối Tắt Quản Trị</h3>
          </div>
          <div className="quick-actions-grid">
            <Link to="/admin/roles" className="quick-action-card">
              <span className="action-icon">🛡️</span>
              <div>
                <h4>Quản Lý Phân Quyền</h4>
                <p>Xem danh sách tài khoản, chuyển đổi quyền Admin & User</p>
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
