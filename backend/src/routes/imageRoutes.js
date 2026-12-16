import express from 'express';
import { listImages } from '../controllers/imageController.js';

const router = express.Router();

// GET /api/images/categories hoặc /api/images/products
router.get('/:folder', listImages);

export default router;
