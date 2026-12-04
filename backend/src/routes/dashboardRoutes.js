import express from 'express';
import { getDashboardStats } from '../controllers/dashboardController.js';
import { verifyAuth, requireRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Chỉ Quản trị viên (ADMIN) mới có quyền truy cập API thống kê Dashboard
router.use(verifyAuth, requireRoles('ADMIN'));

router.get('/stats', getDashboardStats);

export default router;
