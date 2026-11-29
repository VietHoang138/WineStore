import express from 'express';
import { register, login, getProfile, changePassword } from '../controllers/authController.js';
import { verifyAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', verifyAuth, getProfile);
router.put('/change-password', verifyAuth, changePassword);

export default router;
