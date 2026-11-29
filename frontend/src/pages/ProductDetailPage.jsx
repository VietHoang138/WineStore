import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productService } from '../services/productService';
import { cartService } from '../services/cartService';
import { useAuth } from '../hooks/useAuth';

export const ProductDetailPage = () => {
  const { idOrSlug } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await productService.getProductByIdOrSlug(idOrSlug);
        if (res?.data) {
          setProduct(res.data);
        }
      } catch (err) {
        console.error('Error fetching product detail:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [idOrSlug]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      await cartService.addToCart(product.MaSanPham, quantity);
      setMessage('Đã thêm sản phẩm vào giỏ hàng thành công! 🎉');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setMessage(err?.message || 'Không thể thêm vào giỏ hàng.');
    }
  };

  if (loading) return <div className="section-container">Đang tải thông tin sản phẩm...</div>;
  if (!product) return <div className="section-container">Không tìm thấy sản phẩm.</div>;

  return (
    <div className="section-container product-detail-layout">
      <div className="product-detail-image">
        <img
          src={
            product.images?.[0]?.DuongDanAnh ||
            'https://via.placeholder.com/400x550?text=Wine+Detail'
          }
          alt={product.TenSanPham}
        />
      </div>

      <div className="product-detail-info">
        <h1>{product.TenSanPham}</h1>
        <p className="product-brand">Thương hiệu: <strong>{product.ThuongHieu || 'Chưa cập nhật'}</strong></p>
        <p className="product-detail-price">{Number(product.Gia).toLocaleString('vi-VN')} đ</p>

        {message && <div className="alert-success">{message}</div>}

        <div className="product-specs">
          <h3>Thông tin sản phẩm:</h3>
          <ul>
            <li><strong>Xuất xứ:</strong> {product.XuatXu || 'Đang cập nhật'}</li>
            <li><strong>Giống nho:</strong> {product.GiongNho || 'Đang cập nhật'}</li>
            <li><strong>Nồng độ cồn:</strong> {product.NongDoCon ? `${product.NongDoCon}%` : 'Đang cập nhật'}</li>
            <li><strong>Dung tích:</strong> {product.DungTich || '750ml'}</li>
            <li><strong>Năm sản xuất:</strong> {product.NamSanXuat || 'Đang cập nhật'}</li>
            <li><strong>Tình trạng:</strong> {product.SoLuongTon > 0 ? `Còn hàng (${product.SoLuongTon})` : 'Hết hàng'}</li>
          </ul>
        </div>

        <div className="product-detail-description">
          <h3>Mô tả:</h3>
          <p>{product.MoTa || 'Hương vị tuyệt hảo, được ủ từ những trái nho chọn lọc kỹ càng.'}</p>
        </div>

        <div className="product-actions">
          <div className="quantity-control">
            <button onClick={() => setQuantity((q) => Math.max(1, q - 1))}>-</button>
            <span>{quantity}</span>
            <button onClick={() => setQuantity((q) => q + 1)}>+</button>
          </div>

          <button onClick={handleAddToCart} className="btn-primary" disabled={product.SoLuongTon <= 0}>
            {product.SoLuongTon > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
          </button>
        </div>
      </div>
    </div>
  );
};

