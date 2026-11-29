import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Thử kết nối Database
    await connectDB();
  } catch (err) {
    console.warn('⚠️ Cảnh báo: Chưa thể kết nối tới SQL Server ngay bây giờ. Server vẫn khởi chạy API.');
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
    console.log(`📌 API Health Check: http://localhost:${PORT}/api/health`);
  });
};

startServer();

