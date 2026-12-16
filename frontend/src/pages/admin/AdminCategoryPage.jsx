import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { categoryService } from '../../services/categoryService';
import { imageService } from '../../services/imageService';
import { getImageUrl } from '../../utils/imageHelper';

// Hàm tự động tạo slug từ tên tiếng Việt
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

export const AdminCategoryPage = () => {
  const [categories, setCategories] = useState([]);
  const [availableImages, setAvailableImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });

  // Modal Thêm / Chỉnh sửa danh mục
  const [formModal, setFormModal] = useState({
    isOpen: false,
    isEdit: false,
    categoryId: null,
    formData: {
      tenDanhMuc: '',
      duongDan: '',
      moTa: '',
      hinhAnh: '',
      trangThai: 1,
    },
    isSlugTouched: false,
    errors: {},
  });

  // Modal Xác nhận xóa
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    category: null,
  });

  // Tải danh sách danh mục (all=true để lấy cả danh mục bị ẩn)
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await categoryService.getCategories({
        all: true,
        search: search.trim() || undefined,
      });

      if (res?.success) {
        setCategories(res.data);
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || 'Lỗi khi tải danh sách danh mục sản phẩm.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    imageService
      .getImages('categories')
      .then((res) => {
        if (res?.success) setAvailableImages(res.data || []);
      })
      .catch(() => {});
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCategories();
  };

  // Mở modal Thêm mới
  const handleOpenCreate = () => {
    setFormModal({
      isOpen: true,
      isEdit: false,
      categoryId: null,
      formData: {
        tenDanhMuc: '',
        duongDan: '',
        moTa: '',
        hinhAnh: '',
        trangThai: 1,
      },
      isSlugTouched: false,
      errors: {},
    });
  };

  // Mở modal Chỉnh sửa
  const handleOpenEdit = (item) => {
    setFormModal({
      isOpen: true,
      isEdit: true,
      categoryId: item.MaDanhMuc,
      formData: {
        tenDanhMuc: item.TenDanhMuc || '',
        duongDan: item.DuongDan || '',
        moTa: item.MoTa || '',
        hinhAnh: item.HinhAnh || '',
        trangThai: item.TrangThai ? 1 : 0,
      },
      isSlugTouched: true,
      errors: {},
    });
  };

  // Xử lý thay đổi tên danh mục (tự động gợi ý slug nếu chưa sửa slug thủ công)
  const handleNameChange = (e) => {
    const value = e.target.value;
    setFormModal((prev) => {
      const updatedData = { ...prev.formData, tenDanhMuc: value };
      if (!prev.isSlugTouched) {
        updatedData.duongDan = slugify(value);
      }
      return {
        ...prev,
        formData: updatedData,
        errors: { ...prev.errors, tenDanhMuc: '' },
      };
    });
  };

  // Xử lý submit form Thêm / Sửa
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const { tenDanhMuc, duongDan } = formModal.formData;
    const errors = {};

    if (!tenDanhMuc.trim()) {
      errors.tenDanhMuc = 'Tên danh mục không được để trống.';
    } else if (tenDanhMuc.trim().length < 2) {
      errors.tenDanhMuc = 'Tên danh mục phải có tối thiểu 2 ký tự.';
    }

    if (Object.keys(errors).length > 0) {
      setFormModal((prev) => ({ ...prev, errors }));
      return;
    }

    const payload = {
      ...formModal.formData,
      tenDanhMuc: tenDanhMuc.trim(),
      duongDan: duongDan.trim() ? slugify(duongDan.trim()) : slugify(tenDanhMuc.trim()),
    };

    setSubmitting(true);
    setAlert({ type: '', message: '' });

    try {
      if (formModal.isEdit) {
        const res = await categoryService.updateCategory(formModal.categoryId, payload);
        if (res?.success) {
          setAlert({ type: 'success', message: 'Cập nhật danh mục thành công!' });
          setFormModal((prev) => ({ ...prev, isOpen: false }));
          fetchCategories();
        }
      } else {
        const res = await categoryService.createCategory(payload);
        if (res?.success) {
          setAlert({ type: 'success', message: 'Thêm danh mục mới thành công!' });
          setFormModal((prev) => ({ ...prev, isOpen: false }));
          fetchCategories();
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

  // Mở modal Xóa
  const handleOpenDelete = (item) => {
    setDeleteModal({
      isOpen: true,
      category: item,
    });
  };

  // Xác nhận Xóa
  const handleConfirmDelete = async () => {
    if (!deleteModal.category) return;

    const { MaDanhMuc, TenDanhMuc } = deleteModal.category;
    setDeleteModal({ isOpen: false, category: null });

    setSubmitting(true);
    setAlert({ type: '', message: '' });

    try {
      const res = await categoryService.deleteCategory(MaDanhMuc);
      if (res?.success) {
        setAlert({
          type: 'success',
          message: res.message || `Đã xóa danh mục "${TenDanhMuc}" thành công!`,
        });
        fetchCategories();
      }
    } catch (err) {
      setAlert({
        type: 'error',
        message: err?.message || `Không thể xóa danh mục "${TenDanhMuc}".`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalProducts = categories.reduce((sum, c) => sum + (c.SoLuongSanPham || 0), 0);
  const activeCount = categories.filter((c) => c.TrangThai).length;

  return (
    <AdminLayout
      title="Quản Lý Danh Mục Sản Phẩm"
      subtitle="Thêm mới, chỉnh sửa thông tin, kiểm tra trùng lặp và xóa danh mục rượu vang"
    >
      <div className="admin-categories-view">
        {/* Thẻ thống kê danh mục */}
        <div className="category-stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📂</div>
            <div className="stat-info">
              <span className="stat-label">Tổng số danh mục</span>
              <strong className="stat-value">{categories.length} danh mục</strong>
              <p className="stat-desc">Đang được quản lý trong cơ sở dữ liệu</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🟢</div>
            <div className="stat-info">
              <span className="stat-label">Đang hiển thị trên website</span>
              <strong className="stat-value">{activeCount} danh mục</strong>
              <p className="stat-desc">Khách hàng có thể nhìn thấy và tìm kiếm</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🍾</div>
            <div className="stat-info">
              <span className="stat-label">Tổng sản phẩm phân loại</span>
              <strong className="stat-value">{totalProducts} sản phẩm</strong>
              <p className="stat-desc">Tổng số lượng rượu vang thuộc các danh mục</p>
            </div>
          </div>
        </div>

        {/* Thanh công cụ tìm kiếm và nút Thêm mới */}
        <div className="admin-actions-bar">
          <form onSubmit={handleSearchSubmit} className="search-form">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm danh mục theo tên, đường dẫn hoặc mô tả..."
            />
            <button type="submit" className="btn-primary">
              Tìm kiếm
            </button>
            {search && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearch('');
                  fetchCategories();
                }}
              >
                Xóa tìm
              </button>
            )}
          </form>

          <button onClick={handleOpenCreate} className="btn-primary btn-add-user">
            ➕ Thêm Danh Mục Mới
          </button>
        </div>

        {/* Thông báo Alert */}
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

        {/* Bảng danh sách danh mục */}
        <div className="admin-table-card">
          {loading ? (
            <div className="table-loading">
              <div className="spinner"></div>
              <p>Đang tải danh sách danh mục sản phẩm...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="table-empty">
              <p>Không tìm thấy danh mục nào phù hợp.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Mã ID</th>
                    <th>Hình Ảnh</th>
                    <th>Tên Danh Mục</th>
                    <th>Mô Tả</th>
                    <th>Sản Phẩm</th>
                    <th>Trạng Thái</th>
                    <th style={{ textAlign: 'center' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((item) => (
                    <tr key={item.MaDanhMuc}>
                      <td>
                        <strong>#{item.MaDanhMuc}</strong>
                      </td>
                      <td>
                        <div className="category-thumbnail-box">
                          {item.HinhAnh ? (
                            <img
                              src={getImageUrl(item.HinhAnh)}
                              alt={item.TenDanhMuc}
                              className="category-thumbnail-img"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <span
                            className="category-thumbnail-placeholder"
                            style={{ display: item.HinhAnh ? 'none' : 'flex' }}
                          >
                            🍷
                          </span>
                        </div>
                      </td>
                      <td>
                        <strong className="category-title-text">{item.TenDanhMuc}</strong>
                      </td>
                      <td>
                        <p className="category-desc-preview" title={item.MoTa}>
                          {item.MoTa || 'Chưa có mô tả'}
                        </p>
                      </td>
                      <td>
                        <span className="badge-product-count">
                          <strong>{item.SoLuongSanPham || 0}</strong> sản phẩm
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            item.TrangThai ? 'status-pill-active' : 'status-pill-blocked'
                          }`}
                        >
                          {item.TrangThai ? '🟢 Hiển thị' : '⚪ Đang ẩn'}
                        </span>
                      </td>
                      <td>
                        <div className="user-row-actions">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="btn-action-edit"
                            title="Chỉnh sửa thông tin danh mục"
                          >
                            ✏️ Sửa
                          </button>

                          <button
                            onClick={() => handleOpenDelete(item)}
                            className="btn-action-block"
                            title="Xóa danh mục này"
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
        </div>
      </div>

      {/* ===================================================
          MODAL 1: THÊM MỚI / CHỈNH SỬA DANH MỤC
          =================================================== */}
      {formModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>
                {formModal.isEdit
                  ? `✏️ Chỉnh Sửa Danh Mục #${formModal.categoryId}`
                  : '➕ Thêm Danh Mục Sản Phẩm Mới'}
              </h3>
              <button
                onClick={() => setFormModal((prev) => ({ ...prev, isOpen: false }))}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>
                    Tên danh mục <span className="required">*</span>:
                  </label>
                  <input
                    type="text"
                    value={formModal.formData.tenDanhMuc}
                    onChange={handleNameChange}
                    placeholder="Ví dụ: Rượu Vang Đỏ Cao Cấp"
                    className={formModal.errors.tenDanhMuc ? 'input-error' : ''}
                    required
                    autoFocus
                  />
                  {formModal.errors.tenDanhMuc && (
                    <span className="error-text">{formModal.errors.tenDanhMuc}</span>
                  )}
                </div>

                <div className="form-group">
                  <label>
                    Đường dẫn URL (Slug) <span className="required">*</span>:
                  </label>
                  <input
                    type="text"
                    value={formModal.formData.duongDan}
                    onChange={(e) =>
                      setFormModal({
                        ...formModal,
                        formData: { ...formModal.formData, duongDan: e.target.value },
                        isSlugTouched: true,
                      })
                    }
                    placeholder="ruou-vang-do-cao-cap"
                    required
                  />
                  <small className="form-help">
                    Đường dẫn hiển thị trên thanh địa chỉ URL: <code>/products?category={formModal.formData.duongDan || '...'}</code>
                  </small>
                </div>

                <div className="form-group">
                  <label>Mô tả danh mục:</label>
                  <textarea
                    rows="3"
                    value={formModal.formData.moTa}
                    onChange={(e) =>
                      setFormModal({
                        ...formModal,
                        formData: { ...formModal.formData, moTa: e.target.value },
                      })
                    }
                    placeholder="Giới thiệu về các đặc tính, hương vị nổi bật của danh mục rượu này..."
                  />
                </div>

                <div className="form-group">
                  <label>Hình ảnh trong thư mục Images/Categories:</label>
                  {availableImages.length > 0 && (
                    <select
                      value={
                        availableImages.some((img) => img.path === formModal.formData.hinhAnh)
                          ? formModal.formData.hinhAnh
                          : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) {
                          setFormModal({
                            ...formModal,
                            formData: { ...formModal.formData, hinhAnh: e.target.value },
                          });
                        }
                      }}
                      style={{ marginBottom: '0.5rem' }}
                    >
                      <option value="">-- Chọn ảnh từ thư mục Images/Categories --</option>
                      {availableImages.map((img) => (
                        <option key={img.path} value={img.path}>
                          {img.fileName}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={formModal.formData.hinhAnh}
                    onChange={(e) =>
                      setFormModal({
                        ...formModal,
                        formData: { ...formModal.formData, hinhAnh: e.target.value },
                      })
                    }
                    placeholder="Images/Categories/ten-anh.jpg"
                  />
                  {formModal.formData.hinhAnh && (
                    <div className="image-preview-box">
                      <img
                        src={getImageUrl(formModal.formData.hinhAnh)}
                        alt="Xem trước ảnh"
                      />
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>Trạng thái hiển thị:</label>
                  <select
                    value={formModal.formData.trangThai}
                    onChange={(e) =>
                      setFormModal({
                        ...formModal,
                        formData: { ...formModal.formData, trangThai: parseInt(e.target.value, 10) },
                      })
                    }
                  >
                    <option value={1}>🟢 Hiển thị trên website</option>
                    <option value={0}>⚪ Tạm ẩn danh mục</option>
                  </select>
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
                    : 'Thêm Danh Mục'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================
          MODAL 2: XÁC NHẬN XÓA DANH MỤC
          =================================================== */}
      {deleteModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div className="modal-header">
              <h3>🗑️ Xác Nhận Xóa Danh Mục</h3>
              <button
                onClick={() => setDeleteModal({ isOpen: false, category: null })}
                className="btn-close-modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p>
                Bạn có chắc chắn muốn xóa danh mục{' '}
                <strong>"{deleteModal.category?.TenDanhMuc}"</strong> (ID: #{deleteModal.category?.MaDanhMuc}) khỏi hệ thống?
              </p>

              {deleteModal.category?.SoLuongSanPham > 0 ? (
                <div className="modal-danger-box">
                  ⛔ <strong>Cảnh báo ràng buộc toàn vẹn dữ liệu:</strong> Danh mục này hiện đang chứa{' '}
                  <strong>{deleteModal.category.SoLuongSanPham} sản phẩm</strong> trực thuộc. Hệ thống sẽ không cho phép xóa danh mục để tránh mất dữ liệu liên kết. Bạn cần chuyển hoặc xóa các sản phẩm trực thuộc trước!
                </div>
              ) : (
                <div className="modal-warning">
                  ⚠️ Lưu ý: Thao tác này sẽ xóa vĩnh viễn danh mục khỏi cơ sở dữ liệu và không thể hoàn tác.
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                onClick={() => setDeleteModal({ isOpen: false, category: null })}
                className="btn-secondary"
                disabled={submitting}
              >
                Đóng
              </button>
              <button
                onClick={handleConfirmDelete}
                className="btn-danger"
                disabled={submitting || deleteModal.category?.SoLuongSanPham > 0}
                title={
                  deleteModal.category?.SoLuongSanPham > 0
                    ? 'Không thể xóa danh mục đang có sản phẩm'
                    : 'Xác nhận xóa'
                }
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
