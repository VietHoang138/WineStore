import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export const Header = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="site-header">
      <div className="header-container">
        <Link to="/" className="site-logo">
          🍷 <span>WineStore</span>
        </Link>

        <nav className="site-nav">
          <Link to="/">Trang chủ</Link>
          <Link to="/products">Sản phẩm</Link>
          <Link to="/cart">Giỏ hàng</Link>
          {isAdmin && (
            <Link to="/admin" className="nav-admin-link">
              🛡️ Quản trị (Admin)
            </Link>
          )}
        </nav>

        <div className="header-actions">
          {isAuthenticated ? (
            <div className="user-menu">
              <Link to="/profile" className="user-profile-link" title="Xem thông tin tài khoản">
                <span className="user-avatar-circle">
                  {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                </span>
                <span className="user-name-text">{user?.fullName}</span>
                {isAdmin ? (
                  <span className="badge-header badge-header-admin">Admin</span>
                ) : (
                  <span className="badge-header badge-header-user">User</span>
                )}
              </Link>

              <button
                onClick={handleLogout}
                className="btn-logout"
                title="Đăng xuất khỏi hệ thống"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn-login">
                Đăng nhập
              </Link>
              <Link to="/register" className="btn-register">
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
