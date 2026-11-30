import bcrypt from 'bcryptjs';
import { connectDB, sql } from '../config/db.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(0[3|5|7|8|9])[0-9]{8}$/;

// ==========================================
// 1. LẤY DANH SÁCH NGƯỜI DÙNG (CÓ PHÂN TRANG, TÌM KIẾM, LỌC)
// ==========================================
export const getUsers = async (req, res, next) => {
  try {
    const {
      search,
      status,
      role,
      page = 1,
      limit = 10,
      sortBy = 'NgayTao',
      order = 'DESC',
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const offset = (pageNumber - 1) * pageSize;

    const pool = await connectDB();
    const request = pool.request();

    let whereClause = 'WHERE 1=1';

    if (search && search.trim()) {
      whereClause += ' AND (k.HoTen LIKE @Search OR k.Email LIKE @Search OR k.SoDienThoai LIKE @Search)';
      request.input('Search', sql.NVarChar(150), `%${search.trim()}%`);
    }

    if (status && ['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(status.trim().toUpperCase())) {
      whereClause += ' AND k.TrangThai = @Status';
      request.input('Status', sql.NVarChar(20), status.trim().toUpperCase());
    }

    if (role && ['ADMIN', 'USER'].includes(role.trim().toUpperCase())) {
      whereClause += ' AND v.TenVaiTro = @Role';
      request.input('Role', sql.NVarChar(50), role.trim().toUpperCase());
    }

    // Đếm tổng số bản ghi
    const countQuery = `
      SELECT COUNT(DISTINCT k.MaKhachHang) AS Total
      FROM KhachHang k
      LEFT JOIN KhachHang_VaiTro kv ON k.MaKhachHang = kv.MaKhachHang
      LEFT JOIN VaiTro v ON kv.MaVaiTro = v.MaVaiTro
      ${whereClause}
    `;
    const countResult = await request.query(countQuery);
    const total = countResult.recordset[0]?.Total || 0;

    // Sắp xếp an toàn
    const allowedSortFields = ['MaKhachHang', 'HoTen', 'Email', 'NgayTao', 'TrangThai'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? `k.${sortBy}` : 'k.NgayTao';
    const safeOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Lấy dữ liệu phân trang
    request.input('Offset', sql.Int, offset);
    request.input('Limit', sql.Int, pageSize);

    const dataQuery = `
      SELECT 
        k.MaKhachHang,
        k.HoTen,
        k.Email,
        k.SoDienThoai,
        k.AnhDaiDien,
        k.NgaySinh,
        k.TrangThai,
        k.NgayTao,
        k.NgayCapNhat,
        ISNULL(v.TenVaiTro, 'USER') AS VaiTro,
        v.MaVaiTro
      FROM KhachHang k
      LEFT JOIN KhachHang_VaiTro kv ON k.MaKhachHang = kv.MaKhachHang
      LEFT JOIN VaiTro v ON kv.MaVaiTro = v.MaVaiTro
      ${whereClause}
      ORDER BY ${safeSortBy} ${safeOrder}
      OFFSET @Offset ROWS
      FETCH NEXT @Limit ROWS ONLY
    `;

    const dataResult = await request.query(dataQuery);

    return res.status(200).json({
      success: true,
      data: dataResult.recordset,
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 2. XEM CHI TIẾT NGƯỜI DÙNG (THEO ID)
// ==========================================
export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pool = await connectDB();

    // 1. Lấy thông tin cá nhân cơ bản
    const userResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .query(`
        SELECT 
          k.MaKhachHang,
          k.HoTen,
          k.Email,
          k.SoDienThoai,
          k.AnhDaiDien,
          k.NgaySinh,
          k.ThoiGianXacMinhDoTuoi,
          k.TrangThai,
          k.NgayTao,
          k.NgayCapNhat
        FROM KhachHang k
        WHERE k.MaKhachHang = @MaKhachHang
      `);

    if (userResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const user = userResult.recordset[0];

    // 2. Lấy danh sách vai trò
    const rolesResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .query(`
        SELECT v.MaVaiTro, v.TenVaiTro, v.MoTa
        FROM VaiTro v
        JOIN KhachHang_VaiTro kv ON v.MaVaiTro = kv.MaVaiTro
        WHERE kv.MaKhachHang = @MaKhachHang
      `);
    user.roles = rolesResult.recordset;

    // 3. Lấy danh sách địa chỉ giao hàng của người dùng
    const addressesResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .query(`
        SELECT MaDiaChi, TenNguoiNhan, SoDienThoai, TinhThanh, QuanHuyen, PhuongXa, DiaChiChiTiet, LaMacDinh, NgayTao
        FROM DiaChi
        WHERE MaKhachHang = @MaKhachHang
        ORDER BY LaMacDinh DESC, NgayTao DESC
      `);
    user.addresses = addressesResult.recordset;

    // 4. Lấy tóm tắt đơn hàng (tổng số đơn và tổng tiền chi tiêu)
    const ordersSummaryResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .query(`
        SELECT 
          COUNT(MaDonHang) AS TongDonHang,
          ISNULL(SUM(TongThanhToan), 0) AS TongChiTieu
        FROM DonHang
        WHERE MaKhachHang = @MaKhachHang
      `);
    user.orderSummary = ordersSummaryResult.recordset[0];

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 3. CẬP NHẬT THÔNG TIN NGƯỜI DÙNG
// ==========================================
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { hoTen, soDienThoai, ngaySinh, anhDaiDien } = req.body;

    if (!hoTen || !hoTen.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Họ và tên không được để trống.',
      });
    }

    if (hoTen.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Họ và tên phải có tối thiểu 2 ký tự.',
      });
    }

    if (soDienThoai && soDienThoai.trim()) {
      if (!PHONE_REGEX.test(soDienThoai.trim())) {
        return res.status(400).json({
          success: false,
          message: 'Số điện thoại không hợp lệ (cần 10 số, bắt đầu bằng 03, 05, 07, 08, 09).',
        });
      }
    }

    const pool = await connectDB();

    // Kiểm tra tài khoản có tồn tại không
    const checkUser = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .query('SELECT MaKhachHang FROM KhachHang WHERE MaKhachHang = @MaKhachHang');

    if (checkUser.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    // Cập nhật thông tin
    const updateResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .input('HoTen', sql.NVarChar(100), hoTen.trim())
      .input('SoDienThoai', sql.VarChar(20), soDienThoai ? soDienThoai.trim() : null)
      .input('NgaySinh', sql.Date, ngaySinh || null)
      .input('AnhDaiDien', sql.NVarChar(255), anhDaiDien || null)
      .query(`
        UPDATE KhachHang
        SET 
          HoTen = @HoTen,
          SoDienThoai = @SoDienThoai,
          NgaySinh = @NgaySinh,
          AnhDaiDien = @AnhDaiDien,
          NgayCapNhat = SYSDATETIME()
        OUTPUT 
          INSERTED.MaKhachHang,
          INSERTED.HoTen,
          INSERTED.Email,
          INSERTED.SoDienThoai,
          INSERTED.NgaySinh,
          INSERTED.TrangThai,
          INSERTED.NgayCapNhat
        WHERE MaKhachHang = @MaKhachHang;
      `);

    return res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin người dùng thành công.',
      data: updateResult.recordset[0],
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. QUẢN LÝ TRẠNG THÁI TÀI KHOẢN (ACTIVE, INACTIVE, BLOCKED)
// ==========================================
export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { trangThai } = req.body;

    if (!trangThai) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp trạng thái mới cho tài khoản.',
      });
    }

    const cleanStatus = trangThai.trim().toUpperCase();
    if (!['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(cleanStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái không hợp lệ. Chỉ chấp nhận ACTIVE, INACTIVE hoặc BLOCKED.',
      });
    }

    // Bảo vệ: Admin không được tự khóa hoặc vô hiệu hóa tài khoản của chính mình
    if (parseInt(id, 10) === parseInt(req.user.id, 10) && cleanStatus !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể tự khóa hoặc vô hiệu hóa tài khoản của chính mình!',
      });
    }

    const pool = await connectDB();

    const updateResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .input('TrangThai', sql.NVarChar(20), cleanStatus)
      .query(`
        UPDATE KhachHang
        SET TrangThai = @TrangThai, NgayCapNhat = SYSDATETIME()
        OUTPUT INSERTED.MaKhachHang, INSERTED.HoTen, INSERTED.Email, INSERTED.TrangThai, INSERTED.NgayCapNhat
        WHERE MaKhachHang = @MaKhachHang;
      `);

    if (updateResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const updated = updateResult.recordset[0];
    const statusText =
      cleanStatus === 'ACTIVE'
        ? 'kích hoạt'
        : cleanStatus === 'BLOCKED'
        ? 'khóa'
        : 'tạm ngưng';

    return res.status(200).json({
      success: true,
      message: `Đã ${statusText} tài khoản của ${updated.HoTen} thành công.`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 5. TẠO TÀI KHOẢN MỚI TỪ ADMIN (OPTIONAL)
// ==========================================
export const createUser = async (req, res, next) => {
  try {
    const { hoTen, email, matKhau, soDienThoai, vaiTro = 'USER', trangThai = 'ACTIVE' } = req.body;

    if (!hoTen || !email || !matKhau) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ họ tên, email và mật khẩu.',
      });
    }

    const cleanName = hoTen.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanRole = vaiTro.trim().toUpperCase();
    const cleanStatus = trangThai.trim().toUpperCase();

    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Họ và tên phải có tối thiểu 2 ký tự.',
      });
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Địa chỉ email không đúng định dạng.',
      });
    }

    if (matKhau.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có tối thiểu 6 ký tự.',
      });
    }

    if (soDienThoai && soDienThoai.trim()) {
      if (!PHONE_REGEX.test(soDienThoai.trim())) {
        return res.status(400).json({
          success: false,
          message: 'Số điện thoại không hợp lệ (cần 10 số).',
        });
      }
    }

    const pool = await connectDB();

    // Kiểm tra trùng email
    const checkEmail = await pool
      .request()
      .input('Email', sql.VarChar(150), cleanEmail)
      .query('SELECT MaKhachHang FROM KhachHang WHERE Email = @Email');

    if (checkEmail.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email này đã tồn tại trong hệ thống.',
      });
    }

    // Mã hóa mật khẩu
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(matKhau, salt);

    // Chèn người dùng
    const insertResult = await pool
      .request()
      .input('HoTen', sql.NVarChar(100), cleanName)
      .input('Email', sql.VarChar(150), cleanEmail)
      .input('MatKhau', sql.NVarChar(255), hashedPassword)
      .input('SoDienThoai', sql.VarChar(20), soDienThoai ? soDienThoai.trim() : null)
      .input('TrangThai', sql.NVarChar(20), ['ACTIVE', 'INACTIVE', 'BLOCKED'].includes(cleanStatus) ? cleanStatus : 'ACTIVE')
      .query(`
        INSERT INTO KhachHang (HoTen, Email, MatKhau, SoDienThoai, TrangThai)
        OUTPUT INSERTED.MaKhachHang, INSERTED.HoTen, INSERTED.Email, INSERTED.SoDienThoai, INSERTED.TrangThai, INSERTED.NgayTao
        VALUES (@HoTen, @Email, @MatKhau, @SoDienThoai, @TrangThai);
      `);

    const newUser = insertResult.recordset[0];

    // Gán vai trò
    await pool
      .request()
      .input('MaKhachHang', sql.BigInt, newUser.MaKhachHang)
      .input('TenVaiTro', sql.NVarChar(50), ['ADMIN', 'USER'].includes(cleanRole) ? cleanRole : 'USER')
      .query(`
        INSERT INTO KhachHang_VaiTro (MaKhachHang, MaVaiTro)
        SELECT @MaKhachHang, MaVaiTro FROM VaiTro WHERE TenVaiTro = @TenVaiTro
      `);

    // Tạo giỏ hàng
    await pool
      .request()
      .input('MaKhachHang', sql.BigInt, newUser.MaKhachHang)
      .query('INSERT INTO GioHang (MaKhachHang) VALUES (@MaKhachHang)');

    return res.status(201).json({
      success: true,
      message: 'Tạo tài khoản người dùng mới thành công.',
      data: {
        ...newUser,
        vaiTro: cleanRole,
      },
    });
  } catch (error) {
    next(error);
  }
};
