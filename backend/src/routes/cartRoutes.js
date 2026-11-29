import express from 'express';
import { getCart, addToCart, updateCartItem } from '../controllers/cartController.js';
import { verifyAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Tất cả các route giỏ hàng đều yêu cầu xác thực JWT
router.use(verifyAuth);

router.get('/', getCart);
router.post('/add', addToCart);
router.put('/items/:itemId', updateCartItem);

export default router;

