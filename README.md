# Website Bán Rượu Vang (Wine Store E-commerce)

Dự án website kinh doanh rượu vang trực tuyến được xây dựng theo kiến trúc full-stack hiện đại:
- **Backend:** Node.js + Express.js (RESTful API, SQL Server pool)
- **Frontend:** ReactJS + Vite + React Router DOM
- **Authentication:** JSON Web Token (JWT) + bcryptjs
- **Database:** Microsoft SQL Server (`dbQuanLyBanRuouVang.sql`)

---
- Ưu tiên làm
1. Các chức năng đã triển khai
1.1. Chức năng đăng ký, đăng nhập và xác thực
- Đăng ký tài khoản: Nhập họ tên, email, mật khẩu và kiểm tra dữ liệu đầu vào.
- Kiểm tra tài khoản: Kiểm tra email đã tồn tại trong hệ thống hay chưa.
- Mã hóa mật khẩu: Sử dụng BCrypt để mã hóa mật khẩu trước khi lưu vào SQL Server.
- Đăng nhập: Xác thực email và mật khẩu của người dùng.
- Xác thực JWT: Tạo Access Token sau khi đăng nhập thành công.
- Đăng xuất: Xóa trạng thái đăng nhập và thông tin xác thực ở phía Frontend.
- Bảo vệ API: Kiểm tra JWT trước khi cho phép truy cập các API cần xác thực.
1.2. Chức năng phân quyền người dùng
- Quản lý vai trò: Phân chia tài khoản thành Admin và User.
- Phân quyền Admin: Cho phép Admin truy cập các chức năng quản trị.
- Phân quyền User: Giới hạn quyền truy cập vào các chức năng quản trị.
- Kiểm tra quyền truy cập: Sử dụng Middleware để xác định quyền trước khi thực hiện API.
- Bảo vệ trang quản trị: Sử dụng Protected Routes để ngăn người dùng không đủ quyền truy cập.
1.3. Chức năng quản lý người dùng
- Xem danh sách người dùng: Hiển thị danh sách tài khoản trong hệ thống.
- Tìm kiếm người dùng: Tìm kiếm tài khoản theo thông tin được hỗ trợ.
- Xem chi tiết người dùng: Hiển thị thông tin của từng tài khoản.
- Cập nhật người dùng: Chỉnh sửa thông tin tài khoản.
- Quản lý trạng thái tài khoản: Thay đổi trạng thái hoạt động của tài khoản.
1.4. Chức năng quản lý danh mục sản phẩm
- Xem danh sách danh mục: Hiển thị các danh mục sản phẩm.
- Thêm danh mục: Tạo danh mục mới.
- Chỉnh sửa danh mục: Cập nhật tên và mô tả danh mục.
- Xóa danh mục: Thực hiện thao tác xóa danh mục.
- Kiểm tra dữ liệu: Kiểm tra thông tin nhập vào và tên danh mục trùng lặp.
1.5. Chức năng quản lý sản phẩm
- Xem danh sách sản phẩm: Hiển thị các sản phẩm từ cơ sở dữ liệu.
- Xem chi tiết sản phẩm: Hiển thị tên, giá, mô tả, danh mục và hình ảnh.
- Thêm sản phẩm: Nhập thông tin sản phẩm mới.
- Chỉnh sửa sản phẩm: Cập nhật thông tin sản phẩm.
- Xóa sản phẩm: Xóa sản phẩm khỏi hệ thống.
- Tìm kiếm sản phẩm: Tìm kiếm theo tên sản phẩm.
- Lọc sản phẩm: Lọc theo danh mục và khoảng giá.
- Phân trang: Chia danh sách sản phẩm thành nhiều trang.
- Kiểm tra dữ liệu: Kiểm tra thông tin bắt buộc và danh mục liên kết.
1.6. Chức năng thống kê Dashboard Admin
- Thống kê người dùng: Đếm tổng số tài khoản.
- Thống kê danh mục: Đếm tổng số danh mục sản phẩm.
- Thống kê sản phẩm: Đếm tổng số sản phẩm.
- Thống kê theo danh mục: Tổng hợp số lượng sản phẩm thuộc từng danh mục.
- Thống kê theo thời gian: Truy vấn dữ liệu theo các mốc thời gian.
- Hiển thị biểu đồ: Trình bày số liệu thống kê trên giao diện Dashboard.
1.7. Chức năng giao diện người dùng
- Giao diện trang chủ: Xây dựng bố cục giới thiệu và hiển thị sản phẩm.
- Giao diện danh sách sản phẩm: Hiển thị thông tin sản phẩm.
- Giao diện chi tiết sản phẩm: Trình bày thông tin chi tiết của từng sản phẩm.
- Giao diện tìm kiếm: Hỗ trợ tìm kiếm và lọc sản phẩm.
- Giao diện đăng ký, đăng nhập: Xây dựng các biểu mẫu xác thực tài khoản.
- Giao diện quản trị: Xây dựng các trang quản lý dành cho Admin.
- Responsive: Điều chỉnh giao diện phù hợp với máy tính và điện thoại.
- Thông báo hệ thống: Hiển thị thông báo thành công, thất bại và trạng thái xử lý.
2. Các chức năng kỹ thuật và hệ thống
Ngoài chức năng nghiệp vụ, dự án đã triển khai một số thành phần kỹ thuật quan trọng.
Thành phần	Nội dung đã thực hiện
Backend	Node.js, Express.js
Frontend	ReactJS, Vite
Database	Microsoft SQL Server
API	Thiết kế và xây dựng REST API
Authentication	JWT
Mã hóa mật khẩu	BCrypt
Kết nối API	Axios
Điều hướng	React Router
Quản lý trạng thái	React Hooks, Context API
Middleware	Xác thực và phân quyền
Kiểm thử API	Postman
Quản lý mã nguồn	Git, GitHub
Kiểm tra Database	SQL Server Management Studio

## 📁 Cấu Trúc Thư Mục Dự Án

```
WebsiteBanRuouVang/
├── backend/                         # Node.js + Express.js API
│   ├── src/
│   │   ├── config/                  # Cấu hình kết nối SQL Server
│   │   │   └── db.js
│   │   ├── controllers/             # Logic điều hướng và xử lý dữ liệu
│   │   │   ├── authController.js    # Đăng ký, đăng nhập JWT, lấy thông tin cá nhân
│   │   │   ├── productController.js # Lấy danh sách, chi tiết rượu vang
│   │   │   ├── categoryController.js# Lấy danh mục rượu
│   │   │   ├── cartController.js    # Giỏ hàng cá nhân hóa theo user
│   │   │   └── orderController.js   # Đơn hàng và chi tiết đơn hàng
│   │   ├── middlewares/             # Xác thực JWT & phân quyền vai trò (Role)
│   │   │   ├── authMiddleware.js
│   │   │   └── errorMiddleware.js
│   │   ├── routes/                  # Định tuyến các API endpoints
│   │   │   ├── authRoutes.js
│   │   │   ├── productRoutes.js
│   │   │   ├── categoryRoutes.js
│   │   │   ├── cartRoutes.js
│   │   │   ├── orderRoutes.js
│   │   │   └── index.js
│   │   ├── utils/                   # Hàm tiện ích (tạo/giải mã JWT)
│   │   │   └── jwtHelper.js
│   │   ├── app.js                   # Cấu hình Express, CORS, logging
│   │   └── server.js                # Khởi chạy server & lắng nghe port
│   ├── .env.example                 # Biến môi trường mẫu
│   ├── .gitignore
│   └── package.json
│
├── frontend/                        # ReactJS + Vite Web App
│   ├── src/
│   │   ├── api/
│   │   │   └── axiosClient.js       # Cấu hình Axios & tự động gán Bearer Token
│   │   ├── components/
│   │   │   ├── common/              # Header, Footer, Navbar
│   │   │   └── guards/              # ProtectedRoute bảo vệ trang yêu cầu đăng nhập
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx      # Quản lý State người dùng, Token, Login, Logout
│   │   ├── hooks/
│   │   │   └── useAuth.js           # Custom hook truy cập AuthContext nhanh
│   │   ├── pages/                   # Các trang giao diện
│   │   │   ├── HomePage.jsx         # Trang chủ giới thiệu & danh mục nổi bật
│   │   │   ├── LoginPage.jsx        # Đăng nhập JWT
│   │   │   ├── RegisterPage.jsx     # Đăng ký tài khoản
│   │   │   ├── ProductListPage.jsx  # Danh sách rượu vang, phân trang, lọc
│   │   │   ├── ProductDetailPage.jsx# Xem chi tiết nồng độ, dung tích, xuất xứ
│   │   │   ├── CartPage.jsx         # Giỏ hàng & số lượng sản phẩm
│   │   │   ├── CheckoutPage.jsx     # Đặt hàng và thanh toán
│   │   │   └── NotFoundPage.jsx     # Trang 404
│   │   ├── routes/
│   │   │   └── AppRoutes.jsx        # Quản lý routing ứng dụng
│   │   ├── services/                # Tầng gọi API Backend
│   │   │   ├── authService.js
│   │   │   ├── productService.js
│   │   │   └── cartService.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css                # Giao diện tông màu vang Bordeaux quý phái
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
└── dbQuanLyBanRuouVang.sql          # File kịch bản tạo CSDL & dữ liệu mẫu
```

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Dự Án

### 1. Chuẩn Bị Database
1. Mở **SQL Server Management Studio (SSMS)** hoặc Azure Data Studio.
2. Mở file `dbQuanLyBanRuouVang.sql` và bấm **Execute** để tạo CSDL `WineStoreDB` cùng các bảng và dữ liệu mẫu.

### 2. Cài Đặt & Chạy Backend
```bash
# Di chuyển vào thư mục backend
cd backend

# Cài đặt thư viện phụ thuộc
npm install

# Kiểm tra file .env (đã tạo sẵn theo .env.example):
# Thiết lập thông tin tài khoản SQL Server của bạn (DB_USER, DB_PASSWORD, DB_SERVER)

# Chạy server ở chế độ phát triển (tự reload khi sửa code)
npm run dev
```
> Server sẽ chạy tại: `http://localhost:5000` (API Health Check: `http://localhost:5000/api/health`)

### 3. Cài Đặt & Chạy Frontend
```bash
# Mở một cửa sổ terminal mới và di chuyển vào thư mục frontend
cd frontend

# Cài đặt thư viện phụ thuộc
npm install

# Khởi chạy frontend với Vite
npm run dev
```
> Ứng dụng web sẽ mở tại: `http://localhost:5173`

"# WineStore" 
