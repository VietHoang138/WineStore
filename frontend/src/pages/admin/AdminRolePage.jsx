import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { roleService } from '../../services/roleService';
import { useAuth } from '../../hooks/useAuth';

export const AdminRolePage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [rolesSummary, setRolesSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  // Trạng thái Modal xác nhận
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    user: null,
    targetRole: '',
  });

  // Thông báo hệ thống
  const [alert, setAlert] = useState({ type: '', message: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        roleService.getUsersWithRoles({
          search: search.trim() || undefined,
          role: selectedRoleFilter || undefined,
        }),
        roleService.getAllRoles(),
      ]);

      if (usersRes?.success) {
        setUsers(usersRes.data);
      }
      if (rolesRes?.success) {
        setRolesSummary(rolesRes.data);
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Lỗi khi tải dữ liệu người dùng và phân quyền.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedRoleFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  // Mở modal xác nhận
  const openConfirmModal = (userItem, targetRole) => {
    setConfirmModal({
      isOpen: true,
      user: userItem,
      targetRole,
    });
  };

  // Đóng modal
  const closeConfirmModal = () => {
    setConfirmModal({
      isOpen: false,
      user: null,
      targetRole: '',
    });
  };

  // Thực hiện đổi vai trò
  const handleConfirmRoleChange = async () => {
    if (!confirmModal.user || !confirmModal.targetRole) return;

    const targetUserId = confirmModal.user.MaKhachHang;
    const targetRoleName = confirmModal.targetRole;
    closeConfirmModal();

    setUpdatingId(targetUserId);
    setAlert({ type: '', message: '' });

    try {
      const res = await roleService.updateUserRole(targetUserId, targetRoleName);
      if (res?.success) {
        setAlert({
          type: 'success',
          message: res.message || 'Cập nhật vai trò thành công!',
        });
        // Tải lại danh sách sau khi cập nhật
        await fetchData();
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Không thể cập nhật vai trò người dùng.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const adminCount =
    rolesSummary.find((r) => r.TenVaiTro === 'ADMIN')?.SoLuongNguoiDung || 0;
  const userCount =
    rolesSummary.find((r) => r.TenVaiTro === 'USER')?.SoLuongNguoiDung || 0;

  return (
    <AdminLayout
      title="Quản Lý Phân Quyền Người Dùng"
      subtitle="Thiết lập vai trò Quản trị viên (Admin) và Người dùng (User) trong hệ thống"
    >
      <div className="admin-roles-view">
        {/* Thẻ đếm số lượng */}
        <div className="role-stats-summary">
          <div
            className={`stat-pill ${selectedRoleFilter === '' ? 'active' : ''}`}
            onClick={() => setSelectedRoleFilter('')}
          >
            <span>👥 Tất cả tài khoản</span>
            <strong>{users.length}</strong>
          </div>

          <div
            className={`stat-pill pill-admin ${
              selectedRoleFilter === 'ADMIN' ? 'active' : ''
            }`}
            onClick={() => setSelectedRoleFilter('ADMIN')}
          >
            <span>🛡️ Quản trị viên (Admin)</span>
            <strong>{adminCount}</strong>
          </div>

          <div
            className={`stat-pill pill-user ${
              selectedRoleFilter === 'USER' ? 'active' : ''
            }`}
            onClick={() => setSelectedRoleFilter('USER')}
          >
            <span>👤 Khách hàng (User)</span>
            <strong>{userCount}</strong>
          </div>
        </div>

        {/* Thông báo Alert */}
        {alert.message && (
          <div
            className={`admin-alert ${
              alert.type === 'success' ? 'admin-alert-success' : 'admin-alert-error'
            }`}
          >
            <span>{alert.type === 'success' ? '🎉' : '⚠️'}</span>
            <span>{alert.message}</span>
            <button
              onClick={() => setAlert({ type: '', message: '' })}
              className="btn-close-alert"
            >
              ✕
            </button>
          </div>
        )}

        {/* Thanh tìm kiếm và lọc */}
        <div className="admin-filter-bar">
          <form onSubmit={handleSearchSubmit} className="search-form">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm theo họ tên, email hoặc SĐT..."
            />
            <button type="submit" className="btn-primary">
              Tìm kiếm
            </button>
            {search && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearch('');
                  fetchData();
                }}
              >
                Xóa tìm kiếm
              </button>
            )}
          </form>

          <div className="filter-select-group">
            <label>Lọc vai trò:</label>
            <select
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
            >
              <option value="">Tất cả vai trò</option>
              <option value="ADMIN">Quản trị viên (ADMIN)</option>
              <option value="USER">Khách hàng (USER)</option>
            </select>
          </div>
        </div>

        {/* Bảng danh sách người dùng và phân quyền */}
        <div className="admin-table-card">
          {loading ? (
            <div className="table-loading">
              <div className="spinner"></div>
              <p>Đang tải danh sách người dùng...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="table-empty">
              <p>Không tìm thấy tài khoản nào phù hợp.</p>
            </div>
          ) : (
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Mã ID</th>
                  <th>Họ và Tên</th>
                  <th>Email</th>
                  <th>Số Điện Thoại</th>
                  <th>Vai Trò Hiện Tại</th>
                  <th>Trạng Thái</th>
                  <th>Hành Động Phân Quyền</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => {
                  const isCurrentAdmin =
                    parseInt(item.MaKhachHang, 10) === parseInt(currentUser?.id, 10);
                  const isAdminRole = item.TenVaiTro === 'ADMIN';

                  return (
                    <tr
                      key={item.MaKhachHang}
                      className={isCurrentAdmin ? 'row-current-user' : ''}
                    >
                      <td>
                        <strong>#{item.MaKhachHang}</strong>
                      </td>
                      <td>
                        <div className="user-cell">
                          <span className="user-cell-avatar">
                            {item.HoTen ? item.HoTen.charAt(0).toUpperCase() : 'U'}
                          </span>
                          <span>{item.HoTen}</span>
                          {isCurrentAdmin && (
                            <span className="current-user-tag">Bạn</span>
                          )}
                        </div>
                      </td>
                      <td>{item.Email}</td>
                      <td>{item.SoDienThoai || 'Chưa cập nhật'}</td>
                      <td>
                        <span
                          className={`badge ${
                            isAdminRole ? 'badge-admin' : 'badge-user'
                          }`}
                        >
                          {isAdminRole ? '🛡️ ADMIN' : '👤 USER'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            item.TrangThai === 'ACTIVE'
                              ? 'status-pill-active'
                              : 'status-pill-blocked'
                          }`}
                        >
                          {item.TrangThai}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          {isAdminRole ? (
                            isCurrentAdmin ? (
                              <button
                                className="btn-action-disabled"
                                disabled
                                title="Không thể tự hạ quyền của chính mình"
                              >
                                Tài khoản hiện tại
                              </button>
                            ) : (
                              <button
                                className="btn-demote"
                                onClick={() => openConfirmModal(item, 'USER')}
                                disabled={updatingId === item.MaKhachHang}
                              >
                                {updatingId === item.MaKhachHang
                                  ? 'Đang xử lý...'
                                  : 'Hạ quyền xuống User'}
                              </button>
                            )
                          ) : (
                            <button
                              className="btn-promote"
                              onClick={() => openConfirmModal(item, 'ADMIN')}
                              disabled={updatingId === item.MaKhachHang}
                            >
                              {updatingId === item.MaKhachHang
                                ? 'Đang xử lý...'
                                : 'Thăng cấp Admin'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal xác nhận thay đổi quyền */}
      {confirmModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>
                {confirmModal.targetRole === 'ADMIN'
                  ? '🛡️ Thăng Cấp Quản Trị Viên'
                  : '⬇️ Hạ Quyền Người Dùng'}
              </h3>
              <button onClick={closeConfirmModal} className="btn-close-modal">
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p>
                Bạn có chắc chắn muốn thay đổi vai trò của người dùng{' '}
                <strong>{confirmModal.user?.HoTen}</strong> (
                {confirmModal.user?.Email}) thành:{' '}
                <span
                  className={
                    confirmModal.targetRole === 'ADMIN'
                      ? 'text-role-admin'
                      : 'text-role-user'
                  }
                >
                  {confirmModal.targetRole}
                </span>
                ?
              </p>
              {confirmModal.targetRole === 'ADMIN' && (
                <div className="modal-warning">
                  ⚠️ Lưu ý: Tài khoản Admin sẽ có toàn quyền xem, thêm, sửa, xóa
                  dữ liệu sản phẩm, danh mục và quản lý quyền người dùng trong hệ
                  thống.
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={closeConfirmModal} className="btn-secondary">
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmRoleChange}
                className={
                  confirmModal.targetRole === 'ADMIN'
                    ? 'btn-primary'
                    : 'btn-danger'
                }
              >
                Xác nhận thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
