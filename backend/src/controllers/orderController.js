import { connectDB, sql } from '../config/db.js';

// Lấy danh sách đơn hàng của người dùng hiện tại
export const getMyOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const pool = await connectDB();

    const result = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, userId)
      .query(`
        SELECT 
          MaDonHang,
          MaDonHangCode,
          TongTienHang,
          PhiVanChuyen,
          GiamGia,
          TongThanhToan,
          TrangThaiDonHang,
          TrangThaiThanhToan,
          PhuongThucThanhToan,
          NgayTao
        FROM DonHang
        WHERE MaKhachHang = @MaKhachHang
        ORDER BY NgayTao DESC
      `);

    return res.status(200).json({
      success: true,
      data: result.recordset,
    });
  } catch (error) {
    next(error);
  }
};

// Chi tiết đơn hàng
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const pool = await connectDB();

    const orderResult = await pool
      .request()
      .input('MaDonHang', sql.BigInt, id)
      .input('MaKhachHang', sql.BigInt, userId)
      .query(`
        SELECT *
        FROM DonHang
        WHERE MaDonHang = @MaDonHang AND MaKhachHang = @MaKhachHang
      `);

    if (orderResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng.',
      });
    }

    const itemsResult = await pool
      .request()
      .input('MaDonHang', sql.BigInt, id)
      .query(`
        SELECT 
          ct.*,
          sp.DuongDan,
          img.DuongDanAnh AS AnhDaiDien
        FROM ChiTietDonHang ct
        LEFT JOIN SanPham sp ON ct.MaSanPham = sp.MaSanPham
        OUTER APPLY (
          SELECT TOP 1 DuongDanAnh 
          FROM HinhAnhSanPham 
          WHERE MaSanPham = sp.MaSanPham 
          ORDER BY LaAnhDaiDien DESC, ThuTuHienThi ASC
        ) img
        WHERE ct.MaDonHang = @MaDonHang
      `);

    const order = orderResult.recordset[0];
    order.items = itemsResult.recordset;

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

