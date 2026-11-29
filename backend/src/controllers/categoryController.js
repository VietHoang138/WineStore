import { connectDB, sql } from '../config/db.js';

// Lấy danh sách tất cả danh mục
export const getCategories = async (req, res, next) => {
  try {
    const pool = await connectDB();
    const result = await pool.request().query(`
      SELECT MaDanhMuc, TenDanhMuc, DuongDan, MoTa, HinhAnh, MaDanhMucCha, TrangThai
      FROM DanhMuc
      WHERE TrangThai = 1
      ORDER BY MaDanhMuc ASC
    `);

    return res.status(200).json({
      success: true,
      data: result.recordset,
    });
  } catch (error) {
    next(error);
  }
};

