import express from 'express';
import { getMyOrders, getOrderById } from '../controllers/orderController.js';
import { verifyAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(verifyAuth);

router.get('/my-orders', getMyOrders);
router.get('/:id', getOrderById);

export default router;

