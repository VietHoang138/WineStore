import { connectDB, sql } from '../config/db.js';

const ALLOWED_PAYMENT_METHODS = ['COD', 'BANK_TRANSFER', 'VNPAY'];
const ALLOWED_ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPING',
  'COMPLETED',
  'CANCELLED',
];
const ALLOWED_PAYMENT_STATUSES = ['UNPAID', 'PAID', 'FAILED', 'REFUNDED'];

// Lấy danh sách đơn hàng của người dùng hiện tại (hỗ trợ lọc theo trạng thái)
export const getMyOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    const pool = await connectDB();
    const request = pool.request().input('MaKhachHang', sql.BigInt, userId);

    let whereClause = 'WHERE dh.MaKhachHang = @MaKhachHang';
    if (status && ALLOWED_ORDER_STATUSES.includes(status.trim().toUpperCase())) {
      whereClause += ' AND dh.TrangThaiDonHang = @Status';
      request.input('Status', sql.NVarChar(30), status.trim().toUpperCase());
    }

    const result = await request.query(`
      SELECT 
        dh.MaDonHang,
        dh.MaDonHangCode,
        dh.TenNguoiNhan,
        dh.SoDienThoaiNhan,
        dh.DiaChiGiaoHang,
        dh.TongTienHang,
        dh.PhiVanChuyen,
        dh.TongThanhToan,
        dh.TrangThaiDonHang,
        dh.TrangThaiThanhToan,
        dh.PhuongThucThanhToan,
        dh.NgayDat,
        (SELECT ISNULL(SUM(SoLuong), 0) FROM ChiTietDonHang WHERE MaDonHang = dh.MaDonHang) AS TongSoLuongSP
      FROM DonHang dh
      ${whereClause}
      ORDER BY dh.NgayDat DESC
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

// ==========================================
// ADMIN: LẤY DANH SÁCH TẤT CẢ ĐƠN HÀNG (TÌM KIẾM, LỌC, PHÂN TRANG)
// ==========================================
export const getAllOrdersAdmin = async (req, res, next) => {
  try {
    const {
      search,
      status,
      paymentStatus,
      paymentMethod,
      page = 1,
      limit = 10,
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const offset = (pageNumber - 1) * pageSize;

    const pool = await connectDB();
    const request = pool.request();

    let whereClause = 'WHERE 1=1';

    if (search && search.trim()) {
      whereClause +=
        ' AND (dh.MaDonHangCode LIKE @Search OR dh.TenNguoiNhan LIKE @Search OR dh.SoDienThoaiNhan LIKE @Search OR kh.Email LIKE @Search)';
      request.input('Search', sql.NVarChar(150), `%${search.trim()}%`);
    }

    if (status && ALLOWED_ORDER_STATUSES.includes(status.trim().toUpperCase())) {
      whereClause += ' AND dh.TrangThaiDonHang = @Status';
      request.input('Status', sql.NVarChar(30), status.trim().toUpperCase());
    }

    if (paymentStatus && ALLOWED_PAYMENT_STATUSES.includes(paymentStatus.trim().toUpperCase())) {
      whereClause += ' AND dh.TrangThaiThanhToan = @PaymentStatus';
      request.input('PaymentStatus', sql.NVarChar(20), paymentStatus.trim().toUpperCase());
    }

    if (paymentMethod && ALLOWED_PAYMENT_METHODS.includes(paymentMethod.trim().toUpperCase())) {
      whereClause += ' AND dh.PhuongThucThanhToan = @PaymentMethod';
      request.input('PaymentMethod', sql.NVarChar(30), paymentMethod.trim().toUpperCase());
    }

    // Đếm tổng số đơn hàng khớp điều kiện
    const countResult = await request.query(`
      SELECT COUNT(*) AS Total
      FROM DonHang dh
      LEFT JOIN KhachHang kh ON dh.MaKhachHang = kh.MaKhachHang
      ${whereClause}
    `);
    const total = countResult.recordset[0]?.Total || 0;

    // Thống kê nhanh số đơn theo trạng thái
    const statsResult = await pool.request().query(`
      SELECT
        COUNT(*) AS AllCount,
        SUM(CASE WHEN TrangThaiDonHang = N'PENDING' THEN 1 ELSE 0 END) AS PendingCount,
        SUM(CASE WHEN TrangThaiDonHang IN (N'CONFIRMED', N'PROCESSING', N'SHIPPING') THEN 1 ELSE 0 END) AS ProcessingCount,
        SUM(CASE WHEN TrangThaiDonHang = N'COMPLETED' THEN 1 ELSE 0 END) AS CompletedCount,
        SUM(CASE WHEN TrangThaiDonHang = N'CANCELLED' THEN 1 ELSE 0 END) AS CancelledCount
      FROM DonHang
    `);

    request.input('Offset', sql.Int, offset);
    request.input('Limit', sql.Int, pageSize);

    const dataResult = await request.query(`
      SELECT
        dh.MaDonHang,
        dh.MaDonHangCode,
        dh.MaKhachHang,
        dh.TenNguoiNhan,
        dh.SoDienThoaiNhan,
        dh.DiaChiGiaoHang,
        dh.TongTienHang,
        dh.PhiVanChuyen,
        dh.TongThanhToan,
        dh.PhuongThucThanhToan,
        dh.TrangThaiThanhToan,
        dh.TrangThaiDonHang,
        dh.GhiChu,
        dh.NgayDat,
        dh.NgayCapNhat,
        kh.HoTen AS TenKhachHang,
        kh.Email AS EmailKhachHang,
        (SELECT ISNULL(SUM(SoLuong), 0) FROM ChiTietDonHang WHERE MaDonHang = dh.MaDonHang) AS TongSoLuongSP
      FROM DonHang dh
      LEFT JOIN KhachHang kh ON dh.MaKhachHang = kh.MaKhachHang
      ${whereClause}
      ORDER BY dh.NgayDat DESC
      OFFSET @Offset ROWS
      FETCH NEXT @Limit ROWS ONLY
    `);

    return res.status(200).json({
      success: true,
      data: dataResult.recordset,
      stats: statsResult.recordset[0],
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: XEM CHI TIẾT ĐƠN HÀNG BẤT KỲ
// ==========================================
export const getOrderByIdAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pool = await connectDB();

    const orderResult = await pool
      .request()
      .input('MaDonHang', sql.BigInt, id)
      .query(`
        SELECT
          dh.*,
          kh.HoTen AS TenKhachHang,
          kh.Email AS EmailKhachHang,
          kh.SoDienThoai AS SoDienThoaiKhachHang
        FROM DonHang dh
        LEFT JOIN KhachHang kh ON dh.MaKhachHang = kh.MaKhachHang
        WHERE dh.MaDonHang = @MaDonHang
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

// ==========================================
// ADMIN: CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG & THANH TOÁN
// ==========================================
export const updateOrderStatusAdmin = async (req, res, next) => {
  const { id } = req.params;
  const { trangThaiDonHang, trangThaiThanhToan } = req.body;

  if (!trangThaiDonHang && !trangThaiThanhToan) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp trạng thái đơn hàng hoặc trạng thái thanh toán cần cập nhật.',
    });
  }

  const nextOrderStatus = trangThaiDonHang ? trangThaiDonHang.trim().toUpperCase() : null;
  const nextPaymentStatus = trangThaiThanhToan ? trangThaiThanhToan.trim().toUpperCase() : null;

  if (nextOrderStatus && !ALLOWED_ORDER_STATUSES.includes(nextOrderStatus)) {
    return res.status(400).json({
      success: false,
      message: 'Trạng thái đơn hàng không hợp lệ.',
    });
  }

  if (nextPaymentStatus && !ALLOWED_PAYMENT_STATUSES.includes(nextPaymentStatus)) {
    return res.status(400).json({
      success: false,
      message: 'Trạng thái thanh toán không hợp lệ.',
    });
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    const currentRes = await new sql.Request(transaction)
      .input('MaDonHang', sql.BigInt, id)
      .query('SELECT MaDonHang, MaDonHangCode, TrangThaiDonHang, TrangThaiThanhToan FROM DonHang WHERE MaDonHang = @MaDonHang');

    if (currentRes.recordset.length === 0) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng.',
      });
    }

    const currentOrder = currentRes.recordset[0];
    const finalOrderStatus = nextOrderStatus || currentOrder.TrangThaiDonHang;
    const finalPaymentStatus = nextPaymentStatus || currentOrder.TrangThaiThanhToan;

    // Nếu chuyển từ trạng thái chưa hủy sang CANCELLED thì hoàn lại tồn kho
    if (currentOrder.TrangThaiDonHang !== 'CANCELLED' && finalOrderStatus === 'CANCELLED') {
      const orderItems = await new sql.Request(transaction)
        .input('MaDonHang', sql.BigInt, id)
        .query('SELECT MaSanPham, SoLuong FROM ChiTietDonHang WHERE MaDonHang = @MaDonHang AND MaSanPham IS NOT NULL');

      for (const item of orderItems.recordset) {
        await new sql.Request(transaction)
          .input('MaSanPham', sql.BigInt, item.MaSanPham)
          .input('SoLuong', sql.Int, item.SoLuong)
          .query(`
            UPDATE SanPham
            SET SoLuongTon = SoLuongTon + @SoLuong,
                TrangThai = CASE WHEN TrangThai = N'OUT_OF_STOCK' THEN N'ACTIVE' ELSE TrangThai END,
                NgayCapNhat = SYSDATETIME()
            WHERE MaSanPham = @MaSanPham
          `);
      }
    }

    const updateReq = new sql.Request(transaction)
      .input('MaDonHang', sql.BigInt, id)
      .input('TrangThaiDonHang', sql.NVarChar(30), finalOrderStatus)
      .input('TrangThaiThanhToan', sql.NVarChar(20), finalPaymentStatus);

    const updateRes = await updateReq.query(`
      UPDATE DonHang
      SET TrangThaiDonHang = @TrangThaiDonHang,
          TrangThaiThanhToan = @TrangThaiThanhToan,
          ThoiGianThanhToan = CASE
            WHEN @TrangThaiThanhToan = N'PAID' AND ThoiGianThanhToan IS NULL THEN SYSDATETIME()
            ELSE ThoiGianThanhToan
          END,
          NgayCapNhat = SYSDATETIME()
      OUTPUT INSERTED.*
      WHERE MaDonHang = @MaDonHang;
    `);

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: `Cập nhật đơn hàng ${currentOrder.MaDonHangCode} thành công!`,
      data: updateRes.recordset[0],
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

// ==========================================
// USER: HỦY ĐƠN HÀNG CỦA CHÍNH MÌNH (KHI CÒN PENDING)
// ==========================================
export const cancelMyOrder = async (req, res, next) => {
  const { id } = req.params;
  const userId = req.user.id;

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    const orderRes = await new sql.Request(transaction)
      .input('MaDonHang', sql.BigInt, id)
      .input('MaKhachHang', sql.BigInt, userId)
      .query(`
        SELECT MaDonHang, MaDonHangCode, TrangThaiDonHang
        FROM DonHang
        WHERE MaDonHang = @MaDonHang AND MaKhachHang = @MaKhachHang
      `);

    if (orderRes.recordset.length === 0) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng.',
      });
    }

    const order = orderRes.recordset[0];
    if (order.TrangThaiDonHang !== 'PENDING') {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận.',
      });
    }

    // Hoàn lại tồn kho cho các sản phẩm trong đơn
    const orderItems = await new sql.Request(transaction)
      .input('MaDonHang', sql.BigInt, id)
      .query('SELECT MaSanPham, SoLuong FROM ChiTietDonHang WHERE MaDonHang = @MaDonHang AND MaSanPham IS NOT NULL');

    for (const item of orderItems.recordset) {
      await new sql.Request(transaction)
        .input('MaSanPham', sql.BigInt, item.MaSanPham)
        .input('SoLuong', sql.Int, item.SoLuong)
        .query(`
          UPDATE SanPham
          SET SoLuongTon = SoLuongTon + @SoLuong,
              TrangThai = CASE WHEN TrangThai = N'OUT_OF_STOCK' THEN N'ACTIVE' ELSE TrangThai END,
              NgayCapNhat = SYSDATETIME()
          WHERE MaSanPham = @MaSanPham
        `);
    }

    const updateRes = await new sql.Request(transaction)
      .input('MaDonHang', sql.BigInt, id)
      .query(`
        UPDATE DonHang
        SET TrangThaiDonHang = N'CANCELLED',
            NgayCapNhat = SYSDATETIME()
        OUTPUT INSERTED.*
        WHERE MaDonHang = @MaDonHang;
      `);

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: `Đã hủy đơn hàng ${order.MaDonHangCode} thành công.`,
      data: updateRes.recordset[0],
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
