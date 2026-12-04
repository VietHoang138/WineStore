import { connectDB, sql } from '../config/db.js';
import { toSlug } from './categoryController.js';

const ALLOWED_STATUSES = ['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'];

// ==========================================
// 1. LẤY DANH SÁCH SẢN PHẨM (TÌM KIẾM, LỌC DANH MỤC, KHOẢNG GIÁ, PHÂN TRANG)
// ==========================================
export const getProducts = async (req, res, next) => {
  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      status,
      all,
      page = 1,
      limit = 12,
      sortBy = 'NgayTao',
      order = 'DESC',
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.max(1, Math.min(100, parseInt(limit, 10) || 12));
    const offset = (pageNumber - 1) * pageSize;

    const pool = await connectDB();
    const request = pool.request();

    let queryCondition = 'WHERE 1=1';

    // Mặc định public chỉ lấy ACTIVE; Admin truyền all=true sẽ lấy tất cả hoặc lọc theo status
    if (all !== 'true') {
      queryCondition += " AND sp.TrangThai = N'ACTIVE'";
    } else if (status && ALLOWED_STATUSES.includes(status.trim().toUpperCase())) {
      queryCondition += ' AND sp.TrangThai = @Status';
      request.input('Status', sql.NVarChar(20), status.trim().toUpperCase());
    }

    if (category) {
      queryCondition += ' AND (dm.DuongDan = @CategorySlug OR sp.MaDanhMuc = @CategoryId)';
      request.input('CategorySlug', sql.VarChar(150), category);
      request.input('CategoryId', sql.BigInt, isNaN(category) ? -1 : parseInt(category, 10));
    }

    if (search && search.trim()) {
      queryCondition +=
        ' AND (sp.TenSanPham LIKE @Search OR sp.ThuongHieu LIKE @Search OR sp.MaSKU LIKE @Search)';
      request.input('Search', sql.NVarChar(200), `%${search.trim()}%`);
    }

    if (minPrice !== undefined && minPrice !== '' && !isNaN(minPrice)) {
      queryCondition += ' AND sp.Gia >= @MinPrice';
      request.input('MinPrice', sql.Decimal(12, 2), parseFloat(minPrice));
    }

    if (maxPrice !== undefined && maxPrice !== '' && !isNaN(maxPrice)) {
      queryCondition += ' AND sp.Gia <= @MaxPrice';
      request.input('MaxPrice', sql.Decimal(12, 2), parseFloat(maxPrice));
    }

    request.input('Offset', sql.Int, offset);
    request.input('Limit', sql.Int, pageSize);

    // Đếm tổng số bản ghi
    const countQuery = `
      SELECT COUNT(*) AS Total
      FROM SanPham sp
      LEFT JOIN DanhMuc dm ON sp.MaDanhMuc = dm.MaDanhMuc
      ${queryCondition}
    `;
    const countResult = await request.query(countQuery);
    const total = countResult.recordset[0]?.Total || 0;

    // Sắp xếp an toàn
    const allowedSortFields = ['MaSanPham', 'TenSanPham', 'Gia', 'SoLuongTon', 'NgayTao'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? `sp.${sortBy}` : 'sp.NgayTao';
    const safeOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Lấy danh sách kèm ảnh đại diện & danh mục
    const dataQuery = `
      SELECT 
        sp.MaSanPham,
        sp.MaDanhMuc,
        sp.TenSanPham,
        sp.DuongDan,
        sp.MaSKU,
        sp.MoTa,
        sp.Gia,
        sp.GiaGoc,
        sp.SoLuongTon,
        sp.DungTich,
        sp.NongDoCon,
        sp.XuatXu,
        sp.GiongNho,
        sp.NamSanXuat,
        sp.ThuongHieu,
        sp.TrangThai,
        sp.NgayTao,
        sp.NgayCapNhat,
        dm.TenDanhMuc,
        dm.DuongDan AS DuongDanDanhMuc,
        img.DuongDanAnh AS AnhDaiDien
      FROM SanPham sp
      LEFT JOIN DanhMuc dm ON sp.MaDanhMuc = dm.MaDanhMuc
      OUTER APPLY (
        SELECT TOP 1 DuongDanAnh 
        FROM HinhAnhSanPham 
        WHERE MaSanPham = sp.MaSanPham 
        ORDER BY LaAnhDaiDien DESC, ThuTuHienThi ASC
      ) img
      ${queryCondition}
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
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 2. LẤY CHI TIẾT SẢN PHẨM THEO ID HOẶC SLUG
// ==========================================
export const getProductByIdOrSlug = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const pool = await connectDB();
    const request = pool.request();

    const isId = !isNaN(idOrSlug);
    let condition = 'sp.DuongDan = @Param';
    if (isId) {
      condition = 'sp.MaSanPham = @ParamId OR sp.DuongDan = @Param';
      request.input('ParamId', sql.BigInt, parseInt(idOrSlug, 10));
    }
    request.input('Param', sql.VarChar(220), idOrSlug);

    const productQuery = `
      SELECT 
        sp.*,
        dm.TenDanhMuc,
        dm.DuongDan AS DuongDanDanhMuc
      FROM SanPham sp
      LEFT JOIN DanhMuc dm ON sp.MaDanhMuc = dm.MaDanhMuc
      WHERE ${condition}
    `;

    const productResult = await request.query(productQuery);
    if (productResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm.',
      });
    }

    const product = productResult.recordset[0];

    // Lấy danh sách ảnh của sản phẩm
    const imagesResult = await pool
      .request()
      .input('MaSanPham', sql.BigInt, product.MaSanPham)
      .query(`
        SELECT MaHinhAnh, DuongDanAnh, LaAnhDaiDien, ThuTuHienThi
        FROM HinhAnhSanPham
        WHERE MaSanPham = @MaSanPham
        ORDER BY LaAnhDaiDien DESC, ThuTuHienThi ASC
      `);

    product.images = imagesResult.recordset;

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// Hàm kiểm tra dữ liệu đầu vào chung cho Thêm / Sửa sản phẩm
const validateProductInput = (body) => {
  const {
    maDanhMuc,
    tenSanPham,
    maSKU,
    gia,
    giaGoc,
    soLuongTon,
    nongDoCon,
    namSanXuat,
    trangThai,
  } = body;

  if (!tenSanPham || !tenSanPham.trim()) {
    return 'Tên sản phẩm không được để trống.';
  }
  if (tenSanPham.trim().length < 2) {
    return 'Tên sản phẩm phải có tối thiểu 2 ký tự.';
  }
  if (!maDanhMuc || isNaN(maDanhMuc)) {
    return 'Vui lòng chọn danh mục hợp lệ cho sản phẩm.';
  }
  if (!maSKU || !maSKU.trim()) {
    return 'Mã SKU sản phẩm không được để trống.';
  }
  if (gia === undefined || gia === null || gia === '' || isNaN(gia) || Number(gia) < 0) {
    return 'Giá bán phải là số lớn hơn hoặc bằng 0.';
  }
  if (giaGoc !== undefined && giaGoc !== null && giaGoc !== '') {
    if (isNaN(giaGoc) || Number(giaGoc) < Number(gia)) {
      return 'Giá gốc phải lớn hơn hoặc bằng giá bán hiện tại.';
    }
  }
  if (soLuongTon !== undefined && soLuongTon !== null && soLuongTon !== '') {
    if (isNaN(soLuongTon) || parseInt(soLuongTon, 10) < 0) {
      return 'Số lượng tồn kho phải lớn hơn hoặc bằng 0.';
    }
  }
  if (nongDoCon !== undefined && nongDoCon !== null && nongDoCon !== '') {
    const abv = Number(nongDoCon);
    if (isNaN(abv) || abv < 0 || abv > 100) {
      return 'Nồng độ cồn phải nằm trong khoảng từ 0 đến 100 (%).';
    }
  }
  if (namSanXuat !== undefined && namSanXuat !== null && namSanXuat !== '') {
    const year = parseInt(namSanXuat, 10);
    if (isNaN(year) || year < 1900 || year > 2100) {
      return 'Năm sản xuất phải nằm trong khoảng từ 1900 đến 2100.';
    }
  }
  if (trangThai && !ALLOWED_STATUSES.includes(trangThai.trim().toUpperCase())) {
    return 'Trạng thái sản phẩm không hợp lệ (ACTIVE, INACTIVE, OUT_OF_STOCK).';
  }
  return null;
};

// ==========================================
// 3. THÊM SẢN PHẨM MỚI (ADMIN)
// ==========================================
export const createProduct = async (req, res, next) => {
  try {
    const validationError = validateProductInput(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      maDanhMuc,
      tenSanPham,
      duongDan,
      maSKU,
      moTa,
      gia,
      giaGoc,
      soLuongTon = 0,
      dungTich,
      nongDoCon,
      xuatXu,
      giongNho,
      namSanXuat,
      thuongHieu,
      trangThai = 'ACTIVE',
      anhDaiDien,
    } = req.body;

    const cleanName = tenSanPham.trim();
    const cleanSKU = maSKU.trim().toUpperCase();
    let cleanSlug = duongDan && duongDan.trim() ? toSlug(duongDan.trim()) : toSlug(cleanName);
    if (!cleanSlug) cleanSlug = `san-pham-${Date.now()}`;

    const cleanStatus = trangThai.trim().toUpperCase();
    const pool = await connectDB();

    // 1. Kiểm tra danh mục liên kết có tồn tại không
    const catCheck = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, parseInt(maDanhMuc, 10))
      .query('SELECT MaDanhMuc FROM DanhMuc WHERE MaDanhMuc = @MaDanhMuc');

    if (catCheck.recordset.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Danh mục được chọn không tồn tại trong hệ thống.',
      });
    }

    // 2. Kiểm tra trùng lặp MaSKU hoặc DuongDan
    const dupCheck = await pool
      .request()
      .input('MaSKU', sql.VarChar(50), cleanSKU)
      .input('DuongDan', sql.VarChar(220), cleanSlug)
      .query('SELECT MaSKU, DuongDan FROM SanPham WHERE MaSKU = @MaSKU OR DuongDan = @DuongDan');

    if (dupCheck.recordset.length > 0) {
      const dup = dupCheck.recordset[0];
      if (dup.MaSKU.toUpperCase() === cleanSKU) {
        return res.status(409).json({
          success: false,
          message: `Mã SKU "${cleanSKU}" đã tồn tại. Vui lòng nhập mã SKU khác.`,
        });
      }
      return res.status(409).json({
        success: false,
        message: `Đường dẫn "${cleanSlug}" đã tồn tại. Vui lòng chọn đường dẫn khác.`,
      });
    }

    // 3. Thêm mới sản phẩm vào bảng SanPham
    const insertResult = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, parseInt(maDanhMuc, 10))
      .input('TenSanPham', sql.NVarChar(200), cleanName)
      .input('DuongDan', sql.VarChar(220), cleanSlug)
      .input('MaSKU', sql.VarChar(50), cleanSKU)
      .input('MoTa', sql.NVarChar(sql.MAX), moTa ? moTa.trim() : null)
      .input('Gia', sql.Decimal(12, 2), Number(gia))
      .input('GiaGoc', sql.Decimal(12, 2), giaGoc !== '' && giaGoc != null ? Number(giaGoc) : null)
      .input('SoLuongTon', sql.Int, parseInt(soLuongTon, 10) || 0)
      .input('DungTich', sql.NVarChar(30), dungTich ? dungTich.trim() : null)
      .input('NongDoCon', sql.Decimal(4, 2), nongDoCon !== '' && nongDoCon != null ? Number(nongDoCon) : null)
      .input('XuatXu', sql.NVarChar(100), xuatXu ? xuatXu.trim() : null)
      .input('GiongNho', sql.NVarChar(150), giongNho ? giongNho.trim() : null)
      .input('NamSanXuat', sql.SmallInt, namSanXuat !== '' && namSanXuat != null ? parseInt(namSanXuat, 10) : null)
      .input('ThuongHieu', sql.NVarChar(100), thuongHieu ? thuongHieu.trim() : null)
      .input('TrangThai', sql.NVarChar(20), cleanStatus)
      .query(`
        INSERT INTO SanPham (
          MaDanhMuc, TenSanPham, DuongDan, MaSKU, MoTa, Gia, GiaGoc,
          SoLuongTon, DungTich, NongDoCon, XuatXu, GiongNho, NamSanXuat, ThuongHieu, TrangThai
        )
        OUTPUT INSERTED.*
        VALUES (
          @MaDanhMuc, @TenSanPham, @DuongDan, @MaSKU, @MoTa, @Gia, @GiaGoc,
          @SoLuongTon, @DungTich, @NongDoCon, @XuatXu, @GiongNho, @NamSanXuat, @ThuongHieu, @TrangThai
        );
      `);

    const newProduct = insertResult.recordset[0];

    // 4. Lưu ảnh đại diện nếu có
    if (anhDaiDien && anhDaiDien.trim()) {
      await pool
        .request()
        .input('MaSanPham', sql.BigInt, newProduct.MaSanPham)
        .input('DuongDanAnh', sql.NVarChar(255), anhDaiDien.trim())
        .query(`
          INSERT INTO HinhAnhSanPham (MaSanPham, DuongDanAnh, LaAnhDaiDien, ThuTuHienThi)
          VALUES (@MaSanPham, @DuongDanAnh, 1, 1);
        `);
      newProduct.AnhDaiDien = anhDaiDien.trim();
    }

    return res.status(201).json({
      success: true,
      message: 'Thêm sản phẩm mới thành công.',
      data: newProduct,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 4. CHỈNH SỬA SẢN PHẨM (ADMIN)
// ==========================================
export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validationError = validateProductInput(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      maDanhMuc,
      tenSanPham,
      duongDan,
      maSKU,
      moTa,
      gia,
      giaGoc,
      soLuongTon = 0,
      dungTich,
      nongDoCon,
      xuatXu,
      giongNho,
      namSanXuat,
      thuongHieu,
      trangThai = 'ACTIVE',
      anhDaiDien,
    } = req.body;

    const cleanName = tenSanPham.trim();
    const cleanSKU = maSKU.trim().toUpperCase();
    let cleanSlug = duongDan && duongDan.trim() ? toSlug(duongDan.trim()) : toSlug(cleanName);
    if (!cleanSlug) cleanSlug = `san-pham-${id}`;
    const cleanStatus = trangThai.trim().toUpperCase();

    const pool = await connectDB();

    // 1. Kiểm tra sản phẩm tồn tại
    const existCheck = await pool
      .request()
      .input('MaSanPham', sql.BigInt, id)
      .query('SELECT MaSanPham FROM SanPham WHERE MaSanPham = @MaSanPham');

    if (existCheck.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm cần chỉnh sửa.',
      });
    }

    // 2. Kiểm tra danh mục liên kết
    const catCheck = await pool
      .request()
      .input('MaDanhMuc', sql.BigInt, parseInt(maDanhMuc, 10))
      .query('SELECT MaDanhMuc FROM DanhMuc WHERE MaDanhMuc = @MaDanhMuc');

    if (catCheck.recordset.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Danh mục được chọn không tồn tại trong hệ thống.',
      });
    }

    // 3. Kiểm tra trùng lặp MaSKU hoặc DuongDan với sản phẩm khác
    const dupCheck = await pool
      .request()
      .input('MaSanPham', sql.BigInt, id)
      .input('MaSKU', sql.VarChar(50), cleanSKU)
      .input('DuongDan', sql.VarChar(220), cleanSlug)
      .query(`
        SELECT MaSKU, DuongDan 
        FROM SanPham 
        WHERE (MaSKU = @MaSKU OR DuongDan = @DuongDan) AND MaSanPham != @MaSanPham
      `);

    if (dupCheck.recordset.length > 0) {
      const dup = dupCheck.recordset[0];
      if (dup.MaSKU.toUpperCase() === cleanSKU) {
        return res.status(409).json({
          success: false,
          message: `Mã SKU "${cleanSKU}" đã thuộc về một sản phẩm khác.`,
        });
      }
      return res.status(409).json({
        success: false,
        message: `Đường dẫn "${cleanSlug}" đã thuộc về một sản phẩm khác.`,
      });
    }

    // 4. Cập nhật sản phẩm
    const updateResult = await pool
      .request()
      .input('MaSanPham', sql.BigInt, id)
      .input('MaDanhMuc', sql.BigInt, parseInt(maDanhMuc, 10))
      .input('TenSanPham', sql.NVarChar(200), cleanName)
      .input('DuongDan', sql.VarChar(220), cleanSlug)
      .input('MaSKU', sql.VarChar(50), cleanSKU)
      .input('MoTa', sql.NVarChar(sql.MAX), moTa ? moTa.trim() : null)
      .input('Gia', sql.Decimal(12, 2), Number(gia))
      .input('GiaGoc', sql.Decimal(12, 2), giaGoc !== '' && giaGoc != null ? Number(giaGoc) : null)
      .input('SoLuongTon', sql.Int, parseInt(soLuongTon, 10) || 0)
      .input('DungTich', sql.NVarChar(30), dungTich ? dungTich.trim() : null)
      .input('NongDoCon', sql.Decimal(4, 2), nongDoCon !== '' && nongDoCon != null ? Number(nongDoCon) : null)
      .input('XuatXu', sql.NVarChar(100), xuatXu ? xuatXu.trim() : null)
      .input('GiongNho', sql.NVarChar(150), giongNho ? giongNho.trim() : null)
      .input('NamSanXuat', sql.SmallInt, namSanXuat !== '' && namSanXuat != null ? parseInt(namSanXuat, 10) : null)
      .input('ThuongHieu', sql.NVarChar(100), thuongHieu ? thuongHieu.trim() : null)
      .input('TrangThai', sql.NVarChar(20), cleanStatus)
      .query(`
        UPDATE SanPham
        SET 
          MaDanhMuc = @MaDanhMuc,
          TenSanPham = @TenSanPham,
          DuongDan = @DuongDan,
          MaSKU = @MaSKU,
          MoTa = @MoTa,
          Gia = @Gia,
          GiaGoc = @GiaGoc,
          SoLuongTon = @SoLuongTon,
          DungTich = @DungTich,
          NongDoCon = @NongDoCon,
          XuatXu = @XuatXu,
          GiongNho = @GiongNho,
          NamSanXuat = @NamSanXuat,
          ThuongHieu = @ThuongHieu,
          TrangThai = @TrangThai,
          NgayCapNhat = SYSDATETIME()
        OUTPUT INSERTED.*
        WHERE MaSanPham = @MaSanPham;
      `);

    const updatedProduct = updateResult.recordset[0];

    // 5. Cập nhật hoặc thêm mới ảnh đại diện nếu có truyền anhDaiDien
    if (anhDaiDien !== undefined) {
      const cleanImg = anhDaiDien ? anhDaiDien.trim() : '';
      const existingImg = await pool
        .request()
        .input('MaSanPham', sql.BigInt, id)
        .query('SELECT MaHinhAnh FROM HinhAnhSanPham WHERE MaSanPham = @MaSanPham AND LaAnhDaiDien = 1');

      if (cleanImg) {
        if (existingImg.recordset.length > 0) {
          await pool
            .request()
            .input('MaHinhAnh', sql.BigInt, existingImg.recordset[0].MaHinhAnh)
            .input('DuongDanAnh', sql.NVarChar(255), cleanImg)
            .query('UPDATE HinhAnhSanPham SET DuongDanAnh = @DuongDanAnh WHERE MaHinhAnh = @MaHinhAnh');
        } else {
          await pool
            .request()
            .input('MaSanPham', sql.BigInt, id)
            .input('DuongDanAnh', sql.NVarChar(255), cleanImg)
            .query(`
              INSERT INTO HinhAnhSanPham (MaSanPham, DuongDanAnh, LaAnhDaiDien, ThuTuHienThi)
              VALUES (@MaSanPham, @DuongDanAnh, 1, 1);
            `);
        }
        updatedProduct.AnhDaiDien = cleanImg;
      } else if (existingImg.recordset.length > 0) {
        await pool
          .request()
          .input('MaHinhAnh', sql.BigInt, existingImg.recordset[0].MaHinhAnh)
          .query('DELETE FROM HinhAnhSanPham WHERE MaHinhAnh = @MaHinhAnh');
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Cập nhật sản phẩm thành công.',
      data: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// 5. XÓA SẢN PHẨM (ADMIN - KIỂM TRA RÀNG BUỘC ĐƠN HÀNG)
// ==========================================
export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pool = await connectDB();

    const prodCheck = await pool
      .request()
      .input('MaSanPham', sql.BigInt, id)
      .query('SELECT MaSanPham, TenSanPham FROM SanPham WHERE MaSanPham = @MaSanPham');

    if (prodCheck.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm để xóa.',
      });
    }

    const productName = prodCheck.recordset[0].TenSanPham;

    // Kiểm tra sản phẩm đã từng nằm trong đơn hàng chưa
    const orderCheck = await pool
      .request()
      .input('MaSanPham', sql.BigInt, id)
      .query('SELECT COUNT(*) AS Total FROM ChiTietDonHang WHERE MaSanPham = @MaSanPham');

    if ((orderCheck.recordset[0]?.Total || 0) > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể xóa sản phẩm "${productName}" vì đã có lịch sử đơn hàng. Bạn nên chuyển trạng thái sản phẩm sang "Ngừng bán (INACTIVE)".`,
      });
    }

    // Xóa các mục giỏ hàng & giao dịch kho liên quan (nếu có) trước khi xóa sản phẩm
    await pool
      .request()
      .input('MaSanPham', sql.BigInt, id)
      .query(`
        DELETE FROM ChiTietGioHang WHERE MaSanPham = @MaSanPham;
        DELETE FROM GiaoDichKho WHERE MaSanPham = @MaSanPham;
        DELETE FROM SanPham WHERE MaSanPham = @MaSanPham;
      `);

    return res.status(200).json({
      success: true,
      message: `Đã xóa sản phẩm "${productName}" khỏi hệ thống.`,
    });
  } catch (error) {
    next(error);
  }
};
