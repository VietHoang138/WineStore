import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import routes from './routes/index.js';
import { IMAGES_ROOT } from './controllers/imageController.js';
import { notFoundHandler, errorHandler } from './middlewares/errorMiddleware.js';

const app = express();

// Middlewares
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Phục vụ file ảnh tĩnh từ thư mục Images/ (Categories & Products)
app.use('/Images', express.static(IMAGES_ROOT));

// API Routes
app.use('/api', routes);

// Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

