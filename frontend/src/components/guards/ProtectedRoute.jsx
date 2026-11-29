import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export const ProtectedRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="section-container loading-container">
        <div className="spinner"></div>
        <p>Đang tải thông tin xác thực...</p>
      </div>
    );
  }

  // Nếu chưa đăng nhập, chuyển hướng đến trang đăng nhập và lưu lại vị trí trước đó
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Nếu trang yêu cầu vai trò cụ thể (ví dụ: ADMIN)
  if (requiredRole) {
    const roles = user?.roles || [];
    const hasRole =
      roles.includes(requiredRole) ||
      (requiredRole === 'ADMIN' && roles.includes('ROLE_ADMIN'));

    if (!hasRole) {
      return (
        <div className="section-container unauthorized-container">
          <div className="unauthorized-card">
            <span className="unauthorized-icon">🚫</span>
            <h2>Không Đủ Quyền Truy Cập (403 Forbidden)</h2>
            <p>
              Tài khoản <strong>{user?.email}</strong> không có quyền quản trị viên để xem trang này.
            </p>
            <Link to="/" className="btn-primary">
              Quay về Trang Chủ
            </Link>
          </div>
        </div>
      );
    }
  }

  return children;
};
