import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage = () => {
  return (
    <div className="section-container not-found">
      <h1>404</h1>
      <h2>Trang không tồn tại</h2>
      <p>Xin lỗi, trang bạn tìm kiếm không có hoặc đã bị di chuyển.</p>
      <Link to="/" className="btn-primary">
        Quay về trang chủ
      </Link>
    </div>
  );
};

