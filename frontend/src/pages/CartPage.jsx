import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cartService } from '../services/cartService';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../utils/imageHelper';

export const CartPage = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchCart = async () => {
    try {
      const res = await cartService.getCart();
      if (res?.data) {
        setCart(res.data);
      }
    } catch (err) {
      console.error('Lỗi lấy giỏ hàng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleUpdateQuantity = async (itemId, newQty) => {
    try {
      await cartService.updateCartItem(itemId, newQty);
      fetchCart();
    } catch (err) {
      console.error('Lỗi cập nhật giỏ hàng:', err);
    }
  };

  if (loading) return <div className="section-container">Đang tải giỏ hàng...</div>;

  const items = cart?.items || [];
  const totalPrice = items.reduce((sum, item) => sum + item.Gia * item.SoLuong, 0);

  return (
    <div className="section-container cart-page">
      <h2>Giỏ Hàng Của Bạn</h2>

      {items.length === 0 ? (
        <div className="empty-cart">
          <p>Giỏ hàng của bạn đang trống.</p>
          <Link to="/products" className="btn-primary">
            Tiếp tục mua hàng
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map((item) => (
              <div key={item.MaChiTietGioHang} className="cart-item">
                <img
                  src={getImageUrl(item.AnhDaiDien)}
                  alt={item.TenSanPham}
                  className="cart-item-image"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = LOCAL_WINE_PLACEHOLDER;
                  }}
                />
                <div className="cart-item-info">
                  <h4>{item.TenSanPham}</h4>
                  <p className="item-price">{Number(item.Gia).toLocaleString('vi-VN')} đ</p>
                </div>

                <div className="cart-item-actions">
                  <div className="quantity-control">
                    <button onClick={() => handleUpdateQuantity(item.MaChiTietGioHang, item.SoLuong - 1)}>
                      -
                    </button>
                    <span>{item.SoLuong}</span>
                    <button onClick={() => handleUpdateQuantity(item.MaChiTietGioHang, item.SoLuong + 1)}>
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => handleUpdateQuantity(item.MaChiTietGioHang, 0)}
                    className="btn-remove"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h3>Tổng Đơn Hàng</h3>
            <div className="summary-row">
              <span>Tạm tính:</span>
              <span>{totalPrice.toLocaleString('vi-VN')} đ</span>
            </div>
            <div className="summary-row">
              <span>Phí giao hàng:</span>
              <span>Miễn phí</span>
            </div>
            <hr />
            <div className="summary-row total">
              <strong>Tổng thanh toán:</strong>
              <strong>{totalPrice.toLocaleString('vi-VN')} đ</strong>
            </div>

            <button onClick={() => navigate('/checkout')} className="btn-primary btn-block">
              Tiến hành thanh toán
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

