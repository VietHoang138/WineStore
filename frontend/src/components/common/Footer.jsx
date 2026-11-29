import React from 'react';

export const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-section">
          <h3>🍷 WineStore</h3>
          <p>Thế giới rượu vang nhập khẩu cao cấp chính hãng.</p>
        </div>
        <div className="footer-section">
          <h4>Quy định & Chính sách</h4>
          <p className="age-warning">
            ⚠️ <strong>Lưu ý:</strong> Sản phẩm không dành cho người dưới 18 tuổi. Hãy thưởng thức rượu có trách nhiệm.
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} WineStore. All rights reserved.</p>
      </div>
    </footer>
  );
};

