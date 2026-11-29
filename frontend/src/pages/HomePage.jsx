import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../services/productService';

export const HomePage = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          productService.getProducts({ limit: 4 }),
          productService.getCategories(),
        ]);
        if (prodRes?.data) setFeaturedProducts(prodRes.data);
        if (catRes?.data) setCategories(catRes.data);
      } catch (err) {
        console.error('Error fetching home data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="home-page">
      <section className="hero-banner">
        <div className="hero-content">
          <h1>Tinh Hoa Rượu Vang Thượng Hạng</h1>
          <p>Khám phá bộ sưu tập rượu vang thượng hạng từ các vùng trồng nho trứ danh thế giới.</p>
          <Link to="/products" className="btn-primary">
            Khám phá ngay
          </Link>
        </div>
      </section>

      <section className="section-container">
        <h2 className="section-title">Danh Mục Sản Phẩm</h2>
        <div className="category-grid">
          {categories.map((cat) => (
            <Link to={`/products?category=${cat.DuongDan}`} key={cat.MaDanhMuc} className="category-card">
              <h3>{cat.TenDanhMuc}</h3>
              <p>{cat.MoTa || 'Xem các dòng sản phẩm'}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-container">
        <h2 className="section-title">Sản Phẩm Nổi Bật</h2>
        {loading ? (
          <p>Đang tải danh sách sản phẩm...</p>
        ) : (
          <div className="product-grid">
            {featuredProducts.map((p) => (
              <div key={p.MaSanPham} className="product-card">
                <div className="product-image-container">
                  <img
                    src={p.AnhDaiDien || 'https://via.placeholder.com/300x400?text=Wine'}
                    alt={p.TenSanPham}
                    className="product-image"
                  />
                </div>
                <h3>{p.TenSanPham}</h3>
                <p className="product-price">{Number(p.Gia).toLocaleString('vi-VN')} đ</p>
                <Link to={`/products/${p.DuongDan || p.MaSanPham}`} className="btn-secondary">
                  Chi tiết
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

