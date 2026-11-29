import { connectDB, sql } from '../config/db.js';

// ==========================================
// 1. LẤY DANH SÁCH TẤT CẢ VAI TRÒ (ROLES)
// ==========================================
export const getAllRoles = async (req, res, next) => {
  try {
    const pool = await connectDB();
    const result = await pool.request().query(`
      SELECT 
        v.MaVaiTro,
        v.TenVaiTro,
        v.MoTa,
        COUNT(kv.MaKhachHang) AS SoLuongNguoiDung
      FROM VaiTro v
      LEFT JOIN KhachHang_VaiTro kv ON v.MaVaiTro = kv.MaVaiTro
      GROUP BY v.MaVaiTro, v.TenVaiTro, v.MoTa
      ORDER BY v.MaVaiTro ASC
    `);

    return res.status(200).json({
      success: true,
      data: result.recordset,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 2. LẤY DANH SÁCH NGƯỜI DÙNG KÈM VAI TRÒ
// ==========================================
export const getUsersWithRoles = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const pool = await connectDB();
    const request = pool.request();

    let query = `
      SELECT 
        k.MaKhachHang,
        k.HoTen,
        k.Email,
        k.SoDienThoai,
        k.TrangThai,
        k.NgayTao,
        v.MaVaiTro,
        ISNULL(v.TenVaiTro, 'USER') AS TenVaiTro,
        v.MoTa AS MoTaVaiTro
      FROM KhachHang k
      LEFT JOIN KhachHang_VaiTro kv ON k.MaKhachHang = kv.MaKhachHang
      LEFT JOIN VaiTro v ON kv.MaVaiTro = v.MaVaiTro
      WHERE 1=1
    `;

    if (search && search.trim()) {
      query += ` AND (k.HoTen LIKE @Search OR k.Email LIKE @Search OR k.SoDienThoai LIKE @Search)`;
      request.input('Search', sql.NVarChar(150), `%${search.trim()}%`);
    }

    if (role && role.trim()) {
      query += ` AND v.TenVaiTro = @Role`;
      request.input('Role', sql.NVarChar(50), role.trim().toUpperCase());
    }

    query += ` ORDER BY k.MaKhachHang ASC`;

    const result = await request.query(query);

    return res.status(200).json({
      success: true,
      data: result.recordset,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 3. CẬP NHẬT / PHÂN QUYỀN CHO NGƯỜI DÙNG
// ==========================================
export const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params; // MaKhachHang cần cập nhật
    const { tenVaiTro } = req.body; // 'ADMIN' hoặc 'USER'

    if (!tenVaiTro) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp vai trò cần gán (ADMIN hoặc USER).',
      });
    }

    const cleanRole = tenVaiTro.trim().toUpperCase();
    if (!['ADMIN', 'USER'].includes(cleanRole)) {
      return res.status(400).json({
        success: false,
        message: 'Vai trò không hợp lệ. Chỉ chấp nhận vai trò ADMIN hoặc USER.',
      });
    }

    // Bảo vệ: Admin không được tự hạ quyền Quản trị viên của chính mình
    if (parseInt(id, 10) === parseInt(req.user.id, 10) && cleanRole !== 'ADMIN') {
      return res.status(400).json({
        success: false,
        message: 'Bạn không thể tự hạ quyền Quản trị viên của chính tài khoản đang đăng nhập!',
      });
    }

    const pool = await connectDB();

    // Kiểm tra người dùng có tồn tại không
    const userCheck = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .query('SELECT MaKhachHang, HoTen, Email FROM KhachHang WHERE MaKhachHang = @MaKhachHang');

    if (userCheck.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng.',
      });
    }

    const targetUser = userCheck.recordset[0];

    // Lấy MaVaiTro tương ứng
    const roleResult = await pool
      .request()
      .input('TenVaiTro', sql.NVarChar(50), cleanRole)
      .query('SELECT MaVaiTro, TenVaiTro FROM VaiTro WHERE TenVaiTro = @TenVaiTro');

    if (roleResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy vai trò ${cleanRole} trong cơ sở dữ liệu.`,
      });
    }

    const maVaiTro = roleResult.recordset[0].MaVaiTro;

    // Cập nhật bảng KhachHang_VaiTro
    await pool
      .request()
      .input('MaKhachHang', sql.BigInt, id)
      .input('MaVaiTro', sql.BigInt, maVaiTro)
      .query(`
        DELETE FROM KhachHang_VaiTro WHERE MaKhachHang = @MaKhachHang;
        INSERT INTO KhachHang_VaiTro (MaKhachHang, MaVaiTro) VALUES (@MaKhachHang, @MaVaiTro);
      `);

    return res.status(200).json({
      success: true,
      message: `Cập nhật vai trò cho người dùng ${targetUser.HoTen} thành ${cleanRole} thành công!`,
      data: {
        userId: targetUser.MaKhachHang,
        fullName: targetUser.HoTen,
        email: targetUser.Email,
        newRole: cleanRole,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. KIỂM TRA QUYỀN ADMIN (CHECK ADMIN PERMISSION)
// ==========================================
export const checkAdminPermission = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Tài khoản có quyền Quản trị viên (Admin) hợp lệ.',
    data: {
      userId: req.user.id,
      email: req.user.email,
      roles: req.user.roles,
    },
  });
};
