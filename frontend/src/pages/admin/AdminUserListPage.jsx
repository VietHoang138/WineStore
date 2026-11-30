import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { userService } from '../../services/userService';
import { useAuth } from '../../hooks/useAuth';

export const AdminUserListPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Modal Xem chi tiết
  const [detailModal, setDetailModal] = useState({ isOpen: false, user: null, loading: false });

  // Modal Chỉnh sửa người dùng
  const [editModal, setEditModal] = useState({
    isOpen: false,
    user: null,
    formData: { hoTen: '', soDienThoai: '', ngaySinh: '' },
    errors: {},
  });

  // Modal Thay đổi trạng thái (Khóa / Mở khóa)
  const [statusModal, setStatusModal] = useState({
    isOpen: false,
    user: null,
    targetStatus: '',
  });

  // Modal Tạo người dùng mới
  const [createModal, setCreateModal] = useState({
    isOpen: false,
    formData: {
      hoTen: '',
      email: '',
      matKhau: '',
      soDienThoai: '',
      vaiTro: 'USER',
      trangThai: 'ACTIVE',
    },
    errors: {},
  });

  // Fetch danh sách người dùng
  const fetchUsers = async (page = 1) => {
    setLoading(true);
    try {
      const res = await userService.getUsers({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        role: roleFilter || undefined,
      });

      if (res?.success) {
        setUsers(res.data);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Lỗi khi tải danh sách người dùng.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
  }, [statusFilter, roleFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers(1);
  };

  // 1. XEM CHI TIẾT
  const handleOpenDetail = async (userId) => {
    setDetailModal({ isOpen: true, user: null, loading: true });
    try {
      const res = await userService.getUserById(userId);
      if (res?.success) {
        setDetailModal({ isOpen: true, user: res.data, loading: false });
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Không thể lấy thông tin chi tiết người dùng.',
      });
      setDetailModal({ isOpen: false, user: null, loading: false });
    }
  };

  // 2. CHỈNH SỬA THÔNG TIN
  const handleOpenEdit = (userItem) => {
    setEditModal({
      isOpen: true,
      user: userItem,
      formData: {
        hoTen: userItem.HoTen || '',
        soDienThoai: userItem.SoDienThoai || '',
        ngaySinh: userItem.NgaySinh ? userItem.NgaySinh.split('T')[0] : '',
      },
      errors: {},
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const { hoTen, soDienThoai } = editModal.formData;
    const errors = {};

    if (!hoTen.trim()) {
      errors.hoTen = 'Họ và tên không được để trống.';
    } else if (hoTen.trim().length < 2) {
      errors.hoTen = 'Họ và tên phải có tối thiểu 2 ký tự.';
    }

    if (soDienThoai.trim()) {
      const phoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;
      if (!phoneRegex.test(soDienThoai.trim())) {
        errors.soDienThoai = 'Số điện thoại không hợp lệ (cần 10 số, bắt đầu bằng 03, 05, 07, 08, 09).';
      }
    }

    if (Object.keys(errors).length > 0) {
      setEditModal((prev) => ({ ...prev, errors }));
      return;
    }

    setSubmitting(true);
    try {
      const res = await userService.updateUser(editModal.user.MaKhachHang, editModal.formData);
      if (res?.success) {
        setAlert({ type: 'success', message: 'Cập nhật thông tin người dùng thành công!' });
        setEditModal({ isOpen: false, user: null, formData: {}, errors: {} });
        fetchUsers(pagination.page);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Cập nhật thông tin thất bại.' });
    } finally {
      setSubmitting(false);
    }
  };

  // 3. THAY ĐỔI TRẠNG THÁI (KHÓA / KÍCH HOẠT)
  const handleOpenStatusModal = (userItem, targetStatus) => {
    setStatusModal({
      isOpen: true,
      user: userItem,
      targetStatus,
    });
  };

  const handleConfirmStatusChange = async () => {
    if (!statusModal.user || !statusModal.targetStatus) return;

    const { MaKhachHang } = statusModal.user;
    const targetStatus = statusModal.targetStatus;
    setStatusModal({ isOpen: false, user: null, targetStatus: '' });

    setSubmitting(true);
    try {
      const res = await userService.updateUserStatus(MaKhachHang, targetStatus);
      if (res?.success) {
        setAlert({
          type: 'success',
          message: res.message || 'Thay đổi trạng thái tài khoản thành công!',
        });
        fetchUsers(pagination.page);
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Không thể cập nhật trạng thái tài khoản.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // 4. TẠO TÀI KHOẢN MỚI
  const handleOpenCreate = () => {
    setCreateModal({
      isOpen: true,
      formData: {
        hoTen: '',
        email: '',
        matKhau: '',
        soDienThoai: '',
        vaiTro: 'USER',
        trangThai: 'ACTIVE',
      },
      errors: {},
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const { hoTen, email, matKhau, soDienThoai } = createModal.formData;
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;

    if (!hoTen.trim()) errors.hoTen = 'Họ và tên không được để trống.';
    if (!email.trim()) errors.email = 'Email không được để trống.';
    else if (!emailRegex.test(email.trim())) errors.email = 'Email không đúng định dạng.';

    if (!matKhau) errors.matKhau = 'Mật khẩu không được để trống.';
    else if (matKhau.length < 6) errors.matKhau = 'Mật khẩu phải từ 6 ký tự.';

    if (soDienThoai.trim() && !phoneRegex.test(soDienThoai.trim())) {
      errors.soDienThoai = 'Số điện thoại không hợp lệ (cần 10 số).';
    }

    if (Object.keys(errors).length > 0) {
      setCreateModal((prev) => ({ ...prev, errors }));
      return;
    }

    setSubmitting(true);
    try {
      const res = await userService.createUser(createModal.formData);
      if (res?.success) {
        setAlert({ type: 'success', message: 'Tạo tài khoản người dùng mới thành công!' });
        setCreateModal({ isOpen: false, formData: {}, errors: {} });
        fetchUsers(1);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Tạo tài khoản thất bại.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout
      title="Quản Lý Người Dùng"
      subtitle="Xem danh sách, tìm kiếm, xem chi tiết, chỉnh sửa thông tin và quản lý trạng thái tài khoản"
    >
      <div className="admin-users-view">
        {/* Thanh công cụ tìm kiếm, lọc và nút thêm mới */}
        <div className="admin-actions-bar">
          <form onSubmit={handleSearchSubmit} className="search-form">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo họ tên, email, số điện thoại..."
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
                  fetchUsers(1);
                }}
              >
                Xóa tìm
              </button>
            )}
          </form>

          <div className="filter-group-row">
            <div className="filter-select-group">
              <label>Trạng thái:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">Tất cả</option>
                <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
                <option value="BLOCKED">Đã bị khóa (BLOCKED)</option>
                <option value="INACTIVE">Chưa kích hoạt (INACTIVE)</option>
              </select>
            </div>

            <div className="filter-select-group">
              <label>Vai trò:</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">Tất cả</option>
                <option value="ADMIN">Quản trị viên (ADMIN)</option>
                <option value="USER">Khách hàng (USER)</option>
              </select>
            </div>

            <button onClick={handleOpenCreate} className="btn-primary btn-add-user">
              ➕ Thêm Người Dùng
            </button>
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

        {/* Bảng danh sách người dùng */}
        <div className="admin-table-card">
          {loading ? (
            <div className="table-loading">
              <div className="spinner"></div>
              <p>Đang tải danh sách tài khoản người dùng...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="table-empty">
              <p>Không tìm thấy tài khoản người dùng nào phù hợp với bộ lọc.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Mã ID</th>
                    <th>Người Dùng</th>
                    <th>Email</th>
                    <th>Số Điện Thoại</th>
                    <th>Vai Trò</th>
                    <th>Trạng Thái</th>
                    <th>Ngày Tạo</th>
                    <th style={{ textAlign: 'center' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const isSelf =
                      parseInt(item.MaKhachHang, 10) === parseInt(currentUser?.id, 10);
                    const isAdmin = item.VaiTro === 'ADMIN';

                    return (
                      <tr key={item.MaKhachHang} className={isSelf ? 'row-current-user' : ''}>
                        <td>
                          <strong>#{item.MaKhachHang}</strong>
                        </td>
                        <td>
                          <div className="user-cell">
                            <span className="user-cell-avatar">
                              {item.HoTen ? item.HoTen.charAt(0).toUpperCase() : 'U'}
                            </span>
                            <div className="user-cell-name">
                              <strong>{item.HoTen}</strong>
                              {isSelf && <span className="current-user-tag">Bạn</span>}
                            </div>
                          </div>
                        </td>
                        <td>{item.Email}</td>
                        <td>{item.SoDienThoai || 'Chưa cập nhật'}</td>
                        <td>
                          <span
                            className={`badge ${
                              isAdmin ? 'badge-admin' : 'badge-user'
                            }`}
                          >
                            {isAdmin ? '🛡️ ADMIN' : '👤 USER'}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`status-pill ${
                              item.TrangThai === 'ACTIVE'
                                ? 'status-pill-active'
                                : item.TrangThai === 'BLOCKED'
                                ? 'status-pill-blocked'
                                : 'status-pill-inactive'
                            }`}
                          >
                            {item.TrangThai === 'ACTIVE'
                              ? '🟢 Hoạt động'
                              : item.TrangThai === 'BLOCKED'
                              ? '🔴 Đã khóa'
                              : '🟡 Tạm ngưng'}
                          </span>
                        </td>
                        <td>
                          {item.NgayTao
                            ? new Date(item.NgayTao).toLocaleDateString('vi-VN')
                            : 'N/A'}
                        </td>
                        <td>
                          <div className="user-row-actions">
                            <button
                              onClick={() => handleOpenDetail(item.MaKhachHang)}
                              className="btn-action-view"
                              title="Xem chi tiết tài khoản"
                            >
                              👁️ Chi tiết
                            </button>

                            <button
                              onClick={() => handleOpenEdit(item)}
                              className="btn-action-edit"
                              title="Chỉnh sửa thông tin"
                            >
                              ✏️ Sửa
                            </button>

                            {item.TrangThai === 'ACTIVE' ? (
                              isSelf ? (
                                <button
                                  className="btn-action-disabled"
                                  disabled
                                  title="Không thể tự khóa tài khoản của bạn"
                                >
                                  🔒 Khóa
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleOpenStatusModal(item, 'BLOCKED')}
                                  className="btn-action-block"
                                  title="Khóa tài khoản người dùng"
                                >
                                  🔒 Khóa
                                </button>
                              )
                            ) : (
                              <button
                                onClick={() => handleOpenStatusModal(item, 'ACTIVE')}
                                className="btn-action-activate"
                                title="Mở khóa và kích hoạt tài khoản"
                              >
                                🔓 Mở khóa
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Phân trang */}
          {pagination.totalPages > 1 && (
            <div className="table-pagination">
              <span className="pagination-info">
                Hiển thị trang <strong>{pagination.page}</strong> / <strong>{pagination.totalPages}</strong> (Tổng cộng {pagination.total} tài khoản)
              </span>
              <div className="pagination-buttons">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => fetchUsers(pagination.page - 1)}
                  className="btn-page"
                >
                  &laquo; Trước
                </button>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`btn-page ${p === pagination.page ? 'active' : ''}`}
                    onClick={() => fetchUsers(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchUsers(pagination.page + 1)}
                  className="btn-page"
                >
                  Sau &raquo;
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================
          MODAL 1: XEM CHI TIẾT NGƯỜI DÙNG
          =================================================== */}
      {detailModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box modal-lg">
            <div className="modal-header">
              <h3>👤 Chi Tiết Tài Khoản #{detailModal.user?.MaKhachHang}</h3>
              <button
                onClick={() => setDetailModal({ isOpen: false, user: null, loading: false })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              {detailModal.loading || !detailModal.user ? (
                <div className="modal-loading">
                  <div className="spinner"></div>
                  <p>Đang tải thông tin chi tiết...</p>
                </div>
              ) : (
                <div className="user-detail-container">
                  <div className="detail-top-card">
                    <div className="detail-avatar">
                      {detailModal.user.HoTen?.charAt(0).toUpperCase()}
                    </div>
                    <div className="detail-header-info">
                      <h2>{detailModal.user.HoTen}</h2>
                      <p className="detail-email">{detailModal.user.Email}</p>
                      <div className="detail-badges">
                        {detailModal.user.roles?.map((r) => (
                          <span
                            key={r.MaVaiTro}
                            className={`badge ${
                              r.TenVaiTro === 'ADMIN' ? 'badge-admin' : 'badge-user'
                            }`}
                          >
                            {r.TenVaiTro === 'ADMIN' ? '🛡️ Quản trị viên' : '👤 Khách hàng'}
                          </span>
                        ))}
                        <span
                          className={`status-pill ${
                            detailModal.user.TrangThai === 'ACTIVE'
                              ? 'status-pill-active'
                              : 'status-pill-blocked'
                          }`}
                        >
                          {detailModal.user.TrangThai}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="detail-grid">
                    <div className="detail-section">
                      <h4>Thông Tin Cá Nhân</h4>
                      <ul className="detail-list">
                        <li>
                          <span>Số điện thoại:</span>
                          <strong>{detailModal.user.SoDienThoai || 'Chưa cập nhật'}</strong>
                        </li>
                        <li>
                          <span>Ngày sinh:</span>
                          <strong>
                            {detailModal.user.NgaySinh
                              ? new Date(detailModal.user.NgaySinh).toLocaleDateString('vi-VN')
                              : 'Chưa cập nhật'}
                          </strong>
                        </li>
                        <li>
                          <span>Ngày tạo tài khoản:</span>
                          <strong>
                            {detailModal.user.NgayTao
                              ? new Date(detailModal.user.NgayTao).toLocaleString('vi-VN')
                              : 'N/A'}
                          </strong>
                        </li>
                        <li>
                          <span>Cập nhật lần cuối:</span>
                          <strong>
                            {detailModal.user.NgayCapNhat
                              ? new Date(detailModal.user.NgayCapNhat).toLocaleString('vi-VN')
                              : 'N/A'}
                          </strong>
                        </li>
                      </ul>
                    </div>

                    <div className="detail-section">
                      <h4>Thống Kê Đơn Hàng</h4>
                      <ul className="detail-list">
                        <li>
                          <span>Tổng số đơn đã đặt:</span>
                          <strong>
                            {detailModal.user.orderSummary?.TongDonHang || 0} đơn hàng
                          </strong>
                        </li>
                        <li>
                          <span>Tổng số tiền đã chi:</span>
                          <strong className="text-price-highlight">
                            {Number(
                              detailModal.user.orderSummary?.TongChiTieu || 0
                            ).toLocaleString('vi-VN')}{' '}
                            đ
                          </strong>
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Danh sách địa chỉ giao hàng */}
                  <div className="detail-section detail-addresses">
                    <h4>Địa Chỉ Giao Hàng Đã Lưu ({detailModal.user.addresses?.length || 0})</h4>
                    {detailModal.user.addresses?.length === 0 ? (
                      <p className="empty-subtext">Khách hàng chưa lưu địa chỉ nào.</p>
                    ) : (
                      <div className="address-cards-list">
                        {detailModal.user.addresses?.map((addr) => (
                          <div key={addr.MaDiaChi} className="address-mini-card">
                            <div className="addr-header">
                              <strong>{addr.TenNguoiNhan}</strong>
                              <span>{addr.SoDienThoai}</span>
                              {addr.LaMacDinh && (
                                <span className="badge-default-addr">Mặc định</span>
                              )}
                            </div>
                            <p className="addr-body">
                              {addr.DiaChiChiTiet}, {addr.PhuongXa}, {addr.QuanHuyen},{' '}
                              {addr.TinhThanh}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                onClick={() => setDetailModal({ isOpen: false, user: null, loading: false })}
                className="btn-secondary"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL 2: CHỈNH SỬA THÔNG TIN NGƯỜI DÙNG
          =================================================== */}
      {editModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>✏️ Chỉnh Sửa Thông Tin #{editModal.user?.MaKhachHang}</h3>
              <button
                onClick={() => setEditModal({ isOpen: false, user: null, formData: {}, errors: {} })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>
                    Họ và tên <span className="required">*</span>:
                  </label>
                  <input
                    type="text"
                    value={editModal.formData.hoTen}
                    onChange={(e) =>
                      setEditModal({
                        ...editModal,
                        formData: { ...editModal.formData, hoTen: e.target.value },
                        errors: { ...editModal.errors, hoTen: '' },
                      })
                    }
                    placeholder="Nhập họ và tên"
                    className={editModal.errors.hoTen ? 'input-error' : ''}
                    required
                  />
                  {editModal.errors.hoTen && (
                    <span className="error-text">{editModal.errors.hoTen}</span>
                  )}
                </div>

                <div className="form-group">
                  <label>Số điện thoại:</label>
                  <input
                    type="tel"
                    value={editModal.formData.soDienThoai}
                    onChange={(e) =>
                      setEditModal({
                        ...editModal,
                        formData: { ...editModal.formData, soDienThoai: e.target.value },
                        errors: { ...editModal.errors, soDienThoai: '' },
                      })
                    }
                    placeholder="0912345678"
                    className={editModal.errors.soDienThoai ? 'input-error' : ''}
                  />
                  {editModal.errors.soDienThoai && (
                    <span className="error-text">{editModal.errors.soDienThoai}</span>
                  )}
                </div>

                <div className="form-group">
                  <label>Ngày sinh:</label>
                  <input
                    type="date"
                    value={editModal.formData.ngaySinh}
                    onChange={(e) =>
                      setEditModal({
                        ...editModal,
                        formData: { ...editModal.formData, ngaySinh: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() =>
                    setEditModal({ isOpen: false, user: null, formData: {}, errors: {} })
                  }
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL 3: XÁC NHẬN KHÓA / KÍCH HOẠT TÀI KHOẢN
          =================================================== */}
      {statusModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>
                {statusModal.targetStatus === 'BLOCKED'
                  ? '🔒 Xác Nhận Khóa Tài Khoản'
                  : '🔓 Xác Nhận Mở Khóa Tài Khoản'}
              </h3>
              <button
                onClick={() => setStatusModal({ isOpen: false, user: null, targetStatus: '' })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p>
                Bạn có chắc chắn muốn{' '}
                <strong>
                  {statusModal.targetStatus === 'BLOCKED' ? 'KHÓA' : 'MỞ KHÓA VÀ KÍCH HOẠT'}
                </strong>{' '}
                tài khoản của người dùng <strong>{statusModal.user?.HoTen}</strong> (
                {statusModal.user?.Email})?
              </p>
              {statusModal.targetStatus === 'BLOCKED' && (
                <div className="modal-warning">
                  ⚠️ Lưu ý: Khi bị khóa, người dùng này sẽ không thể đăng nhập vào hệ thống để mua
                  sắm hoặc sử dụng bất kỳ dịch vụ nào.
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                onClick={() => setStatusModal({ isOpen: false, user: null, targetStatus: '' })}
                className="btn-secondary"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmStatusChange}
                className={statusModal.targetStatus === 'BLOCKED' ? 'btn-danger' : 'btn-primary'}
                disabled={submitting}
              >
                {statusModal.targetStatus === 'BLOCKED'
                  ? 'Xác nhận khóa'
                  : 'Xác nhận mở khóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL 4: TẠO TÀI KHOẢN MỚI
          =================================================== */}
      {createModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>➕ Thêm Tài Khoản Người Dùng Mới</h3>
              <button
                onClick={() => setCreateModal({ isOpen: false, formData: {}, errors: {} })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>
                    Họ và tên <span className="required">*</span>:
                  </label>
                  <input
                    type="text"
                    value={createModal.formData.hoTen}
                    onChange={(e) =>
                      setCreateModal({
                        ...createModal,
                        formData: { ...createModal.formData, hoTen: e.target.value },
                        errors: { ...createModal.errors, hoTen: '' },
                      })
                    }
                    placeholder="Nguyễn Văn A"
                    className={createModal.errors.hoTen ? 'input-error' : ''}
                    required
                  />
                  {createModal.errors.hoTen && (
                    <span className="error-text">{createModal.errors.hoTen}</span>
                  )}
                </div>

                <div className="form-group">
                  <label>
                    Địa chỉ Email <span className="required">*</span>:
                  </label>
                  <input
                    type="email"
                    value={createModal.formData.email}
                    onChange={(e) =>
                      setCreateModal({
                        ...createModal,
                        formData: { ...createModal.formData, email: e.target.value },
                        errors: { ...createModal.errors, email: '' },
                      })
                    }
                    placeholder="user@example.com"
                    className={createModal.errors.email ? 'input-error' : ''}
                    required
                  />
                  {createModal.errors.email && (
                    <span className="error-text">{createModal.errors.email}</span>
                  )}
                </div>

                <div className="form-group">
                  <label>
                    Mật khẩu khởi tạo <span className="required">*</span>:
                  </label>
                  <input
                    type="password"
                    value={createModal.formData.matKhau}
                    onChange={(e) =>
                      setCreateModal({
                        ...createModal,
                        formData: { ...createModal.formData, matKhau: e.target.value },
                        errors: { ...createModal.errors, matKhau: '' },
                      })
                    }
                    placeholder="Tối thiểu 6 ký tự"
                    className={createModal.errors.matKhau ? 'input-error' : ''}
                    required
                  />
                  {createModal.errors.matKhau && (
                    <span className="error-text">{createModal.errors.matKhau}</span>
                  )}
                </div>

                <div className="form-group">
                  <label>Số điện thoại:</label>
                  <input
                    type="tel"
                    value={createModal.formData.soDienThoai}
                    onChange={(e) =>
                      setCreateModal({
                        ...createModal,
                        formData: { ...createModal.formData, soDienThoai: e.target.value },
                        errors: { ...createModal.errors, soDienThoai: '' },
                      })
                    }
                    placeholder="0912345678"
                    className={createModal.errors.soDienThoai ? 'input-error' : ''}
                  />
                  {createModal.errors.soDienThoai && (
                    <span className="error-text">{createModal.errors.soDienThoai}</span>
                  )}
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Vai trò:</label>
                    <select
                      value={createModal.formData.vaiTro}
                      onChange={(e) =>
                        setCreateModal({
                          ...createModal,
                          formData: { ...createModal.formData, vaiTro: e.target.value },
                        })
                      }
                    >
                      <option value="USER">Khách hàng (USER)</option>
                      <option value="ADMIN">Quản trị viên (ADMIN)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Trạng thái ban đầu:</label>
                    <select
                      value={createModal.formData.trangThai}
                      onChange={(e) =>
                        setCreateModal({
                          ...createModal,
                          formData: { ...createModal.formData, trangThai: e.target.value },
                        })
                      }
                    >
                      <option value="ACTIVE">Hoạt động (ACTIVE)</option>
                      <option value="INACTIVE">Tạm ngưng (INACTIVE)</option>
                      <option value="BLOCKED">Bị khóa (BLOCKED)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setCreateModal({ isOpen: false, formData: {}, errors: {} })}
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Đang tạo...' : 'Tạo Tài Khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
