import express from 'express';
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { verifyAuth, requireRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public routes (Khách hàng có thể xem danh sách & chi tiết danh mục)
router.get('/', getCategories);
router.get('/:id', getCategoryById);

// Admin routes (Chỉ Quản trị viên mới có quyền Thêm, Sửa, Xóa danh mục)
router.post('/', verifyAuth, requireRoles('ADMIN'), createCategory);
router.put('/:id', verifyAuth, requireRoles('ADMIN'), updateCategory);
router.delete('/:id', verifyAuth, requireRoles('ADMIN'), deleteCategory);

export default router;
