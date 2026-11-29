import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';

export const CheckoutPage = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    hoTen: user?.fullName || '',
    soDienThoai: '',
    diaChi: '',
    ghiChu: '',
    phuongThuc: 'COD',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="section-container checkout-success">
        <h2>Đặt hàng thành công! 🎉</h2>
        <p>Cảm ơn bạn đã mua sắm tại WineStore. Nhân viên của chúng tôi sẽ liên hệ xác nhận đơn hàng sớm nhất.</p>
      </div>
    );
  }

  return (
    <div className="section-container checkout-page">
      <h2>Thông Tin Thanh Toán</h2>
      <form onSubmit={handleSubmit} className="checkout-form">
        <div className="form-group">
          <label>Họ và tên người nhận:</label>
          <input
            type="text"
            value={formData.hoTen}
            onChange={(e) => setFormData({ ...formData, hoTen: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Số điện thoại liên hệ:</label>
          <input
            type="tel"
            value={formData.soDienThoai}
            onChange={(e) => setFormData({ ...formData, soDienThoai: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Địa chỉ giao hàng:</label>
          <textarea
            value={formData.diaChi}
            onChange={(e) => setFormData({ ...formData, diaChi: e.target.value })}
            rows="3"
            placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
            required
          />
        </div>

        <div className="form-group">
          <label>Phương thức thanh toán:</label>
          <select
            value={formData.phuongThuc}
            onChange={(e) => setFormData({ ...formData, phuongThuc: e.target.value })}
          >
            <option value="COD">Thanh toán khi nhận hàng (COD)</option>
            <option value="BANKING">Chuyển khoản ngân hàng</option>
            <option value="VNPAY">Ví điện tử VNPAY</option>
          </select>
        </div>

        <button type="submit" className="btn-primary btn-block">
          Xác nhận đặt hàng
        </button>
      </form>
    </div>
  );
};

