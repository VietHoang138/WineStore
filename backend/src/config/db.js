import sql from 'mssql';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Đảm bảo luôn tìm đúng file .env nằm ở thư mục backend
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Xử lý trường hợp Server có chứa Named Instance (ví dụ: localhost\\MSSQLSERVER01 hoặc VIETHOANG\\MSSQLSERVER01)
const rawServer = process.env.DB_SERVER || 'localhost';
let serverHost = rawServer;
let instanceName = process.env.DB_INSTANCE || undefined;

if (rawServer.includes('\\')) {
  const parts = rawServer.split('\\');
  serverHost = parts[0] || 'localhost';
  instanceName = parts[1];
}

const dbConfig = {
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '123456',
  server: serverHost,
  database: process.env.DB_NAME || 'WineStoreDB',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
    enableArithAbort: true,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

// Nếu có instanceName thì gán vào options và KHÔNG truyền port để driver tự phân giải dynamic port
if (instanceName) {
  dbConfig.options.instanceName = instanceName;
} else if (process.env.DB_PORT) {
  dbConfig.port = parseInt(process.env.DB_PORT, 10);
}

let poolPromise = null;

export const connectDB = async () => {
  if (!poolPromise) {
    try {
      poolPromise = await sql.connect(dbConfig);
      console.log('✅ Connected to SQL Server (WineStoreDB) successfully!');
      return poolPromise;
    } catch (error) {
      console.error('❌ SQL Server connection error:', error.message);
      throw error;
    }
  }
  return poolPromise;
};

export { sql };
export default poolPromise;

