import bcrypt from 'bcryptjs';
import { connectDB, sql } from '../config/db.js';
import { generateToken } from '../utils/jwtHelper.js';

// Regex kiểm tra email chuẩn
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Regex kiểm tra số điện thoại Việt Nam (10 số)
const PHONE_REGEX = /^(0[3|5|7|8|9])[0-9]{8}$/;

// ==========================================
// 1. ĐĂNG KÝ TÀI KHOẢN (REGISTER)
// ==========================================
export const register = async (req, res, next) => {
  try {
    const { hoTen, email, matKhau, soDienThoai } = req.body;

    // 1. Kiểm tra các trường bắt buộc
    if (!hoTen || !email || !matKhau) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ họ tên, email và mật khẩu.',
      });
    }

    // 2. Validate định dạng dữ liệu đầu vào
    const cleanName = hoTen.trim();
    const cleanEmail = email.trim().toLowerCase();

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
        message: 'Mật khẩu phải có độ dài ít nhất 6 ký tự.',
      });
    }

    if (soDienThoai && soDienThoai.trim()) {
      const cleanPhone = soDienThoai.trim();
      if (!PHONE_REGEX.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Số điện thoại không hợp lệ (cần đúng định dạng 10 số, bắt đầu bằng 03, 05, 07, 08, 09).',
        });
      }
    }

    const pool = await connectDB();

    // 3. Kiểm tra xem email đã tồn tại trong hệ thống chưa
    const checkEmail = await pool
      .request()
      .input('Email', sql.VarChar(150), cleanEmail)
      .query('SELECT MaKhachHang FROM KhachHang WHERE Email = @Email');

    if (checkEmail.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email này đã được sử dụng bởi một tài khoản khác trong hệ thống.',
      });
    }

    // 4. Mã hóa mật khẩu bằng BCrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(matKhau, salt);

    // 5. Thêm tài khoản vào bảng KhachHang
    const result = await pool
      .request()
      .input('HoTen', sql.NVarChar(100), cleanName)
      .input('Email', sql.VarChar(150), cleanEmail)
      .input('MatKhau', sql.NVarChar(255), hashedPassword)
      .input('SoDienThoai', sql.VarChar(20), soDienThoai ? soDienThoai.trim() : null)
      .query(`
        INSERT INTO KhachHang (HoTen, Email, MatKhau, SoDienThoai, TrangThai)
        OUTPUT INSERTED.MaKhachHang, INSERTED.HoTen, INSERTED.Email, INSERTED.SoDienThoai, INSERTED.TrangThai, INSERTED.NgayTao
        VALUES (@HoTen, @Email, @MatKhau, @SoDienThoai, N'ACTIVE');
      `);

    const newCustomer = result.recordset[0];

    // 6. Gán vai trò mặc định là USER
    await pool
      .request()
      .input('MaKhachHang', sql.BigInt, newCustomer.MaKhachHang)
      .query(`
        INSERT INTO KhachHang_VaiTro (MaKhachHang, MaVaiTro)
        SELECT @MaKhachHang, MaVaiTro FROM VaiTro WHERE TenVaiTro = 'USER'
      `);

    // 7. Tạo giỏ hàng mặc định cho khách hàng
    await pool
      .request()
      .input('MaKhachHang', sql.BigInt, newCustomer.MaKhachHang)
      .query('INSERT INTO GioHang (MaKhachHang) VALUES (@MaKhachHang)');

    // 8. Tạo mã token JWT xác thực
    const roles = ['USER'];
    const token = generateToken({
      id: newCustomer.MaKhachHang,
      email: newCustomer.Email,
      fullName: newCustomer.HoTen,
      roles,
    });

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công.',
      data: {
        token,
        user: {
          id: newCustomer.MaKhachHang,
          fullName: newCustomer.HoTen,
          email: newCustomer.Email,
          phone: newCustomer.SoDienThoai,
          roles,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 2. ĐĂNG NHẬP (LOGIN)
// ==========================================
export const login = async (req, res, next) => {
  try {
    const { email, matKhau } = req.body;

    if (!email || !matKhau) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp email và mật khẩu.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const pool = await connectDB();

    // Tìm người dùng theo Email
    const userResult = await pool
      .request()
      .input('Email', sql.VarChar(150), cleanEmail)
      .query(`
        SELECT MaKhachHang, HoTen, Email, MatKhau, SoDienThoai, TrangThai, AnhDaiDien
        FROM KhachHang
        WHERE Email = @Email
      `);

    if (userResult.recordset.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    const user = userResult.recordset[0];

    // Kiểm tra trạng thái tài khoản
    if (user.TrangThai === 'BLOCKED') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
      });
    }

    if (user.TrangThai === 'INACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản chưa được kích hoạt.',
      });
    }

    // So sánh mật khẩu đã mã hóa qua BCrypt
    let isMatch = await bcrypt.compare(matKhau, user.MatKhau);
    // Hỗ trợ trường hợp dữ liệu mẫu ban đầu chưa hash
    if (!isMatch && matKhau === user.MatKhau) {
      isMatch = true;
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.',
      });
    }

    // Lấy danh sách vai trò (Roles) của người dùng
    const rolesResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, user.MaKhachHang)
      .query(`
        SELECT v.TenVaiTro
        FROM VaiTro v
        JOIN KhachHang_VaiTro kv ON v.MaVaiTro = kv.MaVaiTro
        WHERE kv.MaKhachHang = @MaKhachHang
      `);

    const roles = rolesResult.recordset.map((r) => r.TenVaiTro);
    // Nếu chưa có vai trò thì mặc định là USER
    if (roles.length === 0) {
      roles.push('USER');
    }

    // Tạo token JWT
    const token = generateToken({
      id: user.MaKhachHang,
      email: user.Email,
      fullName: user.HoTen,
      roles,
    });

    return res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công.',
      data: {
        token,
        user: {
          id: user.MaKhachHang,
          fullName: user.HoTen,
          email: user.Email,
          phone: user.SoDienThoai,
          avatar: user.AnhDaiDien,
          roles,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 3. LẤY THÔNG TIN TÀI KHOẢN (PROFILE)
// ==========================================
export const getProfile = async (req, res, next) => {
  try {
    const pool = await connectDB();
    const result = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, req.user.id)
      .query(`
        SELECT MaKhachHang, HoTen, Email, SoDienThoai, AnhDaiDien, NgaySinh, TrangThai, NgayTao
        FROM KhachHang
        WHERE MaKhachHang = @MaKhachHang
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin người dùng.',
      });
    }

    const customer = result.recordset[0];

    // Lấy lại vai trò mới nhất
    const rolesResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, req.user.id)
      .query(`
        SELECT v.TenVaiTro
        FROM VaiTro v
        JOIN KhachHang_VaiTro kv ON v.MaVaiTro = kv.MaVaiTro
        WHERE kv.MaKhachHang = @MaKhachHang
      `);
    const roles = rolesResult.recordset.map((r) => r.TenVaiTro);

    return res.status(200).json({
      success: true,
      data: {
        id: customer.MaKhachHang,
        fullName: customer.HoTen,
        email: customer.Email,
        phone: customer.SoDienThoai,
        avatar: customer.AnhDaiDien,
        birthday: customer.NgaySinh,
        status: customer.TrangThai,
        createdAt: customer.NgayTao,
        roles: roles.length > 0 ? roles : req.user.roles,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. ĐỔI MẬT KHẨU (CHANGE PASSWORD)
// ==========================================
export const changePassword = async (req, res, next) => {
  try {
    const { matKhauCu, matKhauMoi } = req.body;

    if (!matKhauCu || !matKhauMoi) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp mật khẩu cũ và mật khẩu mới.',
      });
    }

    if (matKhauMoi.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.',
      });
    }

    const pool = await connectDB();
    const userResult = await pool
      .request()
      .input('MaKhachHang', sql.BigInt, req.user.id)
      .query('SELECT MatKhau FROM KhachHang WHERE MaKhachHang = @MaKhachHang');

    if (userResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Người dùng không tồn tại.',
      });
    }

    const currentHash = userResult.recordset[0].MatKhau;
    const isMatch = await bcrypt.compare(matKhauCu, currentHash);
    if (!isMatch && matKhauCu !== currentHash) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu cũ không chính xác.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const newHashedPassword = await bcrypt.hash(matKhauMoi, salt);

    await pool
      .request()
      .input('MaKhachHang', sql.BigInt, req.user.id)
      .input('MatKhauMoi', sql.NVarChar(255), newHashedPassword)
      .query(`
        UPDATE KhachHang
        SET MatKhau = @MatKhauMoi, NgayCapNhat = SYSDATETIME()
        WHERE MaKhachHang = @MaKhachHang
      `);

    return res.status(200).json({
      success: true,
      message: 'Đổi mật khẩu thành công.',
    });
  } catch (error) {
    next(error);
  }
};
