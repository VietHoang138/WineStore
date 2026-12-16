import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productService } from '../services/productService';
import { useToast } from '../hooks/useToast';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../utils/imageHelper';

export const HomePage = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroSearch, setHeroSearch] = useState('');
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          productService.getProducts({ limit: 8 }),
          productService.getCategories(),
        ]);
        if (prodRes?.data) setFeaturedProducts(prodRes.data);
        if (catRes?.data) setCategories(catRes.data);
      } catch (err) {
        console.error('Error fetching home data:', err);
        toast.error('Không thể tải dữ liệu trang chủ. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    if (q) {
      navigate(`/products?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <div className="home-page">
      {/* Hero Banner kèm thanh tìm kiếm nhanh */}
      <section className="hero-banner">
        <div className="hero-content">
          <span className="hero-eyebrow">WineStore • Tuyển Chọn Thượng Hạng</span>
          <h1>Tinh Hoa Rượu Vang Thượng Hạng</h1>
          <p>
            Khám phá bộ sưu tập rượu vang nhập khẩu chính hãng từ các vùng trồng nho trứ danh tại
            Pháp, Ý, Chile và Tây Ban Nha.
          </p>

          <form onSubmit={handleHeroSearch} className="hero-search-form">
            <input
              type="text"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Tìm tên rượu vang, giống nho, thương hiệu..."
              aria-label="Tìm kiếm rượu vang"
            />
            <button type="submit" className="btn-primary">
              🔍 Tìm kiếm
            </button>
          </form>

          <div className="hero-cta-row">
            <Link to="/products" className="btn-hero-outline">
              Xem toàn bộ bộ sưu tập →
            </Link>
          </div>
        </div>
      </section>

      {/* Điểm nổi bật dịch vụ */}
      <section className="highlights-strip">
        <div className="highlights-container">
          <div className="highlight-item">
            <span className="highlight-icon">🏅</span>
            <div>
              <h4>Chính Hãng 100%</h4>
              <p>Đầy đủ chứng từ nhập khẩu</p>
            </div>
          </div>
          <div className="highlight-item">
            <span className="highlight-icon">❄️</span>
            <div>
              <h4>Bảo Quản Chuẩn 14°C</h4>
              <p>Hầm rượu đạt chuẩn quốc tế</p>
            </div>
          </div>
          <div className="highlight-item">
            <span className="highlight-icon">🚚</span>
            <div>
              <h4>Giao Hàng Nhanh 2H</h4>
              <p>Đóng gói chống sốc an toàn</p>
            </div>
          </div>
          <div className="highlight-item">
            <span className="highlight-icon">🥂</span>
            <div>
              <h4>Tư Vấn Chuyên Sâu</h4>
              <p>Gợi ý kết hợp món ăn</p>
            </div>
          </div>
        </div>
      </section>

      {/* Danh mục sản phẩm */}
      <section className="section-container">
        <div className="section-header-row">
          <h2 className="section-title">Danh Mục Sản Phẩm</h2>
          <Link to="/products" className="section-view-all">
            Xem tất cả →
          </Link>
        </div>

        <div className="category-grid">
          {categories.map((cat) => (
            <Link
              to={`/products?category=${cat.DuongDan}`}
              key={cat.MaDanhMuc}
              className="category-card"
            >
              <div className="category-card-top">
                {cat.HinhAnh ? (
                  <img
                    src={getImageUrl(cat.HinhAnh)}
                    alt={cat.TenDanhMuc}
                    className="category-card-thumb"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = LOCAL_WINE_PLACEHOLDER;
                    }}
                  />
                ) : (
                  <span className="category-card-icon">🍷</span>
                )}
                {cat.SoLuongSanPham != null && (
                  <span className="category-card-count">{cat.SoLuongSanPham} SP</span>
                )}
              </div>
              <h3>{cat.TenDanhMuc}</h3>
              <p>{cat.MoTa || 'Khám phá các dòng sản phẩm tuyển chọn'}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Sản phẩm nổi bật */}
      <section className="section-container">
        <div className="section-header-row">
          <h2 className="section-title">Sản Phẩm Nổi Bật</h2>
          <Link to="/products" className="section-view-all">
            Xem tất cả →
          </Link>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Đang tải danh sách sản phẩm...</p>
          </div>
        ) : featuredProducts.length === 0 ? (
          <p>Chưa có sản phẩm nổi bật nào.</p>
        ) : (
          <div className="product-grid">
            {featuredProducts.map((p) => (
              <div key={p.MaSanPham} className="product-card">
                <div className="product-image-container">
                  <img
                    src={getImageUrl(p.AnhDaiDien)}
                    alt={p.TenSanPham}
                    className="product-image"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = LOCAL_WINE_PLACEHOLDER;
                    }}
                  />
                </div>
                {p.TenDanhMuc && <span className="product-cat-badge">{p.TenDanhMuc}</span>}
                <h3>{p.TenSanPham}</h3>
                <div className="product-meta">
                  <span>{p.XuatXu || 'Nhập khẩu'}</span>
                  {p.NongDoCon != null && <span>• {p.NongDoCon}%</span>}
                  {p.DungTich && <span>• {p.DungTich}</span>}
                </div>
                <div className="product-price-row">
                  <p className="product-price">{Number(p.Gia).toLocaleString('vi-VN')} đ</p>
                  {p.GiaGoc && Number(p.GiaGoc) > Number(p.Gia) && (
                    <span className="price-original-strike">
                      {Number(p.GiaGoc).toLocaleString('vi-VN')} đ
                    </span>
                  )}
                </div>
                <Link to={`/products/${p.DuongDan || p.MaSanPham}`} className="btn-secondary">
                  Xem chi tiết
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
