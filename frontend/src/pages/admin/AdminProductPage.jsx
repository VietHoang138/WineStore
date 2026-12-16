import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { imageService } from '../../services/imageService';
import { getImageUrl, LOCAL_WINE_PLACEHOLDER } from '../../utils/imageHelper';

const slugify = (text) => {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

const EMPTY_FORM = {
  maDanhMuc: '',
  tenSanPham: '',
  duongDan: '',
  maSKU: '',
  gia: '',
  giaGoc: '',
  soLuongTon: '0',
  dungTich: '750ml',
  nongDoCon: '',
  xuatXu: '',
  giongNho: '',
  namSanXuat: '',
  thuongHieu: '',
  trangThai: 'ACTIVE',
  anhDaiDien: '',
  moTa: '',
};

export const AdminProductPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [availableImages, setAvailableImages] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Modal Xem chi tiết
  const [detailModal, setDetailModal] = useState({ isOpen: false, product: null, loading: false });

  // Modal Thêm / Sửa
  const [formModal, setFormModal] = useState({
    isOpen: false,
    isEdit: false,
    productId: null,
    formData: { ...EMPTY_FORM },
    isSlugTouched: false,
    errors: {},
  });

  // Modal Xóa
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, product: null });

  const fetchCategories = async () => {
    try {
      const res = await categoryService.getCategories({ all: true });
      if (res?.success) {
        setCategories(res.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh mục:', err);
    }
  };

  const fetchProducts = async (page = 1, overrideFilters = null) => {
    setLoading(true);
    const f = overrideFilters || { search, categoryFilter, statusFilter, minPrice, maxPrice };
    try {
      const res = await productService.getProducts({
        all: 'true',
        page,
        limit: 10,
        search: f.search.trim() || undefined,
        category: f.categoryFilter || undefined,
        status: f.statusFilter || undefined,
        minPrice: f.minPrice !== '' ? f.minPrice : undefined,
        maxPrice: f.maxPrice !== '' ? f.maxPrice : undefined,
      });

      if (res?.success) {
        setProducts(res.data);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Lỗi khi tải danh sách sản phẩm.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    imageService
      .getImages('products')
      .then((res) => {
        if (res?.success) setAvailableImages(res.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchProducts(1);
  }, [categoryFilter, statusFilter]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchProducts(1);
  };

  const handleResetFilters = () => {
    const empty = { search: '', categoryFilter: '', statusFilter: '', minPrice: '', maxPrice: '' };
    setSearch('');
    setCategoryFilter('');
    setStatusFilter('');
    setMinPrice('');
    setMaxPrice('');
    fetchProducts(1, empty);
  };

  // Xem chi tiết
  const handleOpenDetail = async (productId) => {
    setDetailModal({ isOpen: true, product: null, loading: true });
    try {
      const res = await productService.getProductByIdOrSlug(productId);
      if (res?.success) {
        setDetailModal({ isOpen: true, product: res.data, loading: false });
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Không thể tải chi tiết sản phẩm.' });
      setDetailModal({ isOpen: false, product: null, loading: false });
    }
  };

  // Mở Modal Thêm mới
  const handleOpenCreate = () => {
    setFormModal({
      isOpen: true,
      isEdit: false,
      productId: null,
      formData: {
        ...EMPTY_FORM,
        maDanhMuc: categories[0]?.MaDanhMuc ? String(categories[0].MaDanhMuc) : '',
      },
      isSlugTouched: false,
      errors: {},
    });
  };

  // Mở Modal Chỉnh sửa
  const handleOpenEdit = (item) => {
    setFormModal({
      isOpen: true,
      isEdit: true,
      productId: item.MaSanPham,
      formData: {
        maDanhMuc: item.MaDanhMuc ? String(item.MaDanhMuc) : '',
        tenSanPham: item.TenSanPham || '',
        duongDan: item.DuongDan || '',
        maSKU: item.MaSKU || '',
        gia: item.Gia != null ? String(item.Gia) : '',
        giaGoc: item.GiaGoc != null ? String(item.GiaGoc) : '',
        soLuongTon: item.SoLuongTon != null ? String(item.SoLuongTon) : '0',
        dungTich: item.DungTich || '',
        nongDoCon: item.NongDoCon != null ? String(item.NongDoCon) : '',
        xuatXu: item.XuatXu || '',
        giongNho: item.GiongNho || '',
        namSanXuat: item.NamSanXuat != null ? String(item.NamSanXuat) : '',
        thuongHieu: item.ThuongHieu || '',
        trangThai: item.TrangThai || 'ACTIVE',
        anhDaiDien: item.AnhDaiDien || '',
        moTa: item.MoTa || '',
      },
      isSlugTouched: true,
      errors: {},
    });
  };

  const handleFieldChange = (field, value) => {
    setFormModal((prev) => {
      const updated = { ...prev.formData, [field]: value };
      if (field === 'tenSanPham' && !prev.isSlugTouched) {
        updated.duongDan = slugify(value);
      }
      return {
        ...prev,
        formData: updated,
        errors: { ...prev.errors, [field]: '' },
      };
    });
  };

  const validateForm = (data) => {
    const errors = {};
    if (!data.tenSanPham.trim()) {
      errors.tenSanPham = 'Tên sản phẩm không được để trống.';
    } else if (data.tenSanPham.trim().length < 2) {
      errors.tenSanPham = 'Tên sản phẩm phải có tối thiểu 2 ký tự.';
    }

    if (!data.maDanhMuc) {
      errors.maDanhMuc = 'Vui lòng chọn danh mục sản phẩm.';
    }

    if (!data.maSKU.trim()) {
      errors.maSKU = 'Mã SKU không được để trống.';
    }

    if (data.gia === '' || isNaN(data.gia) || Number(data.gia) < 0) {
      errors.gia = 'Giá bán phải là số >= 0.';
    }

    if (data.giaGoc !== '' && (isNaN(data.giaGoc) || Number(data.giaGoc) < Number(data.gia || 0))) {
      errors.giaGoc = 'Giá gốc phải lớn hơn hoặc bằng giá bán.';
    }

    if (data.soLuongTon === '' || isNaN(data.soLuongTon) || parseInt(data.soLuongTon, 10) < 0) {
      errors.soLuongTon = 'Số lượng tồn phải >= 0.';
    }

    if (data.nongDoCon !== '' && (isNaN(data.nongDoCon) || Number(data.nongDoCon) < 0 || Number(data.nongDoCon) > 100)) {
      errors.nongDoCon = 'Nồng độ cồn phải từ 0 đến 100 (%).';
    }

    if (data.namSanXuat !== '') {
      const yr = parseInt(data.namSanXuat, 10);
      if (isNaN(yr) || yr < 1900 || yr > 2100) {
        errors.namSanXuat = 'Năm sản xuất phải từ 1900 đến 2100.';
      }
    }

    return errors;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm(formModal.formData);
    if (Object.keys(errors).length > 0) {
      setFormModal((prev) => ({ ...prev, errors }));
      return;
    }

    const payload = {
      ...formModal.formData,
      maDanhMuc: parseInt(formModal.formData.maDanhMuc, 10),
      tenSanPham: formModal.formData.tenSanPham.trim(),
      duongDan: formModal.formData.duongDan.trim()
        ? slugify(formModal.formData.duongDan.trim())
        : slugify(formModal.formData.tenSanPham.trim()),
      maSKU: formModal.formData.maSKU.trim().toUpperCase(),
      gia: Number(formModal.formData.gia),
      giaGoc: formModal.formData.giaGoc !== '' ? Number(formModal.formData.giaGoc) : null,
      soLuongTon: parseInt(formModal.formData.soLuongTon, 10) || 0,
      nongDoCon: formModal.formData.nongDoCon !== '' ? Number(formModal.formData.nongDoCon) : null,
      namSanXuat: formModal.formData.namSanXuat !== '' ? parseInt(formModal.formData.namSanXuat, 10) : null,
    };

    setSubmitting(true);
    setAlert({ type: '', message: '' });

    try {
      if (formModal.isEdit) {
        const res = await productService.updateProduct(formModal.productId, payload);
        if (res?.success) {
          setAlert({ type: 'success', message: 'Cập nhật sản phẩm thành công!' });
          setFormModal((prev) => ({ ...prev, isOpen: false }));
          fetchProducts(pagination.page);
        }
      } else {
        const res = await productService.createProduct(payload);
        if (res?.success) {
          setAlert({ type: 'success', message: 'Thêm sản phẩm mới thành công!' });
          setFormModal((prev) => ({ ...prev, isOpen: false }));
          fetchProducts(1);
        }
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Thao tác không thành công. Vui lòng kiểm tra lại.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Xóa sản phẩm
  const handleConfirmDelete = async () => {
    if (!deleteModal.product) return;
    const { MaSanPham, TenSanPham } = deleteModal.product;
    setDeleteModal({ isOpen: false, product: null });

    setSubmitting(true);
    setAlert({ type: '', message: '' });

    try {
      const res = await productService.deleteProduct(MaSanPham);
      if (res?.success) {
        setAlert({
          type: 'success',
          message: res.message || `Đã xóa sản phẩm "${TenSanPham}" thành công!`,
        });
        fetchProducts(pagination.page);
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || `Không thể xóa sản phẩm "${TenSanPham}".`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const activeCount = products.filter((p) => p.TrangThai === 'ACTIVE').length;
  const outOfStockCount = products.filter(
    (p) => p.TrangThai === 'OUT_OF_STOCK' || p.SoLuongTon === 0
  ).length;

  return (
    <AdminLayout
      title="Quản Lý Sản Phẩm Rượu Vang"
      subtitle="Xem danh sách, chi tiết, thêm mới, chỉnh sửa, xóa, tìm kiếm và lọc sản phẩm theo danh mục & khoảng giá"
    >
      <div className="admin-products-view">
        {/* Thẻ thống kê nhanh */}
        <div className="category-stats-grid">
          <div className="stat-card">
            <div className="stat-icon">🍾</div>
            <div className="stat-info">
              <span className="stat-label">Tổng sản phẩm</span>
              <strong className="stat-value">{pagination.total} sản phẩm</strong>
              <p className="stat-desc">Theo bộ lọc hiện tại</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🟢</div>
            <div className="stat-info">
              <span className="stat-label">Đang bán (trang hiện tại)</span>
              <strong className="stat-value">{activeCount} sản phẩm</strong>
              <p className="stat-desc">Hiển thị trên cửa hàng</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">⚠️</div>
            <div className="stat-info">
              <span className="stat-label">Hết hàng (trang hiện tại)</span>
              <strong className="stat-value">{outOfStockCount} sản phẩm</strong>
              <p className="stat-desc">Cần nhập thêm tồn kho</p>
            </div>
          </div>
        </div>

        {/* Thanh tìm kiếm & bộ lọc */}
        <div className="admin-actions-bar product-filter-bar">
          <form onSubmit={handleFilterSubmit} className="product-filter-form">
            <div className="filter-search-input">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên sản phẩm, mã SKU, thương hiệu..."
              />
            </div>

            <div className="filter-select-group">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Lọc theo danh mục"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((c) => (
                  <option key={c.MaDanhMuc} value={c.MaDanhMuc}>
                    {c.TenDanhMuc}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-select-group">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Lọc theo trạng thái"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="ACTIVE">Đang bán (ACTIVE)</option>
                <option value="OUT_OF_STOCK">Hết hàng (OUT_OF_STOCK)</option>
                <option value="INACTIVE">Ngừng bán (INACTIVE)</option>
              </select>
            </div>

            <div className="price-range-inputs">
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Giá từ (đ)"
              />
              <span>-</span>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Giá đến (đ)"
              />
            </div>

            <button type="submit" className="btn-primary">
              Lọc & Tìm
            </button>
            {(search || categoryFilter || statusFilter || minPrice || maxPrice) && (
              <button type="button" onClick={handleResetFilters} className="btn-secondary">
                Đặt lại
              </button>
            )}
          </form>

          <button onClick={handleOpenCreate} className="btn-primary btn-add-user">
            ➕ Thêm Sản Phẩm Mới
          </button>
        </div>

        {/* Thông báo */}
        {alert.message && (
          <div
            className={`admin-alert ${
              alert.type === 'success' ? 'admin-alert-success' : 'admin-alert-error'
            }`}
          >
            <span>{alert.type === 'success' ? '🎉' : '⚠️'}</span>
            <span>{alert.message}</span>
            <button
              onClick={() => setAlert({ type: '', message: '' })}
              className="btn-close-alert"
            >
              ✕
            </button>
          </div>
        )}

        {/* Bảng sản phẩm */}
        <div className="admin-table-card">
          {loading ? (
            <div className="table-loading">
              <div className="spinner"></div>
              <p>Đang tải danh sách sản phẩm...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="table-empty">
              <p>Không tìm thấy sản phẩm nào phù hợp với điều kiện lọc.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Ảnh</th>
                    <th>Mã SKU</th>
                    <th>Tên Sản Phẩm</th>
                    <th>Danh Mục</th>
                    <th>Giá Bán</th>
                    <th>Tồn Kho</th>
                    <th>Trạng Thái</th>
                    <th style={{ textAlign: 'center' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((item) => (
                    <tr key={item.MaSanPham}>
                      <td>
                        <strong>#{item.MaSanPham}</strong>
                      </td>
                      <td>
                        <div className="category-thumbnail-box">
                          {item.AnhDaiDien ? (
                            <img
                              src={getImageUrl(item.AnhDaiDien)}
                              alt={item.TenSanPham}
                              className="category-thumbnail-img"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <span
                            className="category-thumbnail-placeholder"
                            style={{ display: item.AnhDaiDien ? 'none' : 'flex' }}
                          >
                            🍾
                          </span>
                        </div>
                      </td>
                      <td>
                        <code className="slug-tag">{item.MaSKU}</code>
                      </td>
                      <td>
                        <div className="product-name-cell">
                          <strong className="category-title-text">{item.TenSanPham}</strong>
                          <small className="product-sub-meta">
                            {[item.ThuongHieu, item.XuatXu, item.DungTich]
                              .filter(Boolean)
                              .join(' • ')}
                          </small>
                        </div>
                      </td>
                      <td>{item.TenDanhMuc || 'Chưa phân loại'}</td>
                      <td>
                        <div className="product-price-cell">
                          <strong>{Number(item.Gia).toLocaleString('vi-VN')} đ</strong>
                          {item.GiaGoc && Number(item.GiaGoc) > Number(item.Gia) && (
                            <small className="price-original-strike">
                              {Number(item.GiaGoc).toLocaleString('vi-VN')} đ
                            </small>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`stock-badge ${
                            item.SoLuongTon <= 5 ? 'stock-low' : 'stock-ok'
                          }`}
                        >
                          {item.SoLuongTon} chai
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            item.TrangThai === 'ACTIVE'
                              ? 'status-pill-active'
                              : item.TrangThai === 'OUT_OF_STOCK'
                              ? 'status-pill-inactive'
                              : 'status-pill-blocked'
                          }`}
                        >
                          {item.TrangThai === 'ACTIVE'
                            ? '🟢 Đang bán'
                            : item.TrangThai === 'OUT_OF_STOCK'
                            ? '🟡 Hết hàng'
                            : '🔴 Ngừng bán'}
                        </span>
                      </td>
                      <td>
                        <div className="user-row-actions">
                          <button
                            onClick={() => handleOpenDetail(item.MaSanPham)}
                            className="btn-action-view"
                            title="Xem chi tiết sản phẩm"
                          >
                            👁️ Xem
                          </button>
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="btn-action-edit"
                            title="Chỉnh sửa sản phẩm"
                          >
                            ✏️ Sửa
                          </button>
                          <button
                            onClick={() => setDeleteModal({ isOpen: true, product: item })}
                            className="btn-action-block"
                            title="Xóa sản phẩm"
                          >
                            🗑️ Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Phân trang */}
          {pagination.totalPages > 1 && (
            <div className="table-pagination">
              <span className="pagination-info">
                Trang <strong>{pagination.page}</strong> / <strong>{pagination.totalPages}</strong> (Tổng {pagination.total} sản phẩm)
              </span>
              <div className="pagination-buttons">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => fetchProducts(pagination.page - 1)}
                  className="btn-page"
                >
                  &laquo; Trước
                </button>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`btn-page ${p === pagination.page ? 'active' : ''}`}
                    onClick={() => fetchProducts(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchProducts(pagination.page + 1)}
                  className="btn-page"
                >
                  Sau &raquo;
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================
          MODAL 1: XEM CHI TIẾT SẢN PHẨM
          =================================================== */}
      {detailModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box modal-lg">
            <div className="modal-header">
              <h3>🍾 Chi Tiết Sản Phẩm #{detailModal.product?.MaSanPham}</h3>
              <button
                onClick={() => setDetailModal({ isOpen: false, product: null, loading: false })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              {detailModal.loading || !detailModal.product ? (
                <div className="modal-loading">
                  <div className="spinner"></div>
                  <p>Đang tải chi tiết sản phẩm...</p>
                </div>
              ) : (
                <div className="product-detail-modal-grid">
                  <div className="product-detail-modal-img">
                    <img
                      src={getImageUrl(detailModal.product.images?.[0]?.DuongDanAnh)}
                      alt={detailModal.product.TenSanPham}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = LOCAL_WINE_PLACEHOLDER;
                      }}
                    />
                  </div>
                  <div className="product-detail-modal-info">
                    <h2>{detailModal.product.TenSanPham}</h2>
                    <p className="detail-email">
                      Danh mục: <strong>{detailModal.product.TenDanhMuc}</strong> • SKU:{' '}
                      <code>{detailModal.product.MaSKU}</code>
                    </p>
                    <p className="product-detail-price" style={{ fontSize: '1.5rem' }}>
                      {Number(detailModal.product.Gia).toLocaleString('vi-VN')} đ
                      {detailModal.product.GiaGoc && (
                        <span className="price-original-strike" style={{ marginLeft: '0.75rem', fontSize: '1rem' }}>
                          {Number(detailModal.product.GiaGoc).toLocaleString('vi-VN')} đ
                        </span>
                      )}
                    </p>
                    <ul className="detail-list">
                      <li>
                        <span>Thương hiệu:</span>
                        <strong>{detailModal.product.ThuongHieu || 'Chưa cập nhật'}</strong>
                      </li>
                      <li>
                        <span>Xuất xứ:</span>
                        <strong>{detailModal.product.XuatXu || 'Chưa cập nhật'}</strong>
                      </li>
                      <li>
                        <span>Giống nho:</span>
                        <strong>{detailModal.product.GiongNho || 'Chưa cập nhật'}</strong>
                      </li>
                      <li>
                        <span>Dung tích:</span>
                        <strong>{detailModal.product.DungTich || 'Chưa cập nhật'}</strong>
                      </li>
                      <li>
                        <span>Nồng độ cồn:</span>
                        <strong>
                          {detailModal.product.NongDoCon != null
                            ? `${detailModal.product.NongDoCon}%`
                            : 'Chưa cập nhật'}
                        </strong>
                      </li>
                      <li>
                        <span>Năm sản xuất:</span>
                        <strong>{detailModal.product.NamSanXuat || 'Chưa cập nhật'}</strong>
                      </li>
                      <li>
                        <span>Số lượng tồn kho:</span>
                        <strong>{detailModal.product.SoLuongTon} chai</strong>
                      </li>
                      <li>
                        <span>Trạng thái:</span>
                        <strong>{detailModal.product.TrangThai}</strong>
                      </li>
                    </ul>
                    {detailModal.product.MoTa && (
                      <div className="product-modal-desc">
                        <strong>Mô tả:</strong>
                        <p>{detailModal.product.MoTa}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                onClick={() => setDetailModal({ isOpen: false, product: null, loading: false })}
                className="btn-secondary"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL 2: THÊM MỚI / CHỈNH SỬA SẢN PHẨM
          =================================================== */}
      {formModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box modal-lg">
            <div className="modal-header">
              <h3>
                {formModal.isEdit
                  ? `✏️ Chỉnh Sửa Sản Phẩm #${formModal.productId}`
                  : '➕ Thêm Sản Phẩm Rượu Vang Mới'}
              </h3>
              <button
                onClick={() => setFormModal((prev) => ({ ...prev, isOpen: false }))}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleFormSubmit} noValidate>
              <div className="modal-body modal-body-scroll">
                <div className="form-row-2">
                  <div className="form-group">
                    <label>
                      Tên sản phẩm <span className="required">*</span>:
                    </label>
                    <input
                      type="text"
                      value={formModal.formData.tenSanPham}
                      onChange={(e) => handleFieldChange('tenSanPham', e.target.value)}
                      placeholder="VD: Vang Đỏ Bordeaux Reserve"
                      className={formModal.errors.tenSanPham ? 'input-error' : ''}
                    />
                    {formModal.errors.tenSanPham && (
                      <span className="error-text">{formModal.errors.tenSanPham}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label>
                      Danh mục liên kết <span className="required">*</span>:
                    </label>
                    <select
                      value={formModal.formData.maDanhMuc}
                      onChange={(e) => handleFieldChange('maDanhMuc', e.target.value)}
                      className={formModal.errors.maDanhMuc ? 'input-error' : ''}
                    >
                      <option value="">-- Chọn danh mục --</option>
                      {categories.map((c) => (
                        <option key={c.MaDanhMuc} value={c.MaDanhMuc}>
                          {c.TenDanhMuc}
                        </option>
                      ))}
                    </select>
                    {formModal.errors.maDanhMuc && (
                      <span className="error-text">{formModal.errors.maDanhMuc}</span>
                    )}
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>
                      Mã SKU <span className="required">*</span>:
                    </label>
                    <input
                      type="text"
                      value={formModal.formData.maSKU}
                      onChange={(e) => handleFieldChange('maSKU', e.target.value)}
                      placeholder="VD: SP015"
                      className={formModal.errors.maSKU ? 'input-error' : ''}
                    />
                    {formModal.errors.maSKU && (
                      <span className="error-text">{formModal.errors.maSKU}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Đường dẫn URL (Slug):</label>
                    <input
                      type="text"
                      value={formModal.formData.duongDan}
                      onChange={(e) =>
                        setFormModal((prev) => ({
                          ...prev,
                          formData: { ...prev.formData, duongDan: e.target.value },
                          isSlugTouched: true,
                        }))
                      }
                      placeholder="vang-do-bordeaux-reserve"
                    />
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label>
                      Giá bán (VNĐ) <span className="required">*</span>:
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formModal.formData.gia}
                      onChange={(e) => handleFieldChange('gia', e.target.value)}
                      placeholder="550000"
                      className={formModal.errors.gia ? 'input-error' : ''}
                    />
                    {formModal.errors.gia && (
                      <span className="error-text">{formModal.errors.gia}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Giá gốc (VNĐ):</label>
                    <input
                      type="number"
                      min="0"
                      value={formModal.formData.giaGoc}
                      onChange={(e) => handleFieldChange('giaGoc', e.target.value)}
                      placeholder="650000"
                      className={formModal.errors.giaGoc ? 'input-error' : ''}
                    />
                    {formModal.errors.giaGoc && (
                      <span className="error-text">{formModal.errors.giaGoc}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label>
                      Số lượng tồn <span className="required">*</span>:
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formModal.formData.soLuongTon}
                      onChange={(e) => handleFieldChange('soLuongTon', e.target.value)}
                      className={formModal.errors.soLuongTon ? 'input-error' : ''}
                    />
                    {formModal.errors.soLuongTon && (
                      <span className="error-text">{formModal.errors.soLuongTon}</span>
                    )}
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label>Thương hiệu:</label>
                    <input
                      type="text"
                      value={formModal.formData.thuongHieu}
                      onChange={(e) => handleFieldChange('thuongHieu', e.target.value)}
                      placeholder="Château Margaux"
                    />
                  </div>

                  <div className="form-group">
                    <label>Xuất xứ:</label>
                    <input
                      type="text"
                      value={formModal.formData.xuatXu}
                      onChange={(e) => handleFieldChange('xuatXu', e.target.value)}
                      placeholder="Pháp, Ý, Chile..."
                    />
                  </div>

                  <div className="form-group">
                    <label>Giống nho:</label>
                    <input
                      type="text"
                      value={formModal.formData.giongNho}
                      onChange={(e) => handleFieldChange('giongNho', e.target.value)}
                      placeholder="Cabernet Sauvignon"
                    />
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label>Dung tích:</label>
                    <input
                      type="text"
                      value={formModal.formData.dungTich}
                      onChange={(e) => handleFieldChange('dungTich', e.target.value)}
                      placeholder="750ml"
                    />
                  </div>

                  <div className="form-group">
                    <label>Nồng độ cồn (%):</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={formModal.formData.nongDoCon}
                      onChange={(e) => handleFieldChange('nongDoCon', e.target.value)}
                      placeholder="13.5"
                      className={formModal.errors.nongDoCon ? 'input-error' : ''}
                    />
                    {formModal.errors.nongDoCon && (
                      <span className="error-text">{formModal.errors.nongDoCon}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Năm sản xuất:</label>
                    <input
                      type="number"
                      min="1900"
                      max="2100"
                      value={formModal.formData.namSanXuat}
                      onChange={(e) => handleFieldChange('namSanXuat', e.target.value)}
                      placeholder="2022"
                      className={formModal.errors.namSanXuat ? 'input-error' : ''}
                    />
                    {formModal.errors.namSanXuat && (
                      <span className="error-text">{formModal.errors.namSanXuat}</span>
                    )}
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Ảnh đại diện (trong thư mục Images/Products):</label>
                    {availableImages.length > 0 && (
                      <select
                        value={
                          availableImages.some((img) => img.path === formModal.formData.anhDaiDien)
                            ? formModal.formData.anhDaiDien
                            : ''
                        }
                        onChange={(e) => {
                          if (e.target.value) {
                            handleFieldChange('anhDaiDien', e.target.value);
                          }
                        }}
                        style={{ marginBottom: '0.5rem' }}
                      >
                        <option value="">-- Chọn ảnh từ thư mục Images/Products --</option>
                        {availableImages.map((img) => (
                          <option key={img.path} value={img.path}>
                            {img.fileName}
                          </option>
                        ))}
                      </select>
                    )}
                    <input
                      type="text"
                      value={formModal.formData.anhDaiDien}
                      onChange={(e) => handleFieldChange('anhDaiDien', e.target.value)}
                      placeholder="Images/Products/ten-anh.jpg"
                    />
                    {formModal.formData.anhDaiDien && (
                      <div className="image-preview-box">
                        <img
                          src={getImageUrl(formModal.formData.anhDaiDien)}
                          alt="Xem trước ảnh"
                        />
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Trạng thái:</label>
                    <select
                      value={formModal.formData.trangThai}
                      onChange={(e) => handleFieldChange('trangThai', e.target.value)}
                    >
                      <option value="ACTIVE">🟢 Đang bán (ACTIVE)</option>
                      <option value="OUT_OF_STOCK">🟡 Hết hàng (OUT_OF_STOCK)</option>
                      <option value="INACTIVE">🔴 Ngừng bán (INACTIVE)</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Mô tả chi tiết sản phẩm:</label>
                  <textarea
                    rows="3"
                    value={formModal.formData.moTa}
                    onChange={(e) => handleFieldChange('moTa', e.target.value)}
                    placeholder="Hương vị, ghi chú thử nếm, món ăn kết hợp..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setFormModal((prev) => ({ ...prev, isOpen: false }))}
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Đang xử lý...'
                    : formModal.isEdit
                    ? 'Lưu Thay Đổi'
                    : 'Thêm Sản Phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL 3: XÁC NHẬN XÓA SẢN PHẨM
          =================================================== */}
      {deleteModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>🗑️ Xác Nhận Xóa Sản Phẩm</h3>
              <button
                onClick={() => setDeleteModal({ isOpen: false, product: null })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p>
                Bạn có chắc chắn muốn xóa sản phẩm{' '}
                <strong>"{deleteModal.product?.TenSanPham}"</strong> (SKU:{' '}
                <code>{deleteModal.product?.MaSKU}</code>) khỏi hệ thống?
              </p>
              <div className="modal-warning">
                ⚠️ Lưu ý: Nếu sản phẩm đã có lịch sử đơn hàng, hệ thống sẽ từ chối xóa để bảo toàn dữ
                liệu hóa đơn.
              </div>
            </div>
            <div className="modal-footer">
              <button
                onClick={() => setDeleteModal({ isOpen: false, product: null })}
                className="btn-secondary"
                disabled={submitting}
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmDelete}
                className="btn-danger"
                disabled={submitting}
              >
                {submitting ? 'Đang xóa...' : 'Xác Nhận Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
