import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { cartService } from '../services/cartService';
import { orderService } from '../services/orderService';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../utils/imageHelper';

const PAYMENT_OPTIONS = [
  {
    value: 'COD',
    icon: '💵',
    title: 'Thanh toán khi nhận hàng (COD)',
    desc: 'Kiểm tra hàng trước khi thanh toán trực tiếp cho nhân viên giao hàng.',
  },
  {
    value: 'BANK_TRANSFER',
    icon: '🏦',
    title: 'Chuyển khoản ngân hàng',
    desc: 'Chuyển khoản qua QR / Internet Banking. Đơn hàng được xử lý ngay sau khi xác nhận.',
  },
  {
    value: 'VNPAY',
    icon: '📱',
    title: 'Ví điện tử / Cổng VNPAY',
    desc: 'Thanh toán nhanh chóng, bảo mật qua ứng dụng ngân hàng hoặc ví VNPAY.',
  },
];

export const CheckoutPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [cartItems, setCartItems] = useState([]);
  const [loadingCart, setLoadingCart] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    tenNguoiNhan: user?.fullName || '',
    soDienThoaiNhan: user?.phone || '',
    diaChiGiaoHang: '',
    ghiChu: '',
    phuongThucThanhToan: 'COD',
  });

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        tenNguoiNhan: prev.tenNguoiNhan || user.fullName || '',
        soDienThoaiNhan: prev.soDienThoaiNhan || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    const fetchCart = async () => {
      setLoadingCart(true);
      try {
        const res = await cartService.getCart();
        if (res?.data?.items) {
          setCartItems(res.data.items);
        }
      } catch (err) {
        toast.error('Không thể tải thông tin giỏ hàng.');
      } finally {
        setLoadingCart(false);
      }
    };
    fetchCart();
  }, []);

  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.Gia) * item.SoLuong, 0);

  const validate = () => {
    const errs = {};
    const phoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;

    if (!formData.tenNguoiNhan.trim()) {
      errs.tenNguoiNhan = 'Vui lòng nhập họ tên người nhận.';
    }
    if (!formData.soDienThoaiNhan.trim()) {
      errs.soDienThoaiNhan = 'Vui lòng nhập số điện thoại liên hệ.';
    } else if (!phoneRegex.test(formData.soDienThoaiNhan.trim())) {
      errs.soDienThoaiNhan = 'Số điện thoại không hợp lệ (cần đúng 10 số).';
    }
    if (!formData.diaChiGiaoHang.trim()) {
      errs.diaChiGiaoHang = 'Vui lòng nhập địa chỉ giao hàng chi tiết.';
    } else if (formData.diaChiGiaoHang.trim().length < 10) {
      errs.diaChiGiaoHang = 'Địa chỉ giao hàng cần chi tiết hơn (tối thiểu 10 ký tự).';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await orderService.createOrder({
        tenNguoiNhan: formData.tenNguoiNhan.trim(),
        soDienThoaiNhan: formData.soDienThoaiNhan.trim(),
        diaChiGiaoHang: formData.diaChiGiaoHang.trim(),
        phuongThucThanhToan: formData.phuongThucThanhToan,
        ghiChu: formData.ghiChu.trim(),
      });

      if (res?.success) {
        setCreatedOrder(res.data);
        toast.success('Đặt hàng thành công! Cảm ơn bạn đã mua sắm tại WineStore.');
      }
    } catch (err) {
      toast.error(err?.message || 'Đặt hàng không thành công. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingCart) {
    return (
      <div className="section-container loading-container">
        <div className="spinner"></div>
        <p>Đang tải thông tin thanh toán...</p>
      </div>
    );
  }

  // Màn hình hoàn tất đặt hàng
  if (createdOrder) {
    return (
      <div className="section-container">
        <div className="checkout-success-card">
          <div className="success-badge-icon">🎉</div>
          <h2>Đặt Hàng Thành Công!</h2>
          <p className="success-subtitle">
            Cảm ơn <strong>{createdOrder.TenNguoiNhan}</strong> đã tin tưởng WineStore. Đơn hàng của
            bạn đang được tiếp nhận và xử lý.
          </p>

          <div className="order-receipt-box">
            <div className="receipt-row">
              <span>Mã đơn hàng:</span>
              <strong className="order-code-tag">{createdOrder.MaDonHangCode}</strong>
            </div>
            <div className="receipt-row">
              <span>Người nhận:</span>
              <strong>
                {createdOrder.TenNguoiNhan} ({createdOrder.SoDienThoaiNhan})
              </strong>
            </div>
            <div className="receipt-row">
              <span>Địa chỉ giao hàng:</span>
              <span>{createdOrder.DiaChiGiaoHang}</span>
            </div>
            <div className="receipt-row">
              <span>Phương thức thanh toán:</span>
              <strong>{createdOrder.PhuongThucThanhToan}</strong>
            </div>
            <div className="receipt-row receipt-total">
              <span>Tổng thanh toán:</span>
              <strong>{Number(createdOrder.TongThanhToan).toLocaleString('vi-VN')} đ</strong>
            </div>
          </div>

          <div className="success-actions">
            <Link to="/orders" className="btn-primary">
              Theo dõi đơn hàng
            </Link>
            <Link to="/products" className="btn-secondary">
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Trường hợp giỏ hàng trống
  if (cartItems.length === 0) {
    return (
      <div className="section-container">
        <div className="checkout-empty-card">
          <span className="empty-icon">🛒</span>
          <h2>Giỏ Hàng Của Bạn Đang Trống</h2>
          <p>Hãy chọn những chai rượu vang yêu thích trước khi tiến hành thanh toán.</p>
          <Link to="/products" className="btn-primary">
            Khám phá sản phẩm ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section-container checkout-page">
      {/* Breadcrumb & Progress Steps */}
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <Link to="/cart">Giỏ hàng</Link>
        <span>/</span>
        <span className="breadcrumb-current">Thanh toán</span>
      </nav>

      <div className="checkout-header">
        <h2 className="section-title">Thanh Toán Đơn Hàng</h2>
        <div className="checkout-steps">
          <span className="step done">1. Giỏ hàng</span>
          <span className="step-arrow">→</span>
          <span className="step active">2. Thông tin & Thanh toán</span>
          <span className="step-arrow">→</span>
          <span className="step">3. Hoàn tất</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="checkout-layout" noValidate>
        {/* CỘT TRÁI: Thông tin giao hàng & Phương thức thanh toán */}
        <div className="checkout-main">
          <div className="checkout-card">
            <h3 className="checkout-card-title">📍 Thông Tin Giao Hàng</h3>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="chk-name">
                  Họ và tên người nhận <span className="required">*</span>
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={formData.tenNguoiNhan}
                  onChange={(e) => {
                    setFormData({ ...formData, tenNguoiNhan: e.target.value });
                    if (errors.tenNguoiNhan) setErrors({ ...errors, tenNguoiNhan: '' });
                  }}
                  placeholder="Nguyễn Văn A"
                  className={errors.tenNguoiNhan ? 'input-error' : ''}
                />
                {errors.tenNguoiNhan && <span className="error-text">{errors.tenNguoiNhan}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="chk-phone">
                  Số điện thoại <span className="required">*</span>
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={formData.soDienThoaiNhan}
                  onChange={(e) => {
                    setFormData({ ...formData, soDienThoaiNhan: e.target.value });
                    if (errors.soDienThoaiNhan) setErrors({ ...errors, soDienThoaiNhan: '' });
                  }}
                  placeholder="0912345678"
                  className={errors.soDienThoaiNhan ? 'input-error' : ''}
                />
                {errors.soDienThoaiNhan && (
                  <span className="error-text">{errors.soDienThoaiNhan}</span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="chk-address">
                Địa chỉ nhận hàng chi tiết <span className="required">*</span>
              </label>
              <textarea
                id="chk-address"
                rows="3"
                value={formData.diaChiGiaoHang}
                onChange={(e) => {
                  setFormData({ ...formData, diaChiGiaoHang: e.target.value });
                  if (errors.diaChiGiaoHang) setErrors({ ...errors, diaChiGiaoHang: '' });
                }}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                className={errors.diaChiGiaoHang ? 'input-error' : ''}
              />
              {errors.diaChiGiaoHang && <span className="error-text">{errors.diaChiGiaoHang}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="chk-note">Ghi chú đơn hàng (tùy chọn)</label>
              <input
                id="chk-note"
                type="text"
                value={formData.ghiChu}
                onChange={(e) => setFormData({ ...formData, ghiChu: e.target.value })}
                placeholder="Ví dụ: Giao giờ hành chính, gói quà tặng..."
              />
            </div>
          </div>

          <div className="checkout-card">
            <h3 className="checkout-card-title">💳 Phương Thức Thanh Toán</h3>
            <div className="payment-methods-list">
              {PAYMENT_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`payment-option-card ${
                    formData.phuongThucThanhToan === opt.value ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="phuongThucThanhToan"
                    value={opt.value}
                    checked={formData.phuongThucThanhToan === opt.value}
                    onChange={(e) =>
                      setFormData({ ...formData, phuongThucThanhToan: e.target.value })
                    }
                  />
                  <span className="payment-icon">{opt.icon}</span>
                  <div className="payment-info">
                    <strong>{opt.title}</strong>
                    <p>{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: Tóm tắt đơn hàng */}
        <aside className="checkout-summary-sidebar">
          <div className="checkout-card checkout-summary-card">
            <h3 className="checkout-card-title">
              🧾 Tóm Tắt Đơn Hàng ({cartItems.length} sản phẩm)
            </h3>

            <div className="checkout-items-list">
              {cartItems.map((item) => (
                <div key={item.MaChiTietGioHang} className="checkout-item-row">
                  <div className="checkout-item-thumb">
                    <img
                      src={getImageUrl(item.AnhDaiDien)}
                      alt={item.TenSanPham}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = LOCAL_WINE_PLACEHOLDER;
                      }}
                    />
                    <span className="checkout-item-qty">{item.SoLuong}</span>
                  </div>
                  <div className="checkout-item-meta">
                    <p className="checkout-item-name">{item.TenSanPham}</p>
                    <small>{Number(item.Gia).toLocaleString('vi-VN')} đ / chai</small>
                  </div>
                  <strong className="checkout-item-subtotal">
                    {(Number(item.Gia) * item.SoLuong).toLocaleString('vi-VN')} đ
                  </strong>
                </div>
              ))}
            </div>

            <div className="checkout-totals">
              <div className="summary-row">
                <span>Tạm tính:</span>
                <span>{subtotal.toLocaleString('vi-VN')} đ</span>
              </div>
              <hr />
              <div className="summary-row checkout-grand-total">
                <strong>Tổng thanh toán:</strong>
                <strong>{subtotal.toLocaleString('vi-VN')} đ</strong>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary btn-block btn-checkout-submit"
              disabled={submitting}
            >
              {submitting ? 'Đang xử lý đơn hàng...' : 'Xác Nhận Đặt Hàng'}
            </button>

            <Link to="/cart" className="btn-back-cart">
              ← Quay lại giỏ hàng
            </Link>
          </div>
        </aside>
      </form>
    </div>
  );
};
