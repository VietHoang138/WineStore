import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { roleService } from '../../services/roleService';
import { userService } from '../../services/userService';
import { categoryService } from '../../services/categoryService';
import { productService } from '../../services/productService';

export const AdminDashboardPage = () => {
  const [rolesSummary, setRolesSummary] = useState([]);
  const [userTotal, setUserTotal] = useState(0);
  const [categoryTotal, setCategoryTotal] = useState(0);
  const [productTotal, setProductTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const [rolesRes, usersRes, catRes, prodRes] = await Promise.all([
          roleService.getAllRoles(),
          userService.getUsers({ limit: 1 }),
          categoryService.getCategories({ all: true }),
          productService.getProducts({ all: 'true', limit: 1 }),
        ]);

        if (rolesRes?.success) {
          setRolesSummary(rolesRes.data);
        }
        if (usersRes?.pagination) {
          setUserTotal(usersRes.pagination.total);
        }
        if (catRes?.data) {
          setCategoryTotal(catRes.data.length);
        }
        if (prodRes?.pagination) {
          setProductTotal(prodRes.pagination.total);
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
      subtitle="Tổng quan hệ thống, phân quyền vai trò, quản lý người dùng và danh mục sản phẩm"
    >
      <div className="admin-dashboard-view">
        {/* Thẻ thống kê tổng quan */}
        <div className="admin-stats-grid">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <span className="stat-label">Tổng người dùng</span>
              <strong className="stat-value">
                {loading ? '...' : `${userTotal} tài khoản`}
              </strong>
              <p className="stat-desc">
                {adminCount} Admin • {userCount} Khách hàng
              </p>
            </div>
          </div>

          <div className="stat-card stat-card-admin">
            <div className="stat-icon">📂</div>
            <div className="stat-info">
              <span className="stat-label">Danh mục sản phẩm</span>
              <strong className="stat-value">
                {loading ? '...' : `${categoryTotal} danh mục`}
              </strong>
              <p className="stat-desc">Phân loại các dòng rượu vang</p>
            </div>
          </div>

          <div className="stat-card stat-card-user">
            <div className="stat-icon">🍾</div>
            <div className="stat-info">
              <span className="stat-label">Sản phẩm rượu vang</span>
              <strong className="stat-value">
                {loading ? '...' : `${productTotal} sản phẩm`}
              </strong>
              <p className="stat-desc">Đang quản lý trong kho</p>
            </div>
          </div>
        </div>

        {/* Lối tắt chức năng nhanh */}
        <div className="admin-section-box">
          <div className="box-header">
            <h3>Lối Tắt Quản Trị Hệ Thống</h3>
          </div>
          <div className="quick-actions-grid">
            <Link to="/admin/products" className="quick-action-card">
              <span className="action-icon">🍾</span>
              <div>
                <h4>Quản Lý Sản Phẩm</h4>
                <p>Thêm, sửa, xóa, tìm kiếm và lọc sản phẩm theo danh mục & giá</p>
              </div>
            </Link>

            <Link to="/admin/categories" className="quick-action-card">
              <span className="action-icon">📂</span>
              <div>
                <h4>Quản Lý Danh Mục</h4>
                <p>Thêm mới, sửa, kiểm tra trùng lặp và xóa danh mục sản phẩm</p>
              </div>
            </Link>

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
                <p>Thăng cấp Admin hoặc hạ quyền User cho các tài khoản</p>
              </div>
            </Link>

            <Link to="/products" className="quick-action-card">
              <span className="action-icon">🍾</span>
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
