import { connectDB, sql } from '../config/db.js';

// ==========================================
// LẤY SỐ LIỆU THỐNG KÊ DASHBOARD ADMIN
// Hỗ trợ query: period ('7d' | '30d' | '12m'), startDate, endDate
// ==========================================
export const getDashboardStats = async (req, res, next) => {
  try {
    const { period = '30d', startDate, endDate } = req.query;
    const pool = await connectDB();

    // 1. Thống kê tổng quan Người dùng, Danh mục, Sản phẩm, Đơn hàng
    const summaryResult = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM KhachHang) AS TotalUsers,
        (SELECT COUNT(*) FROM KhachHang WHERE TrangThai = N'ACTIVE') AS ActiveUsers,
        (SELECT COUNT(*) FROM KhachHang WHERE TrangThai = N'BLOCKED') AS BlockedUsers,
        (SELECT COUNT(DISTINCT kv.MaKhachHang)
         FROM KhachHang_VaiTro kv
         JOIN VaiTro v ON kv.MaVaiTro = v.MaVaiTro
         WHERE v.TenVaiTro = N'ADMIN') AS AdminUsers,
        (SELECT COUNT(*) FROM DanhMuc) AS TotalCategories,
        (SELECT COUNT(*) FROM DanhMuc WHERE TrangThai = 1) AS ActiveCategories,
        (SELECT COUNT(*) FROM SanPham) AS TotalProducts,
        (SELECT COUNT(*) FROM SanPham WHERE TrangThai = N'ACTIVE') AS ActiveProducts,
        (SELECT COUNT(*) FROM SanPham WHERE TrangThai = N'OUT_OF_STOCK' OR SoLuongTon = 0) AS OutOfStockProducts,
        (SELECT ISNULL(SUM(SoLuongTon), 0) FROM SanPham) AS TotalStock,
        (SELECT COUNT(*) FROM DonHang) AS TotalOrders,
        (SELECT ISNULL(SUM(TongThanhToan), 0) FROM DonHang WHERE TrangThaiDonHang != N'CANCELLED') AS TotalRevenue
    `);

    const summary = summaryResult.recordset[0];

    // 2. Thống kê số lượng sản phẩm theo từng danh mục
    const byCategoryResult = await pool.request().query(`
      SELECT 
        dm.MaDanhMuc,
        dm.TenDanhMuc,
        dm.TrangThai,
        COUNT(sp.MaSanPham) AS SoLuongSanPham,
        ISNULL(SUM(sp.SoLuongTon), 0) AS TongTonKho
      FROM DanhMuc dm
      LEFT JOIN SanPham sp ON dm.MaDanhMuc = sp.MaDanhMuc
      GROUP BY dm.MaDanhMuc, dm.TenDanhMuc, dm.TrangThai
      ORDER BY SoLuongSanPham DESC, dm.MaDanhMuc ASC
    `);

    // 3. Thống kê theo mốc thời gian
    const timeReq = pool.request();
    let groupFormat = 'yyyy-MM-dd';
    let dateConditionUsers = '';
    let dateConditionProducts = '';
    let dateConditionOrders = '';

    if (startDate && endDate) {
      timeReq.input('StartDate', sql.Date, startDate);
      timeReq.input('EndDate', sql.Date, endDate);
      dateConditionUsers = 'CAST(NgayTao AS DATE) BETWEEN @StartDate AND @EndDate';
      dateConditionProducts = 'CAST(NgayTao AS DATE) BETWEEN @StartDate AND @EndDate';
      dateConditionOrders = 'CAST(NgayDat AS DATE) BETWEEN @StartDate AND @EndDate';
    } else if (period === '12m') {
      groupFormat = 'yyyy-MM';
      dateConditionUsers = 'NgayTao >= DATEADD(MONTH, -11, DATEFROMPARTS(YEAR(SYSDATETIME()), MONTH(SYSDATETIME()), 1))';
      dateConditionProducts = 'NgayTao >= DATEADD(MONTH, -11, DATEFROMPARTS(YEAR(SYSDATETIME()), MONTH(SYSDATETIME()), 1))';
      dateConditionOrders = 'NgayDat >= DATEADD(MONTH, -11, DATEFROMPARTS(YEAR(SYSDATETIME()), MONTH(SYSDATETIME()), 1))';
    } else {
      const days = period === '7d' ? 6 : 29;
      timeReq.input('DaysOffset', sql.Int, -days);
      dateConditionUsers = 'CAST(NgayTao AS DATE) >= DATEADD(DAY, @DaysOffset, CAST(SYSDATETIME() AS DATE))';
      dateConditionProducts = 'CAST(NgayTao AS DATE) >= DATEADD(DAY, @DaysOffset, CAST(SYSDATETIME() AS DATE))';
      dateConditionOrders = 'CAST(NgayDat AS DATE) >= DATEADD(DAY, @DaysOffset, CAST(SYSDATETIME() AS DATE))';
    }

    timeReq.input('DateFormat', sql.VarChar(20), groupFormat);

    const timelineResult = await timeReq.query(`
      WITH UserStats AS (
        SELECT FORMAT(NgayTao, @DateFormat) AS MocThoiGian, COUNT(*) AS SoNguoiDungMoi
        FROM KhachHang
        WHERE ${dateConditionUsers}
        GROUP BY FORMAT(NgayTao, @DateFormat)
      ),
      ProductStats AS (
        SELECT FORMAT(NgayTao, @DateFormat) AS MocThoiGian, COUNT(*) AS SoSanPhamMoi
        FROM SanPham
        WHERE ${dateConditionProducts}
        GROUP BY FORMAT(NgayTao, @DateFormat)
      ),
      OrderStats AS (
        SELECT FORMAT(NgayDat, @DateFormat) AS MocThoiGian, COUNT(*) AS SoDonHang, ISNULL(SUM(TongThanhToan), 0) AS DoanhThu
        FROM DonHang
        WHERE ${dateConditionOrders}
        GROUP BY FORMAT(NgayDat, @DateFormat)
      ),
      AllDates AS (
        SELECT MocThoiGian FROM UserStats
        UNION
        SELECT MocThoiGian FROM ProductStats
        UNION
        SELECT MocThoiGian FROM OrderStats
      )
      SELECT 
        d.MocThoiGian,
        ISNULL(u.SoNguoiDungMoi, 0) AS SoNguoiDungMoi,
        ISNULL(p.SoSanPhamMoi, 0) AS SoSanPhamMoi,
        ISNULL(o.SoDonHang, 0) AS SoDonHang,
        ISNULL(o.DoanhThu, 0) AS DoanhThu
      FROM AllDates d
      LEFT JOIN UserStats u ON d.MocThoiGian = u.MocThoiGian
      LEFT JOIN ProductStats p ON d.MocThoiGian = p.MocThoiGian
      LEFT JOIN OrderStats o ON d.MocThoiGian = o.MocThoiGian
      ORDER BY d.MocThoiGian ASC
    `);

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          users: {
            total: summary.TotalUsers,
            active: summary.ActiveUsers,
            blocked: summary.BlockedUsers,
            admin: summary.AdminUsers,
            customer: Math.max(0, summary.TotalUsers - summary.AdminUsers),
          },
          categories: {
            total: summary.TotalCategories,
            active: summary.ActiveCategories,
            hidden: Math.max(0, summary.TotalCategories - summary.ActiveCategories),
          },
          products: {
            total: summary.TotalProducts,
            active: summary.ActiveProducts,
            outOfStock: summary.OutOfStockProducts,
            totalStock: summary.TotalStock,
          },
          orders: {
            total: summary.TotalOrders,
            revenue: summary.TotalRevenue,
          },
        },
        productsByCategory: byCategoryResult.recordset,
        timeline: timelineResult.recordset,
        period: startDate && endDate ? 'custom' : period,
      },
    });
  } catch (error) {
    next(error);
  }
};
