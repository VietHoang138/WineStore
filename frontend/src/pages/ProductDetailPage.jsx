import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productService } from '../services/productService';
import { cartService } from '../services/cartService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../utils/imageHelper';

export const ProductDetailPage = () => {
  const { idOrSlug } = useParams();
  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await productService.getProductByIdOrSlug(idOrSlug);
        if (res?.data) {
          setProduct(res.data);
          setActiveImage(getImageUrl(res.data.images?.[0]?.DuongDanAnh));
        }
      } catch (err) {
        console.error('Error fetching product detail:', err);
        toast.error('Không thể tải thông tin chi tiết sản phẩm.');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [idOrSlug]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast.warning('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.');
      navigate('/login');
      return;
    }

    setAdding(true);
    try {
      await cartService.addToCart(product.MaSanPham, quantity);
      toast.success(`Đã thêm ${quantity} "${product.TenSanPham}" vào giỏ hàng!`);
    } catch (err) {
      toast.error(err?.message || 'Không thể thêm vào giỏ hàng.');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="section-container loading-container">
        <div className="spinner"></div>
        <p>Đang tải thông tin sản phẩm...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="section-container not-found">
        <h2>Không tìm thấy sản phẩm</h2>
        <p>Sản phẩm này có thể đã bị xóa hoặc không tồn tại.</p>
        <Link to="/products" className="btn-primary" style={{ marginTop: '1rem' }}>
          Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  const hasDiscount = product.GiaGoc && Number(product.GiaGoc) > Number(product.Gia);
  const discountPercent = hasDiscount
    ? Math.round(((Number(product.GiaGoc) - Number(product.Gia)) / Number(product.GiaGoc)) * 100)
    : 0;

  return (
    <div className="section-container">
      {/* Breadcrumb điều hướng */}
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <Link to="/products">Sản phẩm</Link>
        {product.TenDanhMuc && (
          <>
            <span>/</span>
            <Link to={`/products?category=${product.DuongDanDanhMuc || product.MaDanhMuc}`}>
              {product.TenDanhMuc}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="breadcrumb-current">{product.TenSanPham}</span>
      </nav>

      <div className="product-detail-layout">
        <div className="product-detail-gallery">
          <div className="product-detail-image">
            <img
              src={activeImage || LOCAL_WINE_PLACEHOLDER}
              alt={product.TenSanPham}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = LOCAL_WINE_PLACEHOLDER;
              }}
            />
          </div>

          {product.images && product.images.length > 1 && (
            <div className="product-thumbnails">
              {product.images.map((img) => {
                const imgUrl = getImageUrl(img.DuongDanAnh);
                return (
                  <button
                    type="button"
                    key={img.MaHinhAnh}
                    className={`thumb-btn ${activeImage === imgUrl ? 'active' : ''}`}
                    onClick={() => setActiveImage(imgUrl)}
                  >
                    <img
                      src={imgUrl}
                      alt={product.TenSanPham}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = LOCAL_WINE_PLACEHOLDER;
                      }}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="product-detail-info">
          {product.TenDanhMuc && (
            <span className="product-cat-badge">{product.TenDanhMuc}</span>
          )}
          <h1>{product.TenSanPham}</h1>
          <p className="product-brand">
            Thương hiệu: <strong>{product.ThuongHieu || 'Chưa cập nhật'}</strong> • Mã SKU:{' '}
            <code>{product.MaSKU}</code>
          </p>

          <div className="product-detail-price-box">
            <p className="product-detail-price">{Number(product.Gia).toLocaleString('vi-VN')} đ</p>
            {hasDiscount && (
              <div className="discount-meta">
                <span className="price-original-strike">
                  {Number(product.GiaGoc).toLocaleString('vi-VN')} đ
                </span>
                <span className="discount-badge">-{discountPercent}%</span>
              </div>
            )}
          </div>

          <div className="product-specs">
            <h3>Thông tin chi tiết:</h3>
            <ul>
              <li>
                <strong>Xuất xứ:</strong> {product.XuatXu || 'Đang cập nhật'}
              </li>
              <li>
                <strong>Giống nho:</strong> {product.GiongNho || 'Đang cập nhật'}
              </li>
              <li>
                <strong>Nồng độ cồn:</strong>{' '}
                {product.NongDoCon != null ? `${product.NongDoCon}%` : 'Đang cập nhật'}
              </li>
              <li>
                <strong>Dung tích:</strong> {product.DungTich || '750ml'}
              </li>
              <li>
                <strong>Năm sản xuất:</strong> {product.NamSanXuat || 'Đang cập nhật'}
              </li>
              <li>
                <strong>Tình trạng:</strong>{' '}
                <span className={product.SoLuongTon > 0 ? 'status-active' : 'error-text'}>
                  {product.SoLuongTon > 0
                    ? `Còn hàng (${product.SoLuongTon} chai)`
                    : 'Hết hàng'}
                </span>
              </li>
            </ul>
          </div>

          <div className="product-detail-description">
            <h3>Mô tả sản phẩm:</h3>
            <p>
              {product.MoTa ||
                'Hương vị tuyệt hảo, được ủ từ những trái nho chọn lọc kỹ càng.'}
            </p>
          </div>

          <div className="product-actions">
            <div className="quantity-control">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Giảm số lượng"
              >
                -
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    product.SoLuongTon > 0 ? Math.min(product.SoLuongTon, q + 1) : q + 1
                  )
                }
                aria-label="Tăng số lượng"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="btn-primary"
              disabled={product.SoLuongTon <= 0 || adding}
            >
              {adding
                ? 'Đang thêm...'
                : product.SoLuongTon > 0
                ? '🛒 Thêm vào giỏ hàng'
                : 'Hết hàng'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
