import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';

export const ProfilePage = () => {
  const { user, isAdmin, refreshProfile } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!oldPassword || !newPassword) {
      setError('Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu mới xác nhận không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.changePassword({
        matKhauCu: oldPassword,
        matKhauMoi: newPassword,
      });

      if (res?.success) {
        setSuccess('Đổi mật khẩu thành công!');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setError(err?.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu cũ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-container profile-page">
      <h2 className="section-title">Thông Tin Tài Khoản</h2>

      <div className="profile-layout">
        <div className="profile-info-card">
          <div className="profile-avatar">
            <span className="avatar-placeholder">
              {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
            </span>
          </div>

          <div className="profile-details">
            <h3>{user?.fullName}</h3>
            <p className="profile-email">{user?.email}</p>
            <div className="profile-badges">
              {user?.roles?.map((r) => (
                <span
                  key={r}
                  className={`badge ${r === 'ADMIN' ? 'badge-admin' : 'badge-user'}`}
                >
                  {r === 'ADMIN' ? '🛡️ Quản trị viên (Admin)' : '👤 Khách hàng (User)'}
                </span>
              ))}
            </div>

            <ul className="profile-specs">
              <li>
                <strong>Mã tài khoản:</strong> #{user?.id}
              </li>
              <li>
                <strong>Số điện thoại:</strong> {user?.phone || 'Chưa cập nhật'}
              </li>
              <li>
                <strong>Trạng thái:</strong>{' '}
                <span className="status-active">Hoạt động (ACTIVE)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="change-password-card">
          <h3>Đổi Mật Khẩu</h3>
          <p className="card-desc">Cập nhật mật khẩu để bảo vệ tài khoản an toàn hơn</p>

          {error && <div className="alert-error">⚠️ {error}</div>}
          {success && <div className="alert-success">🎉 {success}</div>}

          <form onSubmit={handleChangePassword} className="auth-form">
            <div className="form-group">
              <label>Mật khẩu hiện tại:</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Nhập mật khẩu hiện tại"
                required
              />
            </div>

            <div className="form-group">
              <label>Mật khẩu mới:</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                required
              />
            </div>

            <div className="form-group">
              <label>Xác nhận mật khẩu mới:</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary btn-block"
            >
              {submitting ? 'Đang cập nhật...' : 'Cập Nhật Mật Khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
