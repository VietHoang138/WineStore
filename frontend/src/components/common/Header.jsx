import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export const Header = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    toast.info('Bạn đã đăng xuất khỏi hệ thống.');
    navigate('/login');
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className="site-header">
      <div className="header-container">
        <Link to="/" className="site-logo" onClick={closeMenu}>
          🍷 <span>WineStore</span>
        </Link>

        {/* Nút menu trên điện thoại */}
        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Mở menu điều hướng"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>

        <div className={`header-nav-wrapper ${mobileMenuOpen ? 'open' : ''}`}>
          <nav className="site-nav">
            <NavLink to="/" end onClick={closeMenu}>
              Trang chủ
            </NavLink>
            <NavLink to="/products" onClick={closeMenu}>
              Sản phẩm
            </NavLink>
            <NavLink to="/cart" onClick={closeMenu}>
              Giỏ hàng
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/orders" onClick={closeMenu}>
                Đơn hàng
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className="nav-admin-link" onClick={closeMenu}>
                🛡️ Quản trị (Admin)
              </NavLink>
            )}
          </nav>

          <div className="header-actions">
            {isAuthenticated ? (
              <div className="user-menu">
                <Link
                  to="/profile"
                  className="user-profile-link"
                  title="Xem thông tin tài khoản"
                  onClick={closeMenu}
                >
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
                <Link to="/login" className="btn-login" onClick={closeMenu}>
                  Đăng nhập
                </Link>
                <Link to="/register" className="btn-register" onClick={closeMenu}>
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
