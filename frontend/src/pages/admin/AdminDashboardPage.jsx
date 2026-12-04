import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { dashboardService } from '../../services/dashboardService';

const CHART_COLORS = [
  '#722f37', // Bordeaux
  '#d4af37', // Gold
  '#2b6cb0', // Blue
  '#2f855a', // Green
  '#c05621', // Orange
  '#805ad5', // Purple
  '#4a5568', // Slate
];

export const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Bộ lọc mốc thời gian
  const [period, setPeriod] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeMetric, setActiveMetric] = useState('all'); // 'all' | 'users' | 'products' | 'orders'

  const fetchStats = async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardService.getStats(params);
      if (res?.success) {
        setStats(res.data);
      }
    } catch (err) {
      setError(err?.message || 'Không thể tải dữ liệu thống kê Dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (period !== 'custom') {
      fetchStats({ period });
    }
  }, [period]);

  const handleCustomDateSubmit = (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      setError('Vui lòng chọn đầy đủ Từ ngày và Đến ngày.');
      return;
    }
    if (startDate > endDate) {
      setError('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
      return;
    }
    setPeriod('custom');
    fetchStats({ startDate, endDate });
  };

  const summary = stats?.summary || {
    users: { total: 0, active: 0, blocked: 0, admin: 0, customer: 0 },
    categories: { total: 0, active: 0, hidden: 0 },
    products: { total: 0, active: 0, outOfStock: 0, totalStock: 0 },
    orders: { total: 0, revenue: 0 },
  };

  const productsByCategory = stats?.productsByCategory || [];
  const timeline = stats?.timeline || [];

  const totalCatProducts = productsByCategory.reduce(
    (sum, item) => sum + (item.SoLuongSanPham || 0),
    0
  );
  const maxCatProducts = Math.max(
    1,
    ...productsByCategory.map((item) => item.SoLuongSanPham || 0)
  );

  // Tính toán SVG Donut Chart
  const donutRadius = 62;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativePercent = 0;

  // Tính toán giá trị lớn nhất cho biểu đồ theo thời gian
  const maxTimelineVal = Math.max(
    1,
    ...timeline.map((t) =>
      Math.max(t.SoNguoiDungMoi || 0, t.SoSanPhamMoi || 0, t.SoDonHang || 0)
    )
  );

  return (
    <AdminLayout
      title="Thống Kê Dashboard Admin"
      subtitle="Tổng quan số liệu người dùng, danh mục, sản phẩm và biểu đồ biến động theo thời gian"
    >
      <div className="admin-dashboard-view">
        {/* Thanh bộ lọc mốc thời gian */}
        <div className="dashboard-filter-bar">
          <div className="period-buttons">
            <span className="filter-label">📅 Mốc thời gian:</span>
            <button
              type="button"
              className={`btn-period ${period === '7d' ? 'active' : ''}`}
              onClick={() => setPeriod('7d')}
            >
              7 ngày qua
            </button>
            <button
              type="button"
              className={`btn-period ${period === '30d' ? 'active' : ''}`}
              onClick={() => setPeriod('30d')}
            >
              30 ngày qua
            </button>
            <button
              type="button"
              className={`btn-period ${period === '12m' ? 'active' : ''}`}
              onClick={() => setPeriod('12m')}
            >
              12 tháng qua
            </button>
          </div>

          <form onSubmit={handleCustomDateSubmit} className="custom-date-form">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Từ ngày"
            />
            <span>đến</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Đến ngày"
            />
            <button type="submit" className="btn-primary btn-sm">
              Truy vấn
            </button>
          </form>
        </div>

        {error && (
          <div className="admin-alert admin-alert-error">
            <span>⚠️ {error}</span>
          </div>
        )}

        {/* 4 Thẻ thống kê KPI tổng quan */}
        <div className="dashboard-kpi-grid">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <span className="stat-label">Tổng người dùng</span>
              <strong className="stat-value">
                {loading ? '...' : `${summary.users.total} tài khoản`}
              </strong>
              <p className="stat-desc">
                {summary.users.admin} Admin • {summary.users.customer} Khách hàng •{' '}
                {summary.users.blocked} Bị khóa
              </p>
            </div>
          </div>

          <div className="stat-card stat-card-admin">
            <div className="stat-icon">📂</div>
            <div className="stat-info">
              <span className="stat-label">Tổng danh mục</span>
              <strong className="stat-value">
                {loading ? '...' : `${summary.categories.total} danh mục`}
              </strong>
              <p className="stat-desc">
                {summary.categories.active} Hiển thị • {summary.categories.hidden} Đang ẩn
              </p>
            </div>
          </div>

          <div className="stat-card stat-card-user">
            <div className="stat-icon">🍾</div>
            <div className="stat-info">
              <span className="stat-label">Tổng sản phẩm</span>
              <strong className="stat-value">
                {loading ? '...' : `${summary.products.total} sản phẩm`}
              </strong>
              <p className="stat-desc">
                {summary.products.active} Đang bán • {summary.products.outOfStock} Hết hàng • Tồn:{' '}
                {summary.products.totalStock}
              </p>
            </div>
          </div>

          <div className="stat-card stat-card-revenue">
            <div className="stat-icon">💰</div>
            <div className="stat-info">
              <span className="stat-label">Đơn hàng & Doanh thu</span>
              <strong className="stat-value">
                {loading
                  ? '...'
                  : `${Number(summary.orders.revenue).toLocaleString('vi-VN')} đ`}
              </strong>
              <p className="stat-desc">Tổng cộng {summary.orders.total} đơn hàng</p>
            </div>
          </div>
        </div>

        {/* Khu vực biểu đồ thống kê */}
        <div className="dashboard-charts-grid">
          {/* Biểu đồ 1: Số lượng sản phẩm theo từng danh mục (Bar Chart) */}
          <div className="admin-section-box chart-card">
            <div className="box-header">
              <h3>📊 Thống Kê Sản Phẩm Theo Danh Mục</h3>
              <span className="chart-subtitle">
                Tổng {totalCatProducts} sản phẩm phân bổ trong {productsByCategory.length} danh mục
              </span>
            </div>

            {loading ? (
              <div className="table-loading">Đang tải biểu đồ...</div>
            ) : productsByCategory.length === 0 ? (
              <p className="empty-subtext">Chưa có dữ liệu danh mục.</p>
            ) : (
              <div className="bar-chart-list">
                {productsByCategory.map((cat, idx) => {
                  const pct = Math.round(((cat.SoLuongSanPham || 0) / maxCatProducts) * 100);
                  const color = CHART_COLORS[idx % CHART_COLORS.length];
                  return (
                    <div key={cat.MaDanhMuc} className="bar-chart-row">
                      <div className="bar-chart-label">
                        <span className="bar-cat-name">{cat.TenDanhMuc}</span>
                        <span className="bar-cat-meta">
                          <strong>{cat.SoLuongSanPham}</strong> SP (Tồn: {cat.TongTonKho})
                        </span>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.max(pct, cat.SoLuongSanPham > 0 ? 6 : 0)}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Biểu đồ 2: Biểu đồ tròn (SVG Donut Chart) Tỷ lệ theo danh mục */}
          <div className="admin-section-box chart-card">
            <div className="box-header">
              <h3>🍩 Tỷ Trọng Danh Mục Rượu Vang</h3>
              <span className="chart-subtitle">Phần trăm sản phẩm trên tổng kho hàng</span>
            </div>

            {loading ? (
              <div className="table-loading">Đang tải biểu đồ...</div>
            ) : totalCatProducts === 0 ? (
              <p className="empty-subtext">Chưa có sản phẩm để vẽ biểu đồ tỷ trọng.</p>
            ) : (
              <div className="donut-chart-wrapper">
                <svg width="170" height="170" viewBox="0 0 160 160" className="donut-svg">
                  {productsByCategory.map((cat, idx) => {
                    const count = cat.SoLuongSanPham || 0;
                    if (count === 0) return null;
                    const fraction = count / totalCatProducts;
                    const dashLength = fraction * donutCircumference;
                    const dashOffset = -cumulativePercent * donutCircumference;
                    cumulativePercent += fraction;
                    const color = CHART_COLORS[idx % CHART_COLORS.length];

                    return (
                      <circle
                        key={cat.MaDanhMuc}
                        cx="80"
                        cy="80"
                        r={donutRadius}
                        fill="transparent"
                        stroke={color}
                        strokeWidth="22"
                        strokeDasharray={`${dashLength} ${donutCircumference}`}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 80 80)"
                      />
                    );
                  })}
                  <text x="80" y="76" textAnchor="middle" className="donut-center-value">
                    {totalCatProducts}
                  </text>
                  <text x="80" y="96" textAnchor="middle" className="donut-center-label">
                    Sản phẩm
                  </text>
                </svg>

                <ul className="donut-legend">
                  {productsByCategory.map((cat, idx) => {
                    const share = totalCatProducts
                      ? ((cat.SoLuongSanPham / totalCatProducts) * 100).toFixed(1)
                      : 0;
                    return (
                      <li key={cat.MaDanhMuc}>
                        <span
                          className="legend-dot"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        <span className="legend-name">{cat.TenDanhMuc}</span>
                        <strong className="legend-pct">{share}%</strong>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Biểu đồ 3: Biểu đồ thống kê theo thời gian */}
        <div className="admin-section-box chart-card-full">
          <div className="box-header timeline-header">
            <div>
              <h3>📈 Biểu Đồ Biến Động Theo Thời Gian</h3>
              <span className="chart-subtitle">
                Thống kê số lượng người dùng mới, sản phẩm mới và đơn hàng theo mốc thời gian
              </span>
            </div>

            <div className="metric-tabs">
              <button
                type="button"
                className={`btn-metric ${activeMetric === 'all' ? 'active' : ''}`}
                onClick={() => setActiveMetric('all')}
              >
                Tất cả
              </button>
              <button
                type="button"
                className={`btn-metric ${activeMetric === 'users' ? 'active' : ''}`}
                onClick={() => setActiveMetric('users')}
              >
                Người dùng mới
              </button>
              <button
                type="button"
                className={`btn-metric ${activeMetric === 'products' ? 'active' : ''}`}
                onClick={() => setActiveMetric('products')}
              >
                Sản phẩm mới
              </button>
              <button
                type="button"
                className={`btn-metric ${activeMetric === 'orders' ? 'active' : ''}`}
                onClick={() => setActiveMetric('orders')}
              >
                Đơn hàng
              </button>
            </div>
          </div>

          {loading ? (
            <div className="table-loading">Đang truy vấn dữ liệu thời gian...</div>
          ) : timeline.length === 0 ? (
            <div className="table-empty">
              <p>Không có phát sinh dữ liệu mới trong khoảng thời gian đã chọn.</p>
            </div>
          ) : (
            <>
              <div className="timeline-chart-container">
                <div className="timeline-bars-grid">
                  {timeline.map((point) => {
                    const userH = Math.round(((point.SoNguoiDungMoi || 0) / maxTimelineVal) * 140);
                    const prodH = Math.round(((point.SoSanPhamMoi || 0) / maxTimelineVal) * 140);
                    const ordH = Math.round(((point.SoDonHang || 0) / maxTimelineVal) * 140);

                    return (
                      <div key={point.MocThoiGian} className="timeline-col">
                        <div className="timeline-bars-group">
                          {(activeMetric === 'all' || activeMetric === 'users') && (
                            <div
                              className="t-bar t-bar-user"
                              style={{ height: `${Math.max(userH, point.SoNguoiDungMoi > 0 ? 8 : 2)}px` }}
                              title={`Người dùng mới: ${point.SoNguoiDungMoi}`}
                            >
                              {point.SoNguoiDungMoi > 0 && (
                                <span className="t-bar-val">{point.SoNguoiDungMoi}</span>
                              )}
                            </div>
                          )}

                          {(activeMetric === 'all' || activeMetric === 'products') && (
                            <div
                              className="t-bar t-bar-product"
                              style={{ height: `${Math.max(prodH, point.SoSanPhamMoi > 0 ? 8 : 2)}px` }}
                              title={`Sản phẩm mới: ${point.SoSanPhamMoi}`}
                            >
                              {point.SoSanPhamMoi > 0 && (
                                <span className="t-bar-val">{point.SoSanPhamMoi}</span>
                              )}
                            </div>
                          )}

                          {(activeMetric === 'all' || activeMetric === 'orders') && (
                            <div
                              className="t-bar t-bar-order"
                              style={{ height: `${Math.max(ordH, point.SoDonHang > 0 ? 8 : 2)}px` }}
                              title={`Đơn hàng: ${point.SoDonHang}`}
                            >
                              {point.SoDonHang > 0 && (
                                <span className="t-bar-val">{point.SoDonHang}</span>
                              )}
                            </div>
                          )}
                        </div>
                        <span className="timeline-date-label">{point.MocThoiGian}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="timeline-legend">
                  <span>
                    <i className="legend-square" style={{ backgroundColor: '#2b6cb0' }} /> Người dùng mới
                  </span>
                  <span>
                    <i className="legend-square" style={{ backgroundColor: '#722f37' }} /> Sản phẩm mới
                  </span>
                  <span>
                    <i className="legend-square" style={{ backgroundColor: '#d4af37' }} /> Đơn hàng
                  </span>
                </div>
              </div>

              {/* Bảng chi tiết số liệu theo mốc thời gian */}
              <div className="table-responsive" style={{ marginTop: '1.25rem' }}>
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>Mốc Thời Gian</th>
                      <th>Người Dùng Mới</th>
                      <th>Sản Phẩm Mới</th>
                      <th>Số Đơn Hàng</th>
                      <th>Doanh Thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timeline.map((row) => (
                      <tr key={row.MocThoiGian}>
                        <td>
                          <strong>{row.MocThoiGian}</strong>
                        </td>
                        <td>{row.SoNguoiDungMoi}</td>
                        <td>{row.SoSanPhamMoi}</td>
                        <td>{row.SoDonHang}</td>
                        <td>{Number(row.DoanhThu || 0).toLocaleString('vi-VN')} đ</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Lối tắt chức năng nhanh */}
        <div className="admin-section-box">
          <div className="box-header">
            <h3>Lối Tắt Quản Trị Hệ Thống</h3>
          </div>
          <div className="quick-actions-grid">
            <Link to="/admin/products" className="quick-action-card">
              <span className="action-icon">🍾</span>
              <div>
                <h4>Quản Lý Sản Phẩm</h4>
                <p>Thêm, sửa, xóa, tìm kiếm và lọc sản phẩm theo danh mục & giá</p>
              </div>
            </Link>

            <Link to="/admin/categories" className="quick-action-card">
              <span className="action-icon">📂</span>
              <div>
                <h4>Quản Lý Danh Mục</h4>
                <p>Thêm mới, sửa, kiểm tra trùng lặp và xóa danh mục sản phẩm</p>
              </div>
            </Link>

            <Link to="/admin/users" className="quick-action-card">
              <span className="action-icon">👥</span>
              <div>
                <h4>Quản Lý Người Dùng</h4>
                <p>Xem danh sách, tìm kiếm, chỉnh sửa và khóa/mở khóa tài khoản</p>
              </div>
            </Link>

            <Link to="/admin/roles" className="quick-action-card">
              <span className="action-icon">🛡️</span>
              <div>
                <h4>Phân Quyền Vai Trò</h4>
                <p>Thăng cấp Admin hoặc hạ quyền User cho các tài khoản</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
