import express from 'express';
import {
  getMyOrders,
  getOrderById,
  createOrder,
  cancelMyOrder,
  getAllOrdersAdmin,
  getOrderByIdAdmin,
  updateOrderStatusAdmin,
} from '../controllers/orderController.js';
import { verifyAuth, requireRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(verifyAuth);

// Admin routes (đặt trước /:id để tránh xung đột param)
router.get('/admin/all', requireRoles('ADMIN'), getAllOrdersAdmin);
router.get('/admin/:id', requireRoles('ADMIN'), getOrderByIdAdmin);
router.patch('/admin/:id/status', requireRoles('ADMIN'), updateOrderStatusAdmin);

// User routes
router.get('/my-orders', getMyOrders);
router.post('/', createOrder);
router.get('/:id', getOrderById);
router.patch('/:id/cancel', cancelMyOrder);

export default router;
