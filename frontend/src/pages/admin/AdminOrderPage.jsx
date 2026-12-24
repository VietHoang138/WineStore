import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { orderService } from '../../services/orderService';
import { useToast } from '../../hooks/useToast';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../../utils/imageHelper';

const ORDER_STATUS_META = {
  PENDING: { label: 'Chờ xác nhận', className: 'order-status-pending' },
  CONFIRMED: { label: 'Đã xác nhận', className: 'order-status-confirmed' },
  PROCESSING: { label: 'Đang chuẩn bị', className: 'order-status-processing' },
  SHIPPING: { label: 'Đang giao hàng', className: 'order-status-shipping' },
  COMPLETED: { label: 'Hoàn thành', className: 'order-status-completed' },
  CANCELLED: { label: 'Đã hủy', className: 'order-status-cancelled' },
};

const PAYMENT_STATUS_META = {
  UNPAID: { label: 'Chưa thanh toán', className: 'pay-status-unpaid' },
  PAID: { label: 'Đã thanh toán', className: 'pay-status-paid' },
  FAILED: { label: 'Thất bại', className: 'pay-status-failed' },
  REFUNDED: { label: 'Đã hoàn tiền', className: 'pay-status-refunded' },
};

const PAYMENT_METHOD_LABEL = {
  COD: 'Thanh toán khi nhận (COD)',
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
  VNPAY: 'Ví VNPAY',
};

export const AdminOrderPage = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    AllCount: 0,
    PendingCount: 0,
    ProcessingCount: 0,
    CompletedCount: 0,
    CancelledCount: 0,
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');

  // Modal Chi tiết & Cập nhật trạng thái
  const [detailModal, setDetailModal] = useState({
    isOpen: false,
    order: null,
    loading: false,
    nextOrderStatus: '',
    nextPaymentStatus: '',
  });

  const fetchOrders = async (page = 1, override = null) => {
    setLoading(true);
    const f = override || {
      search,
      statusFilter,
      paymentStatusFilter,
      paymentMethodFilter,
    };
    try {
      const res = await orderService.getAdminOrders({
        page,
        limit: 10,
        search: f.search.trim() || undefined,
        status: f.statusFilter || undefined,
        paymentStatus: f.paymentStatusFilter || undefined,
        paymentMethod: f.paymentMethodFilter || undefined,
      });

      if (res?.success) {
        setOrders(res.data || []);
        if (res.stats) setStats(res.stats);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch (err) {
      toast.error(err?.message || 'Lỗi khi tải danh sách đơn hàng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(1);
  }, [statusFilter, paymentStatusFilter, paymentMethodFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOrders(1);
  };

  const handleResetFilters = () => {
    const empty = {
      search: '',
      statusFilter: '',
      paymentStatusFilter: '',
      paymentMethodFilter: '',
    };
    setSearch('');
    setStatusFilter('');
    setPaymentStatusFilter('');
    setPaymentMethodFilter('');
    fetchOrders(1, empty);
  };

  const handleOpenDetail = async (orderId) => {
    setDetailModal({
      isOpen: true,
      order: null,
      loading: true,
      nextOrderStatus: '',
      nextPaymentStatus: '',
    });

    try {
      const res = await orderService.getAdminOrderById(orderId);
      if (res?.success && res.data) {
        setDetailModal({
          isOpen: true,
          order: res.data,
          loading: false,
          nextOrderStatus: res.data.TrangThaiDonHang,
          nextPaymentStatus: res.data.TrangThaiThanhToan,
        });
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể tải chi tiết đơn hàng.');
      setDetailModal({
        isOpen: false,
        order: null,
        loading: false,
        nextOrderStatus: '',
        nextPaymentStatus: '',
      });
    }
  };

  const handleQuickStatusUpdate = async (orderId, trangThaiDonHang) => {
    setSubmitting(true);
    try {
      const res = await orderService.updateOrderStatus(orderId, { trangThaiDonHang });
      if (res?.success) {
        toast.success(res.message || 'Cập nhật trạng thái đơn hàng thành công!');
        fetchOrders(pagination.page);
      }
    } catch (err) {
      toast.error(err?.message || 'Cập nhật trạng thái thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDetailStatusSubmit = async (e) => {
    e.preventDefault();
    if (!detailModal.order) return;

    setSubmitting(true);
    try {
      const res = await orderService.updateOrderStatus(detailModal.order.MaDonHang, {
        trangThaiDonHang: detailModal.nextOrderStatus,
        trangThaiThanhToan: detailModal.nextPaymentStatus,
      });

      if (res?.success) {
        toast.success(res.message || 'Cập nhật đơn hàng thành công!');
        setDetailModal((prev) => ({
          ...prev,
          order: {
            ...prev.order,
            TrangThaiDonHang: res.data.TrangThaiDonHang,
            TrangThaiThanhToan: res.data.TrangThaiThanhToan,
            ThoiGianThanhToan: res.data.ThoiGianThanhToan,
          },
        }));
        fetchOrders(pagination.page);
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể cập nhật trạng thái đơn hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout
      title="Quản Lý Đơn Hàng"
      subtitle="Theo dõi đơn hàng, kiểm tra chi tiết sản phẩm và cập nhật trạng thái giao hàng / thanh toán"
    >
      <div className="admin-orders-view">
        {/* Thẻ lọc nhanh theo trạng thái đơn hàng */}
        <div className="role-stats-summary">
          <div
            className={`stat-pill ${statusFilter === '' ? 'active' : ''}`}
            onClick={() => setStatusFilter('')}
          >
            <span>📦 Tất cả đơn</span>
            <strong>{stats.AllCount || 0}</strong>
          </div>

          <div
            className={`stat-pill ${statusFilter === 'PENDING' ? 'active' : ''}`}
            onClick={() => setStatusFilter('PENDING')}
          >
            <span>⏳ Chờ xác nhận</span>
            <strong>{stats.PendingCount || 0}</strong>
          </div>

          <div
            className={`stat-pill ${statusFilter === 'SHIPPING' ? 'active' : ''}`}
            onClick={() => setStatusFilter('SHIPPING')}
          >
            <span>🚚 Đang xử lý / Giao</span>
            <strong>{stats.ProcessingCount || 0}</strong>
          </div>

          <div
            className={`stat-pill ${statusFilter === 'COMPLETED' ? 'active' : ''}`}
            onClick={() => setStatusFilter('COMPLETED')}
          >
            <span>✅ Hoàn thành</span>
            <strong>{stats.CompletedCount || 0}</strong>
          </div>

          <div
            className={`stat-pill ${statusFilter === 'CANCELLED' ? 'active' : ''}`}
            onClick={() => setStatusFilter('CANCELLED')}
          >
            <span>❌ Đã hủy</span>
            <strong>{stats.CancelledCount || 0}</strong>
          </div>
        </div>

        {/* Thanh tìm kiếm & bộ lọc */}
        <div className="admin-actions-bar product-filter-bar">
          <form onSubmit={handleSearchSubmit} className="product-filter-form">
            <div className="filter-search-input">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo mã đơn (DH...), tên người nhận, SĐT, email..."
              />
            </div>

            <div className="filter-select-group">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Trạng thái đơn hàng"
              >
                <option value="">Tất cả trạng thái đơn</option>
                <option value="PENDING">Chờ xác nhận</option>
                <option value="CONFIRMED">Đã xác nhận</option>
                <option value="PROCESSING">Đang chuẩn bị</option>
                <option value="SHIPPING">Đang giao hàng</option>
                <option value="COMPLETED">Hoàn thành</option>
                <option value="CANCELLED">Đã hủy</option>
              </select>
            </div>

            <div className="filter-select-group">
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                aria-label="Trạng thái thanh toán"
              >
                <option value="">Tất cả thanh toán</option>
                <option value="UNPAID">Chưa thanh toán</option>
                <option value="PAID">Đã thanh toán</option>
                <option value="FAILED">Thất bại</option>
                <option value="REFUNDED">Đã hoàn tiền</option>
              </select>
            </div>

            <div className="filter-select-group">
              <select
                value={paymentMethodFilter}
                onChange={(e) => setPaymentMethodFilter(e.target.value)}
                aria-label="Phương thức thanh toán"
              >
                <option value="">Tất cả phương thức</option>
                <option value="COD">COD</option>
                <option value="BANK_TRANSFER">Chuyển khoản</option>
                <option value="VNPAY">VNPAY</option>
              </select>
            </div>

            <button type="submit" className="btn-primary">
              Tìm & Lọc
            </button>

            {(search || statusFilter || paymentStatusFilter || paymentMethodFilter) && (
              <button type="button" onClick={handleResetFilters} className="btn-secondary">
                Đặt lại
              </button>
            )}
          </form>
        </div>

        {/* Bảng danh sách đơn hàng */}
        <div className="admin-table-card">
          {loading ? (
            <div className="table-loading">
              <div className="spinner"></div>
              <p>Đang tải danh sách đơn hàng...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="table-empty">
              <p>Không tìm thấy đơn hàng nào phù hợp.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Mã Đơn</th>
                    <th>Người Nhận / Khách Hàng</th>
                    <th>SL</th>
                    <th>Tổng Thanh Toán</th>
                    <th>Thanh Toán</th>
                    <th>Trạng Thái Đơn</th>
                    <th>Ngày Đặt</th>
                    <th style={{ textAlign: 'center' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((item) => {
                    const orderMeta = ORDER_STATUS_META[item.TrangThaiDonHang] || {
                      label: item.TrangThaiDonHang,
                      className: '',
                    };
                    const payMeta = PAYMENT_STATUS_META[item.TrangThaiThanhToan] || {
                      label: item.TrangThaiThanhToan,
                      className: '',
                    };

                    return (
                      <tr key={item.MaDonHang}>
                        <td>
                          <code className="slug-tag">{item.MaDonHangCode}</code>
                        </td>
                        <td>
                          <div className="product-name-cell">
                            <strong className="category-title-text">{item.TenNguoiNhan}</strong>
                            <small className="product-sub-meta">
                              {item.SoDienThoaiNhan}
                              {item.EmailKhachHang ? ` • ${item.EmailKhachHang}` : ''}
                            </small>
                          </div>
                        </td>
                        <td>{item.TongSoLuongSP || 0} chai</td>
                        <td>
                          <strong style={{ color: 'var(--primary-color)' }}>
                            {Number(item.TongThanhToan).toLocaleString('vi-VN')} đ
                          </strong>
                        </td>
                        <td>
                          <div className="product-name-cell">
                            <span className={`status-pill ${payMeta.className}`}>
                              {payMeta.label}
                            </span>
                            <small className="product-sub-meta">{item.PhuongThucThanhToan}</small>
                          </div>
                        </td>
                        <td>
                          <span className={`status-pill ${orderMeta.className}`}>
                            {orderMeta.label}
                          </span>
                        </td>
                        <td>
                          {item.NgayDat
                            ? new Date(item.NgayDat).toLocaleString('vi-VN')
                            : 'N/A'}
                        </td>
                        <td>
                          <div className="user-row-actions">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(item.MaDonHang)}
                              className="btn-action-view"
                              title="Xem chi tiết & Cập nhật đơn hàng"
                            >
                              👁️ Chi tiết
                            </button>

                            {item.TrangThaiDonHang === 'PENDING' && (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() =>
                                  handleQuickStatusUpdate(item.MaDonHang, 'CONFIRMED')
                                }
                                className="btn-action-activate"
                                title="Xác nhận đơn hàng nhanh"
                              >
                                ✓ Duyệt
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
                Trang <strong>{pagination.page}</strong> / <strong>{pagination.totalPages}</strong>{' '}
                (Tổng {pagination.total} đơn hàng)
              </span>
              <div className="pagination-buttons">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => fetchOrders(pagination.page - 1)}
                  className="btn-page"
                >
                  &laquo; Trước
                </button>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`btn-page ${p === pagination.page ? 'active' : ''}`}
                    onClick={() => fetchOrders(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchOrders(pagination.page + 1)}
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
          MODAL CHI TIẾT ĐƠN HÀNG & CẬP NHẬT TRẠNG THÁI
          =================================================== */}
      {detailModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box modal-lg">
            <div className="modal-header">
              <h3>
                📦 Chi Tiết Đơn Hàng{' '}
                {detailModal.order?.MaDonHangCode ? `#${detailModal.order.MaDonHangCode}` : ''}
              </h3>
              <button
                onClick={() =>
                  setDetailModal({
                    isOpen: false,
                    order: null,
                    loading: false,
                    nextOrderStatus: '',
                    nextPaymentStatus: '',
                  })
                }
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {detailModal.loading || !detailModal.order ? (
                <div className="modal-loading">
                  <div className="spinner"></div>
                  <p>Đang tải chi tiết đơn hàng...</p>
                </div>
              ) : (
                <div className="user-detail-container">
                  <div className="detail-grid">
                    <div className="detail-section">
                      <h4>Thông Tin Giao Hàng</h4>
                      <ul className="detail-list">
                        <li>
                          <span>Người nhận:</span>
                          <strong>{detailModal.order.TenNguoiNhan}</strong>
                        </li>
                        <li>
                          <span>Số điện thoại:</span>
                          <strong>{detailModal.order.SoDienThoaiNhan}</strong>
                        </li>
                        <li>
                          <span>Địa chỉ:</span>
                          <strong style={{ textAlign: 'right', maxWidth: '65%' }}>
                            {detailModal.order.DiaChiGiaoHang}
                          </strong>
                        </li>
                        <li>
                          <span>Ghi chú:</span>
                          <span>{detailModal.order.GhiChu || 'Không có'}</span>
                        </li>
                      </ul>
                    </div>

                    <div className="detail-section">
                      <h4>Thông Tin Thanh Toán</h4>
                      <ul className="detail-list">
                        <li>
                          <span>Tài khoản đặt:</span>
                          <strong>
                            {detailModal.order.TenKhachHang} ({detailModal.order.EmailKhachHang})
                          </strong>
                        </li>
                        <li>
                          <span>Phương thức:</span>
                          <strong>
                            {PAYMENT_METHOD_LABEL[detailModal.order.PhuongThucThanhToan] ||
                              detailModal.order.PhuongThucThanhToan}
                          </strong>
                        </li>
                        <li>
                          <span>Tiền hàng:</span>
                          <span>
                            {Number(detailModal.order.TongTienHang).toLocaleString('vi-VN')} đ
                          </span>
                        </li>
                        <li>
                          <span>Phí vận chuyển:</span>
                          <span>
                            {Number(detailModal.order.PhiVanChuyen).toLocaleString('vi-VN')} đ
                          </span>
                        </li>
                        <li>
                          <span>Tổng thanh toán:</span>
                          <strong className="text-price-highlight">
                            {Number(detailModal.order.TongThanhToan).toLocaleString('vi-VN')} đ
                          </strong>
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Danh sách sản phẩm trong đơn */}
                  <div className="detail-section">
                    <h4>Sản Phẩm Trong Đơn ({detailModal.order.items?.length || 0})</h4>
                    <div className="table-responsive">
                      <table className="admin-data-table">
                        <thead>
                          <tr>
                            <th>Ảnh</th>
                            <th>Sản Phẩm</th>
                            <th>Đơn Giá</th>
                            <th>SL</th>
                            <th>Thành Tiền</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailModal.order.items?.map((prod) => (
                            <tr key={prod.MaChiTietDonHang}>
                              <td>
                                <div className="category-thumbnail-box">
                                  <img
                                    src={getImageUrl(prod.AnhDaiDien)}
                                    alt={prod.TenSanPham}
                                    className="category-thumbnail-img"
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.src = LOCAL_WINE_PLACEHOLDER;
                                    }}
                                  />
                                </div>
                              </td>
                              <td>
                                <div className="product-name-cell">
                                  <strong>{prod.TenSanPham}</strong>
                                  {prod.MaSKU && <small>SKU: {prod.MaSKU}</small>}
                                </div>
                              </td>
                              <td>{Number(prod.DonGia).toLocaleString('vi-VN')} đ</td>
                              <td>{prod.SoLuong}</td>
                              <td>
                                <strong>{Number(prod.ThanhTien).toLocaleString('vi-VN')} đ</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Form cập nhật trạng thái */}
                  <form onSubmit={handleDetailStatusSubmit} className="detail-section">
                    <h4>Cập Nhật Trạng Thái Đơn Hàng</h4>
                    <div className="form-row-2">
                      <div className="form-group">
                        <label>Trạng thái đơn hàng:</label>
                        <select
                          value={detailModal.nextOrderStatus}
                          onChange={(e) =>
                            setDetailModal((prev) => ({
                              ...prev,
                              nextOrderStatus: e.target.value,
                            }))
                          }
                        >
                          <option value="PENDING">Chờ xác nhận (PENDING)</option>
                          <option value="CONFIRMED">Đã xác nhận (CONFIRMED)</option>
                          <option value="PROCESSING">Đang chuẩn bị (PROCESSING)</option>
                          <option value="SHIPPING">Đang giao hàng (SHIPPING)</option>
                          <option value="COMPLETED">Hoàn thành (COMPLETED)</option>
                          <option value="CANCELLED">Đã hủy (CANCELLED)</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label>Trạng thái thanh toán:</label>
                        <select
                          value={detailModal.nextPaymentStatus}
                          onChange={(e) =>
                            setDetailModal((prev) => ({
                              ...prev,
                              nextPaymentStatus: e.target.value,
                            }))
                          }
                        >
                          <option value="UNPAID">Chưa thanh toán (UNPAID)</option>
                          <option value="PAID">Đã thanh toán (PAID)</option>
                          <option value="FAILED">Thất bại (FAILED)</option>
                          <option value="REFUNDED">Đã hoàn tiền (REFUNDED)</option>
                        </select>
                      </div>
                    </div>

                    {detailModal.nextOrderStatus === 'CANCELLED' &&
                      detailModal.order.TrangThaiDonHang !== 'CANCELLED' && (
                        <div className="modal-warning">
                          ⚠️ Khi chuyển sang trạng thái Đã hủy, hệ thống sẽ tự động hoàn lại số lượng
                          tồn kho cho các sản phẩm trong đơn.
                        </div>
                      )}

                    <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                      <button type="submit" className="btn-primary" disabled={submitting}>
                        {submitting ? 'Đang cập nhật...' : 'Lưu Trạng Thái'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                onClick={() =>
                  setDetailModal({
                    isOpen: false,
                    order: null,
                    loading: false,
                    nextOrderStatus: '',
                    nextPaymentStatus: '',
                  })
                }
                className="btn-secondary"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
