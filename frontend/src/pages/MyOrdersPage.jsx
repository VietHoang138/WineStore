import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '../services/orderService';
import { useToast } from '../hooks/useToast';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../utils/imageHelper';

const STATUS_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ xác nhận' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'PROCESSING', label: 'Đang chuẩn bị' },
  { value: 'SHIPPING', label: 'Đang giao hàng' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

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
  COD: 'Thanh toán khi nhận hàng (COD)',
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
  VNPAY: 'Ví VNPAY',
};

const TRACKING_STEPS = [
  { key: 'PENDING', label: 'Đặt hàng' },
  { key: 'CONFIRMED', label: 'Xác nhận' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'COMPLETED', label: 'Hoàn thành' },
];

const getStepIndex = (status) => {
  if (status === 'PENDING') return 0;
  if (status === 'CONFIRMED' || status === 'PROCESSING') return 1;
  if (status === 'SHIPPING') return 2;
  if (status === 'COMPLETED') return 3;
  return -1;
};

export const MyOrdersPage = () => {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const [detailModal, setDetailModal] = useState({
    isOpen: false,
    order: null,
    loading: false,
  });

  const [cancelModal, setCancelModal] = useState({
    isOpen: false,
    order: null,
  });

  const fetchOrders = async (status = statusFilter) => {
    setLoading(true);
    try {
      const res = await orderService.getMyOrders({
        status: status || undefined,
      });
      if (res?.success) {
        setOrders(res.data || []);
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể tải danh sách đơn hàng của bạn.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(statusFilter);
  }, [statusFilter]);

  const handleOpenDetail = async (orderId) => {
    setDetailModal({ isOpen: true, order: null, loading: true });
    try {
      const res = await orderService.getOrderById(orderId);
      if (res?.success && res.data) {
        setDetailModal({ isOpen: true, order: res.data, loading: false });
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể tải chi tiết đơn hàng.');
      setDetailModal({ isOpen: false, order: null, loading: false });
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelModal.order) return;
    const targetOrder = cancelModal.order;
    setCancelModal({ isOpen: false, order: null });
    setCancellingId(targetOrder.MaDonHang);

    try {
      const res = await orderService.cancelMyOrder(targetOrder.MaDonHang);
      if (res?.success) {
        toast.success(res.message || 'Đã hủy đơn hàng thành công!');
        fetchOrders(statusFilter);
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể hủy đơn hàng.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="section-container my-orders-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <span className="breadcrumb-current">Theo dõi đơn hàng</span>
      </nav>

      <div className="checkout-header">
        <h2 className="section-title">Theo Dõi Đơn Hàng Của Tôi</h2>
        <Link to="/products" className="btn-secondary btn-sm">
          + Tiếp tục mua sắm
        </Link>
      </div>

      {/* Tabs lọc trạng thái */}
      <div className="order-status-tabs">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            className={`order-tab-btn ${statusFilter === tab.value ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Danh sách đơn hàng */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Đang tải danh sách đơn hàng...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="checkout-empty-card">
          <span className="empty-icon">📦</span>
          <h2>Chưa Có Đơn Hàng Nào</h2>
          <p>
            {statusFilter
              ? 'Không có đơn hàng nào ở trạng thái này.'
              : 'Bạn chưa đặt đơn hàng nào tại WineStore.'}
          </p>
          <Link to="/products" className="btn-primary">
            Khám phá rượu vang ngay
          </Link>
        </div>
      ) : (
        <div className="my-orders-list">
          {orders.map((order) => {
            const orderMeta = ORDER_STATUS_META[order.TrangThaiDonHang] || {
              label: order.TrangThaiDonHang,
              className: '',
            };
            const payMeta = PAYMENT_STATUS_META[order.TrangThaiThanhToan] || {
              label: order.TrangThaiThanhToan,
              className: '',
            };
            const currentStep = getStepIndex(order.TrangThaiDonHang);

            return (
              <div key={order.MaDonHang} className="my-order-card">
                <div className="my-order-card-header">
                  <div className="my-order-code-group">
                    <span className="order-code-tag">#{order.MaDonHangCode}</span>
                    <span className="order-date-text">
                      Đặt lúc: {new Date(order.NgayDat).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <div className="my-order-badges">
                    <span className={`status-pill ${payMeta.className}`}>{payMeta.label}</span>
                    <span className={`status-pill ${orderMeta.className}`}>{orderMeta.label}</span>
                  </div>
                </div>

                {/* Thanh tiến trình theo dõi trạng thái */}
                {order.TrangThaiDonHang !== 'CANCELLED' ? (
                  <div className="order-tracking-bar">
                    {TRACKING_STEPS.map((step, idx) => {
                      const isDone = idx <= currentStep;
                      return (
                        <div
                          key={step.key}
                          className={`tracking-step ${isDone ? 'done' : ''}`}
                        >
                          <div className="tracking-dot">{isDone ? '✓' : idx + 1}</div>
                          <span className="tracking-label">{step.label}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="order-cancelled-banner">
                    ❌ Đơn hàng này đã bị hủy.
                  </div>
                )}

                <div className="my-order-card-body">
                  <div className="my-order-info-col">
                    <p>
                      <strong>Người nhận:</strong> {order.TenNguoiNhan} ({order.SoDienThoaiNhan})
                    </p>
                    <p>
                      <strong>Địa chỉ giao:</strong> {order.DiaChiGiaoHang}
                    </p>
                    <p>
                      <strong>Thanh toán:</strong>{' '}
                      {PAYMENT_METHOD_LABEL[order.PhuongThucThanhToan] ||
                        order.PhuongThucThanhToan}
                    </p>
                  </div>

                  <div className="my-order-summary-col">
                    <span className="my-order-qty">{order.TongSoLuongSP || 0} sản phẩm</span>
                    <strong className="my-order-total">
                      {Number(order.TongThanhToan).toLocaleString('vi-VN')} đ
                    </strong>
                  </div>
                </div>

                <div className="my-order-card-footer">
                  <button
                    type="button"
                    onClick={() => handleOpenDetail(order.MaDonHang)}
                    className="btn-secondary btn-sm"
                  >
                    👁️ Xem chi tiết đơn hàng
                  </button>

                  {order.TrangThaiDonHang === 'PENDING' && (
                    <button
                      type="button"
                      disabled={cancellingId === order.MaDonHang}
                      onClick={() => setCancelModal({ isOpen: true, order })}
                      className="btn-cart-remove"
                    >
                      {cancellingId === order.MaDonHang ? 'Đang hủy...' : '❌ Hủy đơn hàng'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Chi tiết đơn hàng */}
      {detailModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box modal-lg">
            <div className="modal-header">
              <h3>
                📦 Chi Tiết Đơn Hàng{' '}
                {detailModal.order?.MaDonHangCode ? `#${detailModal.order.MaDonHangCode}` : ''}
              </h3>
              <button
                onClick={() => setDetailModal({ isOpen: false, order: null, loading: false })}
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
                      <h4>Thông Tin Nhận Hàng</h4>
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
                      <h4>Trạng Thái & Thanh Toán</h4>
                      <ul className="detail-list">
                        <li>
                          <span>Trạng thái đơn:</span>
                          <strong>
                            {ORDER_STATUS_META[detailModal.order.TrangThaiDonHang]?.label ||
                              detailModal.order.TrangThaiDonHang}
                          </strong>
                        </li>
                        <li>
                          <span>Thanh toán:</span>
                          <strong>
                            {PAYMENT_STATUS_META[detailModal.order.TrangThaiThanhToan]?.label ||
                              detailModal.order.TrangThaiThanhToan}
                          </strong>
                        </li>
                        <li>
                          <span>Phương thức:</span>
                          <span>
                            {PAYMENT_METHOD_LABEL[detailModal.order.PhuongThucThanhToan] ||
                              detailModal.order.PhuongThucThanhToan}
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

                  <div className="detail-section">
                    <h4>Danh Sách Sản Phẩm ({detailModal.order.items?.length || 0})</h4>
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
                          {detailModal.order.items?.map((item) => (
                            <tr key={item.MaChiTietDonHang}>
                              <td>
                                <div className="category-thumbnail-box">
                                  <img
                                    src={getImageUrl(item.AnhDaiDien)}
                                    alt={item.TenSanPham}
                                    className="category-thumbnail-img"
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.src = LOCAL_WINE_PLACEHOLDER;
                                    }}
                                  />
                                </div>
                              </td>
                              <td>
                                <Link
                                  to={`/products/${item.DuongDan || item.MaSanPham}`}
                                  style={{ fontWeight: 600, color: 'var(--primary-color)' }}
                                >
                                  {item.TenSanPham}
                                </Link>
                              </td>
                              <td>{Number(item.DonGia).toLocaleString('vi-VN')} đ</td>
                              <td>{item.SoLuong}</td>
                              <td>
                                <strong>{Number(item.ThanhTien).toLocaleString('vi-VN')} đ</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setDetailModal({ isOpen: false, order: null, loading: false })}
                className="btn-secondary"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận hủy đơn */}
      {cancelModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>❌ Xác Nhận Hủy Đơn Hàng</h3>
              <button
                onClick={() => setCancelModal({ isOpen: false, order: null })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p>
                Bạn có chắc chắn muốn hủy đơn hàng{' '}
                <strong>#{cancelModal.order?.MaDonHangCode}</strong> không?
              </p>
              <div className="modal-warning">
                ⚠️ Thao tác này sẽ hủy đơn hàng và không thể khôi phục lại.
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setCancelModal({ isOpen: false, order: null })}
                className="btn-secondary"
              >
                Đóng
              </button>
              <button type="button" onClick={handleConfirmCancel} className="btn-danger">
                Xác nhận hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
