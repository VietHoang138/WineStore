import { connectDB, sql } from '../config/db.js';

// Lấy danh sách sản phẩm (có hỗ trợ phân trang, lọc theo danh mục, tìm kiếm)
export const getProducts = async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 12 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const pool = await connectDB();
    const request = pool.request();

    let queryCondition = "WHERE sp.TrangThai = N'ACTIVE'";

    if (category) {
      queryCondition += ' AND (dm.DuongDan = @CategorySlug OR sp.MaDanhMuc = @CategoryId)';
      request.input('CategorySlug', sql.VarChar(150), category);
      request.input('CategoryId', sql.BigInt, isNaN(category) ? -1 : parseInt(category, 10));
    }

    if (search) {
      queryCondition += ' AND (sp.TenSanPham LIKE @Search OR sp.ThuongHieu LIKE @Search)';
      request.input('Search', sql.NVarChar(200), `%${search}%`);
    }

    request.input('Offset', sql.Int, offset);
    request.input('Limit', sql.Int, parseInt(limit, 10));

    // Lấy tổng số lượng
    const countQuery = `
      SELECT COUNT(*) as Total
      FROM SanPham sp
      LEFT JOIN DanhMuc dm ON sp.MaDanhMuc = dm.MaDanhMuc
      ${queryCondition}
    `;
    const countResult = await request.query(countQuery);
    const total = countResult.recordset[0].Total;

    // Lấy danh sách kèm ảnh đại diện
    const dataQuery = `
      SELECT 
        sp.MaSanPham,
        sp.TenSanPham,
        sp.DuongDan,
        sp.MaSKU,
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
      ORDER BY sp.NgayTao DESC
      OFFSET @Offset ROWS
      FETCH NEXT @Limit ROWS ONLY
    `;

    const dataResult = await request.query(dataQuery);

    return res.status(200).json({
      success: true,
      data: dataResult.recordset,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Lấy chi tiết sản phẩm theo ID hoặc Slug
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

