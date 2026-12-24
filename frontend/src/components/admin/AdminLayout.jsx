import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export const AdminLayout = ({ children, title, subtitle, contentClassName = '' }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-wrapper">
      {/* Sidebar Quản Trị */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <Link to="/admin" className="admin-brand">
            🍷 <span>Wine Admin</span>
          </Link>
        </div>

        <nav className="admin-nav-menu">
          <div className="nav-group-title">QUẢN TRỊ HỆ THỐNG</div>
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `admin-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">📊</span>
            <span>Tổng Quan (Dashboard)</span>
          </NavLink>

          <NavLink
            to="/admin/roles"
            className={({ isActive }) =>
              `admin-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">🛡️</span>
            <span>Phân Quyền Người Dùng</span>
          </NavLink>

          <div className="nav-group-title">QUẢN LÝ DỮ LIỆU</div>
          <NavLink
            to="/admin/users"
            className={({ isActive }) =>
              `admin-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">👥</span>
            <span>Quản Lý Người Dùng</span>
          </NavLink>

          <NavLink
            to="/admin/categories"
            className={({ isActive }) =>
              `admin-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">📂</span>
            <span>Danh Mục Sản Phẩm</span>
          </NavLink>

          <NavLink
            to="/admin/products"
            className={({ isActive }) =>
              `admin-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">🍾</span>
            <span>Sản Phẩm Rượu Vang</span>
          </NavLink>

          <NavLink
            to="/admin/orders"
            className={({ isActive }) =>
              `admin-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">📦</span>
            <span>Quản Lý Đơn Hàng</span>
          </NavLink>

          <div className="nav-group-title">ĐIỀU HƯỚNG</div>
          <Link to="/" className="admin-nav-item link-store">
            <span className="nav-icon">🛒</span>
            <span>Xem Trang Cửa Hàng</span>
          </Link>
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user-info">
            <span className="admin-avatar">
              {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'A'}
            </span>
            <div className="admin-user-text">
              <span className="admin-user-name">{user?.fullName}</span>
              <span className="admin-user-role">Quản trị viên</span>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-admin-logout" title="Đăng xuất">
            🚪
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`admin-main-content ${contentClassName}`.trim()}>
        <header className="admin-topbar">
          <div>
            <h1 className="admin-page-title">{title || 'Trang Quản Trị'}</h1>
            {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-badge-indicator">
              🟢 Hệ thống hoạt động bình thường
            </span>
            <Link to="/" className="btn-secondary btn-sm">
              Trang Chủ
            </Link>
          </div>
        </header>

        <main className="admin-content-body">{children}</main>
      </div>
    </div>
  );
};
