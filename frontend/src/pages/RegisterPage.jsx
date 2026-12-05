import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export const RegisterPage = () => {
  const [formData, setFormData] = useState({
    hoTen: '',
    email: '',
    soDienThoai: '',
    matKhau: '',
    xacNhanMatKhau: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Validate toàn bộ thông tin đăng ký theo quy chuẩn
  const validate = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;

    if (!formData.hoTen.trim()) {
      errors.hoTen = 'Vui lòng nhập họ và tên.';
    } else if (formData.hoTen.trim().length < 2) {
      errors.hoTen = 'Họ và tên phải có ít nhất 2 ký tự.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Vui lòng nhập email.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Địa chỉ email không đúng định dạng.';
    }

    if (formData.soDienThoai.trim()) {
      if (!phoneRegex.test(formData.soDienThoai.trim())) {
        errors.soDienThoai = 'Số điện thoại không hợp lệ (cần 10 số, bắt đầu bằng 03, 05, 07, 08, 09).';
      }
    }

    if (!formData.matKhau) {
      errors.matKhau = 'Vui lòng nhập mật khẩu.';
    } else if (formData.matKhau.length < 6) {
      errors.matKhau = 'Mật khẩu phải có độ dài tối thiểu 6 ký tự.';
    }

    if (!formData.xacNhanMatKhau) {
      errors.xacNhanMatKhau = 'Vui lòng xác nhận lại mật khẩu.';
    } else if (formData.matKhau !== formData.xacNhanMatKhau) {
      errors.xacNhanMatKhau = 'Mật khẩu xác nhận không khớp.';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    setSuccessMessage('');

    if (!validate()) {
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        hoTen: formData.hoTen.trim(),
        email: formData.email.trim().toLowerCase(),
        matKhau: formData.matKhau,
        soDienThoai: formData.soDienThoai.trim() || undefined,
      };

      const res = await register(payload);
      if (res?.success) {
        setSuccessMessage('Đăng ký tài khoản thành công! Đang chuyển hướng...');
        toast.success('Đăng ký tài khoản thành công!');
        setTimeout(() => {
          navigate('/', { replace: true });
        }, 1200);
      }
    } catch (err) {
      const errMsg = err?.message || 'Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.';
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
          <span className="auth-icon">🍇</span>
          <h2>Đăng Ký Tài Khoản</h2>
          <p className="auth-subtitle">Trở thành thành viên của câu lạc bộ rượu vang</p>
        </div>

        {apiError && (
          <div className="alert-error" role="alert">
            <span>⚠️ {apiError}</span>
          </div>
        )}

        {successMessage && (
          <div className="alert-success" role="alert">
            <span>🎉 {successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="reg-name">
              Họ và tên <span className="required">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              name="hoTen"
              value={formData.hoTen}
              onChange={handleChange}
              placeholder="Ví dụ: Nguyễn Văn Hoàng"
              className={validationErrors.hoTen ? 'input-error' : ''}
              disabled={submitting}
              autoFocus
            />
            {validationErrors.hoTen && (
              <span className="error-text">{validationErrors.hoTen}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">
              Địa chỉ Email <span className="required">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="example@gmail.com"
              className={validationErrors.email ? 'input-error' : ''}
              disabled={submitting}
            />
            {validationErrors.email && (
              <span className="error-text">{validationErrors.email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-phone">Số điện thoại liên hệ</label>
            <input
              id="reg-phone"
              type="tel"
              name="soDienThoai"
              value={formData.soDienThoai}
              onChange={handleChange}
              placeholder="0912345678"
              className={validationErrors.soDienThoai ? 'input-error' : ''}
              disabled={submitting}
            />
            {validationErrors.soDienThoai && (
              <span className="error-text">{validationErrors.soDienThoai}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">
              Mật khẩu <span className="required">*</span>
            </label>
            <div className="password-input-wrapper">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                name="matKhau"
                value={formData.matKhau}
                onChange={handleChange}
                placeholder="Tối thiểu 6 ký tự"
                className={validationErrors.matKhau ? 'input-error' : ''}
                disabled={submitting}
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

          <div className="form-group">
            <label htmlFor="reg-confirm-password">
              Xác nhận mật khẩu <span className="required">*</span>
            </label>
            <div className="password-input-wrapper">
              <input
                id="reg-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                name="xacNhanMatKhau"
                value={formData.xacNhanMatKhau}
                onChange={handleChange}
                placeholder="Nhập lại mật khẩu vừa nhập"
                className={validationErrors.xacNhanMatKhau ? 'input-error' : ''}
                disabled={submitting}
              />
              <button
                type="button"
                className="btn-toggle-password"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                tabIndex={-1}
                aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showConfirmPassword ? '👁️' : '🔒'}
              </button>
            </div>
            {validationErrors.xacNhanMatKhau && (
              <span className="error-text">{validationErrors.xacNhanMatKhau}</span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary btn-block btn-auth"
          >
            {submitting ? 'Đang tạo tài khoản...' : 'Tạo Tài Khoản'}
          </button>
        </form>

        <div className="auth-footer-links">
          <p className="auth-switch">
            Đã có tài khoản?{' '}
            <Link to="/login" className="link-highlight">
              Đăng nhập ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
