import { connectDB, sql } from '../config/db.js';

const ALLOWED_PAYMENT_METHODS = ['COD', 'BANK_TRANSFER', 'VNPAY'];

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
          TongThanhToan,
          TrangThaiDonHang,
          TrangThaiThanhToan,
          PhuongThucThanhToan,
          NgayDat
        FROM DonHang
        WHERE MaKhachHang = @MaKhachHang
        ORDER BY NgayDat DESC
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

// Tạo đơn hàng mới từ giỏ hàng hiện tại
export const createOrder = async (req, res, next) => {
  const userId = req.user.id;
  const {
    tenNguoiNhan,
    soDienThoaiNhan,
    diaChiGiaoHang,
    phuongThucThanhToan = 'COD',
    ghiChu,
  } = req.body;

  if (!tenNguoiNhan || !tenNguoiNhan.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập họ và tên người nhận.',
    });
  }
  if (!soDienThoaiNhan || !soDienThoaiNhan.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập số điện thoại liên hệ.',
    });
  }
  if (!diaChiGiaoHang || !diaChiGiaoHang.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập địa chỉ giao hàng.',
    });
  }

  const cleanPayment = phuongThucThanhToan.trim().toUpperCase();
  if (!ALLOWED_PAYMENT_METHODS.includes(cleanPayment)) {
    return res.status(400).json({
      success: false,
      message: 'Phương thức thanh toán không hợp lệ.',
    });
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // 1. Lấy giỏ hàng và chi tiết sản phẩm trong giỏ
    const cartItemsResult = await new sql.Request(transaction)
      .input('MaKhachHang', sql.BigInt, userId)
      .query(`
        SELECT 
          gh.MaGioHang,
          ct.MaSanPham,
          ct.SoLuong,
          sp.TenSanPham,
          sp.MaSKU,
          sp.Gia,
          sp.SoLuongTon
        FROM GioHang gh
        JOIN ChiTietGioHang ct ON gh.MaGioHang = ct.MaGioHang
        JOIN SanPham sp ON ct.MaSanPham = sp.MaSanPham
        WHERE gh.MaKhachHang = @MaKhachHang
      `);

    const items = cartItemsResult.recordset;
    if (items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Giỏ hàng của bạn đang trống. Không thể đặt hàng.',
      });
    }

    // 2. Kiểm tra tồn kho & tính tổng tiền
    let tongTienHang = 0;
    for (const item of items) {
      if (item.SoLuong > item.SoLuongTon) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `Sản phẩm "${item.TenSanPham}" chỉ còn ${item.SoLuongTon} chai trong kho.`,
        });
      }
      tongTienHang += Number(item.Gia) * item.SoLuong;
    }

    const phiVanChuyen = 0;
    const tongThanhToan = tongTienHang + phiVanChuyen;
    const maDonHangCode = `DH${Date.now()}`;

    // 3. Tạo bản ghi trong DonHang
    const orderInsert = await new sql.Request(transaction)
      .input('MaDonHangCode', sql.VarChar(50), maDonHangCode)
      .input('MaKhachHang', sql.BigInt, userId)
      .input('TenNguoiNhan', sql.NVarChar(100), tenNguoiNhan.trim())
      .input('SoDienThoaiNhan', sql.VarChar(20), soDienThoaiNhan.trim())
      .input('DiaChiGiaoHang', sql.NVarChar(sql.MAX), diaChiGiaoHang.trim())
      .input('TongTienHang', sql.Decimal(12, 2), tongTienHang)
      .input('PhiVanChuyen', sql.Decimal(12, 2), phiVanChuyen)
      .input('TongThanhToan', sql.Decimal(12, 2), tongThanhToan)
      .input('PhuongThucThanhToan', sql.NVarChar(30), cleanPayment)
      .input('GhiChu', sql.NVarChar(sql.MAX), ghiChu ? ghiChu.trim() : null)
      .query(`
        INSERT INTO DonHang (
          MaDonHangCode, MaKhachHang, TenNguoiNhan, SoDienThoaiNhan, DiaChiGiaoHang,
          TongTienHang, PhiVanChuyen, TongThanhToan, PhuongThucThanhToan, GhiChu
        )
        OUTPUT INSERTED.*
        VALUES (
          @MaDonHangCode, @MaKhachHang, @TenNguoiNhan, @SoDienThoaiNhan, @DiaChiGiaoHang,
          @TongTienHang, @PhiVanChuyen, @TongThanhToan, @PhuongThucThanhToan, @GhiChu
        );
      `);

    const createdOrder = orderInsert.recordset[0];
    const cartId = items[0].MaGioHang;

    // 4. Lưu ChiTietDonHang và trừ tồn kho
    for (const item of items) {
      const thanhTien = Number(item.Gia) * item.SoLuong;
      await new sql.Request(transaction)
        .input('MaDonHang', sql.BigInt, createdOrder.MaDonHang)
        .input('MaSanPham', sql.BigInt, item.MaSanPham)
        .input('TenSanPham', sql.NVarChar(200), item.TenSanPham)
        .input('MaSKU', sql.VarChar(50), item.MaSKU)
        .input('DonGia', sql.Decimal(12, 2), Number(item.Gia))
        .input('SoLuong', sql.Int, item.SoLuong)
        .input('ThanhTien', sql.Decimal(12, 2), thanhTien)
        .query(`
          INSERT INTO ChiTietDonHang (MaDonHang, MaSanPham, TenSanPham, MaSKU, DonGia, SoLuong, ThanhTien)
          VALUES (@MaDonHang, @MaSanPham, @TenSanPham, @MaSKU, @DonGia, @SoLuong, @ThanhTien);

          UPDATE SanPham
          SET SoLuongTon = SoLuongTon - @SoLuong,
              TrangThai = CASE WHEN SoLuongTon - @SoLuong <= 0 THEN N'OUT_OF_STOCK' ELSE TrangThai END,
              NgayCapNhat = SYSDATETIME()
          WHERE MaSanPham = @MaSanPham;
        `);
    }

    // 5. Xóa giỏ hàng sau khi đặt thành công
    await new sql.Request(transaction)
      .input('MaGioHang', sql.BigInt, cartId)
      .query('DELETE FROM ChiTietGioHang WHERE MaGioHang = @MaGioHang');

    await transaction.commit();

    return res.status(201).json({
      success: true,
      message: 'Đặt hàng thành công!',
      data: createdOrder,
    });
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // ignore rollback error
    }
    next(error);
  }
};
