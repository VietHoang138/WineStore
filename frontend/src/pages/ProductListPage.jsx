import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { productService } from '../services/productService';

export const ProductListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});

  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const page = searchParams.get('page') || 1;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          productService.getProducts({ category, search, page, limit: 12 }),
          productService.getCategories(),
        ]);
        if (prodRes?.data) setProducts(prodRes.data);
        if (prodRes?.pagination) setPagination(prodRes.pagination);
        if (catRes?.data) setCategories(catRes.data);
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [category, search, page]);

  return (
    <div className="section-container product-list-layout">
      <aside className="filter-sidebar">
        <h3>Bộ Lọc Danh Mục</h3>
        <ul className="category-filter-list">
          <li className={!category ? 'active' : ''}>
            <button onClick={() => setSearchParams({})}>Tất cả sản phẩm</button>
          </li>
          {categories.map((c) => (
            <li key={c.MaDanhMuc} className={category === c.DuongDan ? 'active' : ''}>
              <button onClick={() => setSearchParams({ category: c.DuongDan })}>
                {c.TenDanhMuc}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <main className="product-list-content">
        <h2 className="section-title">Danh Sách Rượu Vang</h2>

        {loading ? (
          <p>Đang tải dữ liệu sản phẩm...</p>
        ) : products.length === 0 ? (
          <p>Không tìm thấy sản phẩm nào.</p>
        ) : (
          <div className="product-grid">
            {products.map((p) => (
              <div key={p.MaSanPham} className="product-card">
                <div className="product-image-container">
                  <img
                    src={p.AnhDaiDien || 'https://via.placeholder.com/300x400?text=Wine'}
                    alt={p.TenSanPham}
                    className="product-image"
                  />
                </div>
                <h3>{p.TenSanPham}</h3>
                <div className="product-meta">
                  <span>{p.XuatXu}</span>
                  {p.NongDoCon && <span>• {p.NongDoCon}%</span>}
                </div>
                <p className="product-price">{Number(p.Gia).toLocaleString('vi-VN')} đ</p>
                <Link to={`/products/${p.DuongDan || p.MaSanPham}`} className="btn-secondary">
                  Chi tiết
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

