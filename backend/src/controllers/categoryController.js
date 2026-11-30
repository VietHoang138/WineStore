import { connectDB, sql } from '../config/db.js';

// Hàm hỗ trợ chuyển đổi chuỗi tiếng Việt thành slug (đường dẫn chuẩn SEO)
export const toSlug = (str) => {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

// ==========================================
// 1. LẤY DANH SÁCH DANH MỤC (KÈM SỐ LƯỢNG SẢN PHẨM & TÌM KIẾM)
// ==========================================
export const getCategories = async (req, res, next) => {
  try {
    const { search, all } = req.query; // all=true: lấy cả danh mục ẩn (dành cho Admin)
    const pool = await connectDB();
    const request = pool.request();

    let query = `
      SELECT 
        dm.MaDanhMuc,
        dm.TenDanhMuc,
        dm.DuongDan,
        dm.MoTa,
        dm.HinhAnh,
        dm.MaDanhMucCha,
        dm.TrangThai,
        dm.NgayTao,
        COUNT(sp.MaSanPham) AS SoLuongSanPham
      FROM DanhMuc dm
      LEFT JOIN SanPham sp ON dm.MaDanhMuc = sp.MaDanhMuc
      WHERE 1=1
    `;

    // Nếu không truyền all=true thì mặc định chỉ lấy danh mục đang hoạt động (TrangThai = 1)
    if (all !== 'true') {
      query += ` AND dm.TrangThai = 1`;
    }

    if (search && search.trim()) {
      query += ` AND (dm.TenDanhMuc LIKE @Search OR dm.DuongDan LIKE @Search OR dm.MoTa LIKE @Search)`;
      request.input('Search', sql.NVarChar(150), `%${search.trim()}%`);
    }

    query += `
      GROUP BY 
        dm.MaDanhMuc,
        dm.TenDanhMuc,
        dm.DuongDan,
        dm.MoTa,
        dm.HinhAnh,
        dm.MaDanhMucCha,
        dm.TrangThai,
        dm.NgayTao
      ORDER BY dm.MaDanhMuc ASC
    `;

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
// 2. LẤY CHI TIẾT DANH MỤC THEO ID
// ==========================================
export const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pool = await connectDB();

    const result = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, id)
      .query(`
        SELECT 
          dm.MaDanhMuc,
          dm.TenDanhMuc,
          dm.DuongDan,
          dm.MoTa,
          dm.HinhAnh,
          dm.MaDanhMucCha,
          dm.TrangThai,
          dm.NgayTao,
          COUNT(sp.MaSanPham) AS SoLuongSanPham
        FROM DanhMuc dm
        LEFT JOIN SanPham sp ON dm.MaDanhMuc = sp.MaDanhMuc
        WHERE dm.MaDanhMuc = @MaDanhMuc
        GROUP BY 
          dm.MaDanhMuc,
          dm.TenDanhMuc,
          dm.DuongDan,
          dm.MoTa,
          dm.HinhAnh,
          dm.MaDanhMucCha,
          dm.TrangThai,
          dm.NgayTao
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy danh mục.',
      });
    }

    return res.status(200).json({
      success: true,
      data: result.recordset[0],
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 3. THÊM DANH MỤC MỚI (ADMIN)
// ==========================================
export const createCategory = async (req, res, next) => {
  try {
    const { tenDanhMuc, duongDan, moTa, hinhAnh, maDanhMucCha, trangThai = 1 } = req.body;

    // 1. Kiểm tra dữ liệu đầu vào bắt buộc
    if (!tenDanhMuc || !tenDanhMuc.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Tên danh mục không được để trống.',
      });
    }

    const cleanName = tenDanhMuc.trim();
    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Tên danh mục phải có tối thiểu 2 ký tự.',
      });
    }

    // Nếu không nhập đường dẫn thì tự sinh từ tên danh mục
    let cleanSlug = duongDan && duongDan.trim() ? toSlug(duongDan.trim()) : toSlug(cleanName);
    if (!cleanSlug) {
      cleanSlug = `danh-muc-${Date.now()}`;
    }

    const pool = await connectDB();

    // 2. Kiểm tra trùng lặp tên danh mục hoặc đường dẫn slug
    const checkDuplicate = await pool
      .request()
      .input('TenDanhMuc', sql.NVarChar(100), cleanName)
      .input('DuongDan', sql.VarChar(150), cleanSlug)
      .query(`
        SELECT MaDanhMuc, TenDanhMuc, DuongDan 
        FROM DanhMuc 
        WHERE TenDanhMuc = @TenDanhMuc OR DuongDan = @DuongDan
      `);

    if (checkDuplicate.recordset.length > 0) {
      const existing = checkDuplicate.recordset[0];
      if (existing.TenDanhMuc.toLowerCase() === cleanName.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: `Tên danh mục "${cleanName}" đã tồn tại trong hệ thống. Vui lòng chọn tên khác.`,
        });
      }
      if (existing.DuongDan.toLowerCase() === cleanSlug.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: `Đường dẫn "${cleanSlug}" đã được sử dụng. Vui lòng chọn đường dẫn khác.`,
        });
      }
    }

    // 3. Thêm mới danh mục vào Database
    const insertResult = await pool
      .request()
      .input('TenDanhMuc', sql.NVarChar(100), cleanName)
      .input('DuongDan', sql.VarChar(150), cleanSlug)
      .input('MoTa', sql.NVarChar(sql.MAX), moTa ? moTa.trim() : null)
      .input('HinhAnh', sql.NVarChar(255), hinhAnh ? hinhAnh.trim() : null)
      .input('MaDanhMucCha', sql.BigInt, maDanhMucCha || null)
      .input('TrangThai', sql.Bit, trangThai === 0 || trangThai === false ? 0 : 1)
      .query(`
        INSERT INTO DanhMuc (TenDanhMuc, DuongDan, MoTa, HinhAnh, MaDanhMucCha, TrangThai)
        OUTPUT 
          INSERTED.MaDanhMuc,
          INSERTED.TenDanhMuc,
          INSERTED.DuongDan,
          INSERTED.MoTa,
          INSERTED.HinhAnh,
          INSERTED.MaDanhMucCha,
          INSERTED.TrangThai,
          INSERTED.NgayTao
        VALUES (@TenDanhMuc, @DuongDan, @MoTa, @HinhAnh, @MaDanhMucCha, @TrangThai);
      `);

    return res.status(201).json({
      success: true,
      message: 'Thêm danh mục mới thành công.',
      data: insertResult.recordset[0],
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. CHỈNH SỬA DANH MỤC (ADMIN)
// ==========================================
export const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenDanhMuc, duongDan, moTa, hinhAnh, maDanhMucCha, trangThai } = req.body;

    if (!tenDanhMuc || !tenDanhMuc.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Tên danh mục không được để trống.',
      });
    }

    const cleanName = tenDanhMuc.trim();
    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Tên danh mục phải có tối thiểu 2 ký tự.',
      });
    }

    let cleanSlug = duongDan && duongDan.trim() ? toSlug(duongDan.trim()) : toSlug(cleanName);

    const pool = await connectDB();

    // 1. Kiểm tra danh mục có tồn tại không
    const checkExist = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, id)
      .query('SELECT MaDanhMuc FROM DanhMuc WHERE MaDanhMuc = @MaDanhMuc');

    if (checkExist.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy danh mục cần chỉnh sửa.',
      });
    }

    // 2. Kiểm tra trùng lặp với danh mục khác
    const checkDuplicate = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, id)
      .input('TenDanhMuc', sql.NVarChar(100), cleanName)
      .input('DuongDan', sql.VarChar(150), cleanSlug)
      .query(`
        SELECT MaDanhMuc, TenDanhMuc, DuongDan 
        FROM DanhMuc 
        WHERE (TenDanhMuc = @TenDanhMuc OR DuongDan = @DuongDan) 
          AND MaDanhMuc != @MaDanhMuc
      `);

    if (checkDuplicate.recordset.length > 0) {
      const existing = checkDuplicate.recordset[0];
      if (existing.TenDanhMuc.toLowerCase() === cleanName.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: `Tên danh mục "${cleanName}" đã trùng với một danh mục khác.`,
        });
      }
      if (existing.DuongDan.toLowerCase() === cleanSlug.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: `Đường dẫn "${cleanSlug}" đã bị trùng với một danh mục khác.`,
        });
      }
    }

    // 3. Thực hiện cập nhật
    const updateResult = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, id)
      .input('TenDanhMuc', sql.NVarChar(100), cleanName)
      .input('DuongDan', sql.VarChar(150), cleanSlug)
      .input('MoTa', sql.NVarChar(sql.MAX), moTa ? moTa.trim() : null)
      .input('HinhAnh', sql.NVarChar(255), hinhAnh ? hinhAnh.trim() : null)
      .input('MaDanhMucCha', sql.BigInt, maDanhMucCha || null)
      .input('TrangThai', sql.Bit, trangThai === 0 || trangThai === false ? 0 : 1)
      .query(`
        UPDATE DanhMuc
        SET 
          TenDanhMuc = @TenDanhMuc,
          DuongDan = @DuongDan,
          MoTa = @MoTa,
          HinhAnh = @HinhAnh,
          MaDanhMucCha = @MaDanhMucCha,
          TrangThai = @TrangThai
        OUTPUT 
          INSERTED.MaDanhMuc,
          INSERTED.TenDanhMuc,
          INSERTED.DuongDan,
          INSERTED.MoTa,
          INSERTED.HinhAnh,
          INSERTED.MaDanhMucCha,
          INSERTED.TrangThai,
          INSERTED.NgayTao
        WHERE MaDanhMuc = @MaDanhMuc;
      `);

    return res.status(200).json({
      success: true,
      message: 'Cập nhật danh mục thành công.',
      data: updateResult.recordset[0],
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 5. XÓA DANH MỤC (ADMIN - CÓ KIỂM TRA RÀNG BUỘC)
// ==========================================
export const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pool = await connectDB();

    // 1. Kiểm tra danh mục có tồn tại không
    const catCheck = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, id)
      .query('SELECT MaDanhMuc, TenDanhMuc FROM DanhMuc WHERE MaDanhMuc = @MaDanhMuc');

    if (catCheck.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy danh mục để xóa.',
      });
    }

    const catName = catCheck.recordset[0].TenDanhMuc;

    // 2. Kiểm tra xem có sản phẩm nào thuộc danh mục này không
    const productCheck = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, id)
      .query('SELECT COUNT(*) AS SoLuongSanPham FROM SanPham WHERE MaDanhMuc = @MaDanhMuc');

    const productCount = productCheck.recordset[0]?.SoLuongSanPham || 0;
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa danh mục "${catName}" vì đang có ${productCount} sản phẩm trực thuộc. Vui lòng chuyển hoặc xóa các sản phẩm này trước!`,
      });
    }

    // 3. Kiểm tra xem có danh mục con nào phụ thuộc không
    const subCatCheck = await pool
      .request()
      .input('MaDanhMucCha', sql.BigInt, id)
      .query('SELECT COUNT(*) AS SoLuongDanhMucCon FROM DanhMuc WHERE MaDanhMucCha = @MaDanhMucCha');

    const subCount = subCatCheck.recordset[0]?.SoLuongDanhMucCon || 0;
    if (subCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa danh mục "${catName}" vì đang có ${subCount} danh mục con phụ thuộc.`,
      });
    }

    // 4. Tiến hành xóa danh mục
    await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, id)
      .query('DELETE FROM DanhMuc WHERE MaDanhMuc = @MaDanhMuc');

    return res.status(200).json({
      success: true,
      message: `Đã xóa danh mục "${catName}" thành công.`,
    });
  } catch (error) {
    next(error);
  }
};
