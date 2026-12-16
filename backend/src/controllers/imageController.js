import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Thư mục Images nằm ở gốc dự án: WebsiteBanRuouVang/Images
export const IMAGES_ROOT = path.resolve(__dirname, '../../../Images');

const FOLDER_MAP = {
  categories: 'Categories',
  products: 'Products',
};

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);

// Lấy danh sách file ảnh trong thư mục Images/Categories hoặc Images/Products
export const listImages = (req, res, next) => {
  try {
    const folderKey = (req.params.folder || '').toLowerCase();
    const targetSubfolder = FOLDER_MAP[folderKey];

    if (!targetSubfolder) {
      return res.status(400).json({
        success: false,
        message: 'Thư mục không hợp lệ. Chỉ hỗ trợ "categories" hoặc "products".',
      });
    }

    const dirPath = path.join(IMAGES_ROOT, targetSubfolder);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }

    const files = fs.readdirSync(dirPath);
    const images = files
      .filter((file) => {
        const ext = path.extname(file).toLowerCase();
        return ALLOWED_EXTENSIONS.has(ext);
      })
      .map((file) => ({
        fileName: file,
        path: `Images/${targetSubfolder}/${file}`,
        url: `/Images/${targetSubfolder}/${file}`,
      }));

    return res.status(200).json({
      success: true,
      data: images,
    });
  } catch (error) {
    next(error);
  }
};
