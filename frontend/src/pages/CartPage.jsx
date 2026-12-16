import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartService } from '../services/cartService';
import { useToast } from '../hooks/useToast';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../utils/imageHelper';

export const CartPage = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const navigate = useNavigate();
  const toast = useToast();

  const fetchCart = async () => {
    try {
      const res = await cartService.getCart();
      if (res?.data) {
        setCart(res.data);
      }
    } catch (err) {
      console.error('Lỗi lấy giỏ hàng:', err);
      toast.error('Không thể tải giỏ hàng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleUpdateQuantity = async (itemId, newQty, itemName = '') => {
    setUpdatingId(itemId);
    try {
      await cartService.updateCartItem(itemId, newQty);
      if (newQty <= 0 && itemName) {
        toast.info(`Đã xóa "${itemName}" khỏi giỏ hàng.`);
      }
      await fetchCart();
    } catch (err) {
      toast.error(err?.message || 'Lỗi cập nhật giỏ hàng.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="section-container loading-container">
        <div className="spinner"></div>
        <p>Đang tải giỏ hàng của bạn...</p>
      </div>
    );
  }

  const items = cart?.items || [];
  const totalQuantity = items.reduce((sum, item) => sum + item.SoLuong, 0);
  const totalPrice = items.reduce((sum, item) => sum + Number(item.Gia) * item.SoLuong, 0);

  return (
    <div className="section-container cart-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <span className="breadcrumb-current">Giỏ hàng</span>
      </nav>

      <div className="checkout-header">
        <h2 className="section-title">Giỏ Hàng Của Bạn</h2>
        {items.length > 0 && (
          <span className="cart-count-pill">
            🍾 {items.length} loại ({totalQuantity} chai)
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="checkout-empty-card">
          <span className="empty-icon">🛒</span>
          <h2>Giỏ Hàng Của Bạn Đang Trống</h2>
          <p>Hãy khám phá bộ sưu tập rượu vang thượng hạng và chọn cho mình những chai ưng ý.</p>
          <Link to="/products" className="btn-primary">
            Tiếp tục mua hàng
          </Link>
        </div>
      ) : (
        <div className="cart-layout-modern">
          {/* CỘT TRÁI: Danh sách sản phẩm trong giỏ */}
          <div className="cart-items-list">
            {items.map((item) => {
              const subtotal = Number(item.Gia) * item.SoLuong;
              const isUpdating = updatingId === item.MaChiTietGioHang;
              const hasDiscount = item.GiaGoc && Number(item.GiaGoc) > Number(item.Gia);

              return (
                <div
                  key={item.MaChiTietGioHang}
                  className={`cart-item-card ${isUpdating ? 'is-updating' : ''}`}
                >
                  <Link
                    to={`/products/${item.DuongDan || item.MaSanPham}`}
                    className="cart-item-thumb"
                  >
                    <img
                      src={getImageUrl(item.AnhDaiDien)}
                      alt={item.TenSanPham}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = LOCAL_WINE_PLACEHOLDER;
                      }}
                    />
                  </Link>

                  <div className="cart-item-details">
                    <Link
                      to={`/products/${item.DuongDan || item.MaSanPham}`}
                      className="cart-item-title"
                    >
                      {item.TenSanPham}
                    </Link>

                    <div className="cart-item-price-row">
                      <span className="cart-unit-price">
                        {Number(item.Gia).toLocaleString('vi-VN')} đ
                      </span>
                      {hasDiscount && (
                        <span className="price-original-strike">
                          {Number(item.GiaGoc).toLocaleString('vi-VN')} đ
                        </span>
                      )}
                    </div>

                    <small className="cart-stock-note">
                      Kho còn: {item.SoLuongTon} chai
                    </small>
                  </div>

                  <div className="cart-item-controls">
                    <div className="quantity-control">
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() =>
                          handleUpdateQuantity(
                            item.MaChiTietGioHang,
                            item.SoLuong - 1,
                            item.TenSanPham
                          )
                        }
                        aria-label="Giảm số lượng"
                      >
                        -
                      </button>
                      <span>{item.SoLuong}</span>
                      <button
                        type="button"
                        disabled={isUpdating || item.SoLuong >= item.SoLuongTon}
                        onClick={() =>
                          handleUpdateQuantity(item.MaChiTietGioHang, item.SoLuong + 1)
                        }
                        aria-label="Tăng số lượng"
                      >
                        +
                      </button>
                    </div>

                    <div className="cart-item-subtotal">
                      <span>Thành tiền</span>
                      <strong>{subtotal.toLocaleString('vi-VN')} đ</strong>
                    </div>

                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() =>
                        handleUpdateQuantity(item.MaChiTietGioHang, 0, item.TenSanPham)
                      }
                      className="btn-cart-remove"
                      title="Xóa sản phẩm khỏi giỏ hàng"
                    >
                      🗑️ Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CỘT PHẢI: Tóm tắt đơn hàng */}
          <aside className="cart-summary-sidebar">
            <div className="checkout-card cart-summary-card">
              <h3 className="checkout-card-title">🧾 Tóm Tắt Giỏ Hàng</h3>

              <div className="cart-summary-rows">
                <div className="summary-row">
                  <span>Số lượng sản phẩm:</span>
                  <strong>{totalQuantity} chai</strong>
                </div>
                <div className="summary-row">
                  <span>Tạm tính:</span>
                  <span>{totalPrice.toLocaleString('vi-VN')} đ</span>
                </div>
                <hr />
                <div className="summary-row checkout-grand-total">
                  <strong>Tổng cộng:</strong>
                  <strong>{totalPrice.toLocaleString('vi-VN')} đ</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="btn-primary btn-block btn-checkout-submit"
              >
                Tiến hành thanh toán →
              </button>

              <Link to="/products" className="btn-back-cart">
                ← Tiếp tục mua sắm
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
