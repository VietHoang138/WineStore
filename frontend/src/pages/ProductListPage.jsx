import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { productService } from '../services/productService';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../utils/imageHelper';

export const ProductListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const page = parseInt(searchParams.get('page'), 10) || 1;

  // Local input states for smooth typing before submitting
  const [searchInput, setSearchInput] = useState(search);
  const [minPriceInput, setMinPriceInput] = useState(minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice);

  useEffect(() => {
    setSearchInput(search);
    setMinPriceInput(minPrice);
    setMaxPriceInput(maxPrice);
  }, [search, minPrice, maxPrice]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          productService.getProducts({
            category: category || undefined,
            search: search || undefined,
            minPrice: minPrice || undefined,
            maxPrice: maxPrice || undefined,
            page,
            limit: 12,
          }),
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
  }, [category, search, minPrice, maxPrice, page]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (val === '' || val === null || val === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    setSearchParams(next);
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    updateParams({
      search: searchInput.trim(),
      minPrice: minPriceInput,
      maxPrice: maxPriceInput,
      page: 1,
    });
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
  };

  return (
    <div className="section-container product-list-layout">
      <aside className="filter-sidebar">
        <h3>Bộ Lọc Danh Mục</h3>
        <ul className="category-filter-list">
          <li className={!category ? 'active' : ''}>
            <button onClick={() => updateParams({ category: '', page: 1 })}>
              Tất cả sản phẩm
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.MaDanhMuc} className={category === c.DuongDan ? 'active' : ''}>
              <button onClick={() => updateParams({ category: c.DuongDan, page: 1 })}>
                {c.TenDanhMuc}
              </button>
            </li>
          ))}
        </ul>

        <h3 style={{ marginTop: '1.5rem' }}>Khoảng Giá (VNĐ)</h3>
        <form onSubmit={handleFilterSubmit} className="sidebar-price-form">
          <input
            type="number"
            min="0"
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            placeholder="Giá tối thiểu"
          />
          <input
            type="number"
            min="0"
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            placeholder="Giá tối đa"
          />
          <button type="submit" className="btn-primary btn-block">
            Áp dụng lọc giá
          </button>
          {(category || search || minPrice || maxPrice) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-secondary btn-block"
              style={{ marginTop: '0.5rem' }}
            >
              Xóa bộ lọc
            </button>
          )}
        </form>
      </aside>

      <main className="product-list-content">
        <div className="product-list-header">
          <h2 className="section-title">Danh Sách Rượu Vang</h2>
          <form onSubmit={handleFilterSubmit} className="public-search-form">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm tên rượu vang, thương hiệu..."
            />
            <button type="submit" className="btn-primary">
              Tìm kiếm
            </button>
          </form>
        </div>

        {loading ? (
          <p>Đang tải dữ liệu sản phẩm...</p>
        ) : products.length === 0 ? (
          <p>Không tìm thấy sản phẩm nào phù hợp.</p>
        ) : (
          <>
            <div className="product-grid">
              {products.map((p) => (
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
                  <h3>{p.TenSanPham}</h3>
                  <div className="product-meta">
                    <span>{p.XuatXu}</span>
                    {p.NongDoCon != null && <span>• {p.NongDoCon}%</span>}
                  </div>
                  <p className="product-price">{Number(p.Gia).toLocaleString('vi-VN')} đ</p>
                  <Link to={`/products/${p.DuongDan || p.MaSanPham}`} className="btn-secondary">
                    Chi tiết
                  </Link>
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="table-pagination" style={{ marginTop: '2rem', borderRadius: '8px' }}>
                <span className="pagination-info">
                  Trang <strong>{pagination.page}</strong> / <strong>{pagination.totalPages}</strong> (Tổng {pagination.total} sản phẩm)
                </span>
                <div className="pagination-buttons">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => updateParams({ page: pagination.page - 1 })}
                    className="btn-page"
                  >
                    &laquo; Trước
                  </button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      className={`btn-page ${p === pagination.page ? 'active' : ''}`}
                      onClick={() => updateParams({ page: p })}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateParams({ page: pagination.page + 1 })}
                    className="btn-page"
                  >
                    Sau &raquo;
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
