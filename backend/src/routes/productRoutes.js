import express from 'express';
import {
  getProducts,
  getProductByIdOrSlug,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { verifyAuth, requireRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public routes (Xem danh sách, tìm kiếm, lọc, phân trang & chi tiết sản phẩm)
router.get('/', getProducts);
router.get('/:idOrSlug', getProductByIdOrSlug);

// Admin routes (Thêm, chỉnh sửa, xóa sản phẩm)
router.post('/', verifyAuth, requireRoles('ADMIN'), createProduct);
router.put('/:id', verifyAuth, requireRoles('ADMIN'), updateProduct);
router.delete('/:id', verifyAuth, requireRoles('ADMIN'), deleteProduct);

export default router;
