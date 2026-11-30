import express from 'express';
import {
  getUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  createUser,
} from '../controllers/userController.js';
import { verifyAuth, requireRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// BẮT BUỘC: Tất cả các route quản lý người dùng đều yêu cầu xác thực JWT và quyền ADMIN
router.use(verifyAuth, requireRoles('ADMIN'));

// Lấy danh sách người dùng (tìm kiếm, lọc, phân trang)
router.get('/', getUsers);

// Xem chi tiết người dùng
router.get('/:id', getUserById);

// Tạo tài khoản người dùng mới
router.post('/', createUser);

// Cập nhật thông tin người dùng
router.put('/:id', updateUser);

// Thay đổi trạng thái tài khoản (ACTIVE, INACTIVE, BLOCKED)
router.patch('/:id/status', updateUserStatus);

export default router;
