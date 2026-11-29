import express from 'express';
import {
  getAllRoles,
  getUsersWithRoles,
  updateUserRole,
  checkAdminPermission,
} from '../controllers/roleController.js';
import { verifyAuth, requireRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// BẮT BUỘC: Tất cả các route quản lý vai trò và phân quyền đều yêu cầu xác thực JWT và quyền ADMIN
router.use(verifyAuth, requireRoles('ADMIN'));

// Lấy danh sách tất cả các vai trò
router.get('/', getAllRoles);

// Kiểm tra quyền Admin
router.get('/check-admin', checkAdminPermission);

// Lấy danh sách người dùng kèm vai trò
router.get('/users', getUsersWithRoles);

// Cập nhật/gán vai trò cho người dùng
router.put('/users/:id', updateUserRole);

export default router;
