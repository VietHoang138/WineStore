import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  // Kiểm tra dữ liệu đầu vào phía Client
  const validate = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      errors.email = 'Vui lòng nhập địa chỉ email.';
    } else if (!emailRegex.test(email.trim())) {
      errors.email = 'Địa chỉ email không đúng định dạng.';
    }

    if (!matKhau) {
      errors.matKhau = 'Vui lòng nhập mật khẩu.';
    } else if (matKhau.length < 6) {
      errors.matKhau = 'Mật khẩu phải có ít nhất 6 ký tự.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    if (!validate()) {
      return;
    }

    setSubmitting(true);

    try {
      const res = await login({ email: email.trim(), matKhau });
      if (res?.success) {
        toast.success(`Chào mừng ${res.data?.user?.fullName || 'bạn'} đăng nhập thành công!`);
        // Nếu là Admin thì có thể ưu tiên điều hướng về trang Admin nếu chưa có đường dẫn trước đó
        const roles = res.data?.user?.roles || [];
        if (roles.includes('ADMIN') && from === '/') {
          navigate('/admin', { replace: true });
        } else {
          navigate(from, { replace: true });
        }
      }
    } catch (err) {
      const errMsg = err?.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại email và mật khẩu.';
      setApiError(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <span className="auth-icon">🍷</span>
          <h2>Đăng Nhập Tài Khoản</h2>
          <p className="auth-subtitle">Chào mừng bạn quay trở lại WineStore</p>
        </div>

        {apiError && (
          <div className="alert-error" role="alert">
            <span>⚠️ {apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="login-email">
              Địa chỉ Email <span className="required">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (validationErrors.email) {
                  setValidationErrors({ ...validationErrors, email: '' });
                }
              }}
              placeholder="nhap-email@example.com"
              className={validationErrors.email ? 'input-error' : ''}
              disabled={submitting}
              autoComplete="email"
              autoFocus
            />
            {validationErrors.email && (
              <span className="error-text">{validationErrors.email}</span>
            )}
          </div>

          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="login-password">
                Mật khẩu <span className="required">*</span>
              </label>
            </div>
            <div className="password-input-wrapper">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={matKhau}
                onChange={(e) => {
                  setMatKhau(e.target.value);
                  if (validationErrors.matKhau) {
                    setValidationErrors({ ...validationErrors, matKhau: '' });
                  }
                }}
                placeholder="Nhập mật khẩu của bạn"
                className={validationErrors.matKhau ? 'input-error' : ''}
                disabled={submitting}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="btn-toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? '👁️' : '🔒'}
              </button>
            </div>
            {validationErrors.matKhau && (
              <span className="error-text">{validationErrors.matKhau}</span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary btn-block btn-auth"
          >
            {submitting ? 'Đang xác thực...' : 'Đăng Nhập'}
          </button>
        </form>

        <div className="auth-footer-links">
          <p className="auth-switch">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="link-highlight">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
