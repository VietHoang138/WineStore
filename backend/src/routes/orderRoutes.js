import express from 'express';
import { getMyOrders, getOrderById, createOrder } from '../controllers/orderController.js';
import { verifyAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(verifyAuth);

router.get('/my-orders', getMyOrders);
router.post('/', createOrder);
router.get('/:id', getOrderById);

export default router;
