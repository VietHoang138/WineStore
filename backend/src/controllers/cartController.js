import { connectDB, sql } from '../config/db.js';

// Lấy thông tin giỏ hàng của người dùng đang đăng nhập
export const getCart = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const pool = await connectDB();

    // Tìm giỏ hàng của user hoặc tạo mới nếu chưa có
    let cartResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, userId)
      .query('SELECT MaGioHang FROM GioHang WHERE MaKhachHang = @MaKhachHang');

    let cartId;
    if (cartResult.recordset.length === 0) {
      const newCart = await pool
        .request()
        .input('MaKhachHang', sql.BigInt, userId)
        .query('INSERT INTO GioHang (MaKhachHang) OUTPUT INSERTED.MaGioHang VALUES (@MaKhachHang)');
      cartId = newCart.recordset[0].MaGioHang;
    } else {
      cartId = cartResult.recordset[0].MaGioHang;
    }

    // Lấy chi tiết các mục trong giỏ hàng
    const itemsResult = await pool
      .request()
      .input('MaGioHang', sql.BigInt, cartId)
      .query(`
        SELECT 
          c.MaChiTietGioHang,
          c.SoLuong,
          sp.MaSanPham,
          sp.TenSanPham,
          sp.DuongDan,
          sp.Gia,
          sp.GiaGoc,
          sp.SoLuongTon,
          img.DuongDanAnh AS AnhDaiDien
        FROM ChiTietGioHang c
        JOIN SanPham sp ON c.MaSanPham = sp.MaSanPham
        OUTER APPLY (
          SELECT TOP 1 DuongDanAnh 
          FROM HinhAnhSanPham 
          WHERE MaSanPham = sp.MaSanPham 
          ORDER BY LaAnhDaiDien DESC, ThuTuHienThi ASC
        ) img
        WHERE c.MaGioHang = @MaGioHang
      `);

    return res.status(200).json({
      success: true,
      data: {
        cartId,
        items: itemsResult.recordset,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Thêm sản phẩm vào giỏ hàng
export const addToCart = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { maSanPham, soLuong = 1 } = req.body;

    if (!maSanPham) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin mã sản phẩm.',
      });
    }

    const pool = await connectDB();

    // Tìm hoặc tạo giỏ hàng
    let cartResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, userId)
      .query('SELECT MaGioHang FROM GioHang WHERE MaKhachHang = @MaKhachHang');

    let cartId;
    if (cartResult.recordset.length === 0) {
      const newCart = await pool
        .request()
        .input('MaKhachHang', sql.BigInt, userId)
        .query('INSERT INTO GioHang (MaKhachHang) OUTPUT INSERTED.MaGioHang VALUES (@MaKhachHang)');
      cartId = newCart.recordset[0].MaGioHang;
    } else {
      cartId = cartResult.recordset[0].MaGioHang;
    }

    // Kiểm tra xem sản phẩm đã có trong giỏ hàng chưa
    const checkItem = await pool
      .request()
      .input('MaGioHang', sql.BigInt, cartId)
      .input('MaSanPham', sql.BigInt, maSanPham)
      .query(`
        SELECT MaChiTietGioHang, SoLuong 
        FROM ChiTietGioHang 
        WHERE MaGioHang = @MaGioHang AND MaSanPham = @MaSanPham
      `);

    if (checkItem.recordset.length > 0) {
      // Cập nhật số lượng
      await pool
        .request()
        .input('MaChiTietGioHang', sql.BigInt, checkItem.recordset[0].MaChiTietGioHang)
        .input('SoLuong', sql.Int, checkItem.recordset[0].SoLuong + parseInt(soLuong, 10))
        .query(`
          UPDATE ChiTietGioHang 
          SET SoLuong = @SoLuong 
          WHERE MaChiTietGioHang = @MaChiTietGioHang
        `);
    } else {
      // Thêm mới vào giỏ hàng
      await pool
        .request()
        .input('MaGioHang', sql.BigInt, cartId)
        .input('MaSanPham', sql.BigInt, maSanPham)
        .input('SoLuong', sql.Int, parseInt(soLuong, 10))
        .query(`
          INSERT INTO ChiTietGioHang (MaGioHang, MaSanPham, SoLuong)
          VALUES (@MaGioHang, @MaSanPham, @SoLuong)
        `);
    }

    return res.status(200).json({
      success: true,
      message: 'Thêm sản phẩm vào giỏ hàng thành công.',
    });
  } catch (error) {
    next(error);
  }
};

// Cập nhật hoặc xóa mục trong giỏ hàng
export const updateCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { soLuong } = req.body;

    const pool = await connectDB();

    if (parseInt(soLuong, 10) <= 0) {
      await pool
        .request()
        .input('MaChiTietGioHang', sql.BigInt, itemId)
        .query('DELETE FROM ChiTietGioHang WHERE MaChiTietGioHang = @MaChiTietGioHang');

      return res.status(200).json({
        success: true,
        message: 'Đã xóa sản phẩm khỏi giỏ hàng.',
      });
    }

    await pool
      .request()
      .input('MaChiTietGioHang', sql.BigInt, itemId)
      .input('SoLuong', sql.Int, soLuong)
      .query(`
        UPDATE ChiTietGioHang
        SET SoLuong = @SoLuong
        WHERE MaChiTietGioHang = @MaChiTietGioHang
      `);

    return res.status(200).json({
      success: true,
      message: 'Cập nhật số lượng thành công.',
    });
  } catch (error) {
    next(error);
  }
};

