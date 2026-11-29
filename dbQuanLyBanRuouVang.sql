
-- =============================================
-- 1. TAO DATABASE
-- =============================================

CREATE DATABASE WineStoreDB;
GO

USE WineStoreDB;
GO

-- =============================================
-- 2. BANG VAITRO
-- =============================================

CREATE TABLE VaiTro (
    MaVaiTro BIGINT IDENTITY(1,1) PRIMARY KEY,
    TenVaiTro NVARCHAR(50) NOT NULL UNIQUE,
    MoTa NVARCHAR(255)
);
GO

-- =============================================
-- 3. BANG KHACHHANG
-- Luu ca tai khoan Customer va Admin
-- =============================================

CREATE TABLE KhachHang (
    MaKhachHang BIGINT IDENTITY(1,1) PRIMARY KEY,
    HoTen NVARCHAR(100) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    MatKhau NVARCHAR(255) NOT NULL,
    SoDienThoai VARCHAR(20),
    AnhDaiDien NVARCHAR(255),
    NgaySinh DATE NULL,
    ThoiGianXacMinhDoTuoi DATETIME2 NULL,
    TrangThai NVARCHAR(20) NOT NULL DEFAULT N'ACTIVE',
    NgayTao DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    NgayCapNhat DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT CK_KhachHang_TrangThai
    CHECK (
        TrangThai IN (N'ACTIVE', N'INACTIVE', N'BLOCKED')
    )
);
GO

-- =============================================
-- 4. BANG KHACHHANG_VAITRO
-- =============================================

CREATE TABLE KhachHang_VaiTro (
    MaKhachHang BIGINT NOT NULL,
    MaVaiTro BIGINT NOT NULL,

    CONSTRAINT PK_KhachHang_VaiTro
    PRIMARY KEY (MaKhachHang, MaVaiTro),

    CONSTRAINT FK_KhachHangVaiTro_KhachHang
    FOREIGN KEY (MaKhachHang)
    REFERENCES KhachHang(MaKhachHang),

    CONSTRAINT FK_KhachHangVaiTro_VaiTro
    FOREIGN KEY (MaVaiTro)
    REFERENCES VaiTro(MaVaiTro)
);
GO

-- =============================================
-- 5. BANG DANHMUC
-- =============================================

CREATE TABLE DanhMuc (
    MaDanhMuc BIGINT IDENTITY(1,1) PRIMARY KEY,
    TenDanhMuc NVARCHAR(100) NOT NULL,
    DuongDan VARCHAR(150) NOT NULL UNIQUE,
    MoTa NVARCHAR(MAX),
    HinhAnh NVARCHAR(255),
    MaDanhMucCha BIGINT NULL,
    TrangThai BIT NOT NULL DEFAULT 1,
    NgayTao DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_DanhMuc_DanhMucCha
    FOREIGN KEY (MaDanhMucCha)
    REFERENCES DanhMuc(MaDanhMuc)
);
GO

-- =============================================
-- 6. BANG SANPHAM
-- =============================================

CREATE TABLE SanPham (
    MaSanPham BIGINT IDENTITY(1,1) PRIMARY KEY,
    MaDanhMuc BIGINT NOT NULL,
    TenSanPham NVARCHAR(200) NOT NULL,
    DuongDan VARCHAR(220) NOT NULL UNIQUE,
    MaSKU VARCHAR(50) NOT NULL UNIQUE,
    MoTa NVARCHAR(MAX),

    Gia DECIMAL(12,2) NOT NULL,
    GiaGoc DECIMAL(12,2),

    SoLuongTon INT NOT NULL DEFAULT 0,

    DungTich NVARCHAR(30),
    NongDoCon DECIMAL(4,2),
    XuatXu NVARCHAR(100),
    GiongNho NVARCHAR(150),
    NamSanXuat SMALLINT,
    ThuongHieu NVARCHAR(100),

    TrangThai NVARCHAR(20) NOT NULL DEFAULT N'ACTIVE',

    NgayTao DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    NgayCapNhat DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_SanPham_DanhMuc
    FOREIGN KEY (MaDanhMuc)
    REFERENCES DanhMuc(MaDanhMuc),

    CONSTRAINT CK_SanPham_Gia
    CHECK (Gia >= 0),

    CONSTRAINT CK_SanPham_GiaGoc
    CHECK (GiaGoc IS NULL OR GiaGoc >= Gia),

    CONSTRAINT CK_SanPham_SoLuongTon
    CHECK (SoLuongTon >= 0),

    CONSTRAINT CK_SanPham_NongDoCon
    CHECK (
        NongDoCon IS NULL
        OR NongDoCon BETWEEN 0 AND 100
    ),

    CONSTRAINT CK_SanPham_NamSanXuat
    CHECK (
        NamSanXuat IS NULL
        OR NamSanXuat BETWEEN 1900 AND 2100
    ),

    CONSTRAINT CK_SanPham_TrangThai
    CHECK (
        TrangThai IN (
            N'ACTIVE',
            N'INACTIVE',
            N'OUT_OF_STOCK'
        )
    )
);
GO

-- =============================================
-- 7. BANG HINHANHSANPHAM
-- Luu DUONG DAN anh trong thu muc Images
-- =============================================

CREATE TABLE HinhAnhSanPham (
    MaHinhAnh BIGINT IDENTITY(1,1) PRIMARY KEY,
    MaSanPham BIGINT NOT NULL,

    DuongDanAnh NVARCHAR(255) NOT NULL,

    LaAnhDaiDien BIT NOT NULL DEFAULT 0,
    ThuTuHienThi INT NOT NULL DEFAULT 0,

    CONSTRAINT FK_HinhAnhSanPham_SanPham
    FOREIGN KEY (MaSanPham)
    REFERENCES SanPham(MaSanPham)
    ON DELETE CASCADE
);
GO

-- Moi san pham chi co mot anh dai dien
CREATE UNIQUE INDEX UX_HinhAnhSanPham_AnhDaiDien
ON HinhAnhSanPham(MaSanPham)
WHERE LaAnhDaiDien = 1;
GO

-- =============================================
-- 8. BANG GIOHANG
-- =============================================

CREATE TABLE GioHang (
    MaGioHang BIGINT IDENTITY(1,1) PRIMARY KEY,
    MaKhachHang BIGINT NOT NULL UNIQUE,

    NgayTao DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    NgayCapNhat DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_GioHang_KhachHang
    FOREIGN KEY (MaKhachHang)
    REFERENCES KhachHang(MaKhachHang)
);
GO

-- =============================================
-- 9. BANG CHITIETGIOHANG
-- =============================================

CREATE TABLE ChiTietGioHang (
    MaChiTietGioHang BIGINT IDENTITY(1,1) PRIMARY KEY,
    MaGioHang BIGINT NOT NULL,
    MaSanPham BIGINT NOT NULL,

    SoLuong INT NOT NULL DEFAULT 1,

    NgayThem DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT UQ_ChiTietGioHang
    UNIQUE (MaGioHang, MaSanPham),

    CONSTRAINT FK_ChiTietGioHang_GioHang
    FOREIGN KEY (MaGioHang)
    REFERENCES GioHang(MaGioHang)
    ON DELETE CASCADE,

    CONSTRAINT FK_ChiTietGioHang_SanPham
    FOREIGN KEY (MaSanPham)
    REFERENCES SanPham(MaSanPham),

    CONSTRAINT CK_ChiTietGioHang_SoLuong
    CHECK (SoLuong > 0)
);
GO

-- =============================================
-- 10. BANG DIACHI
-- =============================================

CREATE TABLE DiaChi (
    MaDiaChi BIGINT IDENTITY(1,1) PRIMARY KEY,
    MaKhachHang BIGINT NOT NULL,

    TenNguoiNhan NVARCHAR(100) NOT NULL,
    SoDienThoai VARCHAR(20) NOT NULL,

    TinhThanh NVARCHAR(100) NOT NULL,
    QuanHuyen NVARCHAR(100),
    PhuongXa NVARCHAR(100),
    DiaChiChiTiet NVARCHAR(255) NOT NULL,

    LaMacDinh BIT NOT NULL DEFAULT 0,

    NgayTao DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_DiaChi_KhachHang
    FOREIGN KEY (MaKhachHang)
    REFERENCES KhachHang(MaKhachHang)
);
GO

-- =============================================
-- 11. BANG DONHANG
-- Luu thong tin don hang va thanh toan
-- =============================================

CREATE TABLE DonHang (
    MaDonHang BIGINT IDENTITY(1,1) PRIMARY KEY,
    MaDonHangCode VARCHAR(50) NOT NULL UNIQUE,

    MaKhachHang BIGINT NOT NULL,
    MaDiaChi BIGINT NULL,

    TenNguoiNhan NVARCHAR(100) NOT NULL,
    SoDienThoaiNhan VARCHAR(20) NOT NULL,
    DiaChiGiaoHang NVARCHAR(MAX) NOT NULL,

    TongTienHang DECIMAL(12,2) NOT NULL,
    PhiVanChuyen DECIMAL(12,2) NOT NULL DEFAULT 0,
    TongThanhToan DECIMAL(12,2) NOT NULL,

    PhuongThucThanhToan NVARCHAR(30) NOT NULL,
    TrangThaiThanhToan NVARCHAR(20) NOT NULL DEFAULT N'UNPAID',

    TrangThaiDonHang NVARCHAR(30) NOT NULL DEFAULT N'PENDING',

    MaGiaoDich VARCHAR(100) NULL,
    ThoiGianThanhToan DATETIME2 NULL,

    GhiChu NVARCHAR(MAX),

    NgayDat DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    NgayCapNhat DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_DonHang_KhachHang
    FOREIGN KEY (MaKhachHang)
    REFERENCES KhachHang(MaKhachHang),

    CONSTRAINT FK_DonHang_DiaChi
    FOREIGN KEY (MaDiaChi)
    REFERENCES DiaChi(MaDiaChi)
    ON DELETE SET NULL,

    CONSTRAINT CK_DonHang_TongTienHang
    CHECK (TongTienHang >= 0),

    CONSTRAINT CK_DonHang_PhiVanChuyen
    CHECK (PhiVanChuyen >= 0),

    CONSTRAINT CK_DonHang_TongThanhToan
    CHECK (
        TongThanhToan = TongTienHang + PhiVanChuyen
    ),

    CONSTRAINT CK_DonHang_PhuongThucThanhToan
    CHECK (
        PhuongThucThanhToan IN (
            N'COD',
            N'BANK_TRANSFER',
            N'VNPAY'
        )
    ),

    CONSTRAINT CK_DonHang_TrangThaiThanhToan
    CHECK (
        TrangThaiThanhToan IN (
            N'UNPAID',
            N'PAID',
            N'FAILED',
            N'REFUNDED'
        )
    ),

    CONSTRAINT CK_DonHang_TrangThaiDonHang
    CHECK (
        TrangThaiDonHang IN (
            N'PENDING',
            N'CONFIRMED',
            N'PROCESSING',
            N'SHIPPING',
            N'COMPLETED',
            N'CANCELLED'
        )
    )
);
GO

-- =============================================
-- 12. BANG CHITIETDONHANG
-- =============================================

CREATE TABLE ChiTietDonHang (
    MaChiTietDonHang BIGINT IDENTITY(1,1) PRIMARY KEY,

    MaDonHang BIGINT NOT NULL,
    MaSanPham BIGINT NULL,

    TenSanPham NVARCHAR(200) NOT NULL,
    MaSKU VARCHAR(50),

    DonGia DECIMAL(12,2) NOT NULL,
    SoLuong INT NOT NULL,
    ThanhTien DECIMAL(12,2) NOT NULL,

    CONSTRAINT FK_ChiTietDonHang_DonHang
    FOREIGN KEY (MaDonHang)
    REFERENCES DonHang(MaDonHang)
    ON DELETE CASCADE,

    CONSTRAINT FK_ChiTietDonHang_SanPham
    FOREIGN KEY (MaSanPham)
    REFERENCES SanPham(MaSanPham)
    ON DELETE SET NULL,

    CONSTRAINT CK_ChiTietDonHang_DonGia
    CHECK (DonGia >= 0),

    CONSTRAINT CK_ChiTietDonHang_SoLuong
    CHECK (SoLuong > 0),

    CONSTRAINT CK_ChiTietDonHang_ThanhTien
    CHECK (ThanhTien = DonGia * SoLuong)
);
GO

-- =============================================
-- 13. BANG GIAODICHKHO
-- =============================================

CREATE TABLE GiaoDichKho (
    MaGiaoDichKho BIGINT IDENTITY(1,1) PRIMARY KEY,

    MaSanPham BIGINT NOT NULL,

    LoaiGiaoDich NVARCHAR(20) NOT NULL,
    SoLuong INT NOT NULL,

    LoaiThamChieu NVARCHAR(30),
    MaThamChieu BIGINT NULL,

    GhiChu NVARCHAR(MAX),

    NgayTao DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_GiaoDichKho_SanPham
    FOREIGN KEY (MaSanPham)
    REFERENCES SanPham(MaSanPham),

    CONSTRAINT CK_GiaoDichKho_Loai
    CHECK (
        LoaiGiaoDich IN (
            N'IMPORT',
            N'EXPORT',
            N'ADJUSTMENT'
        )
    ),

    CONSTRAINT CK_GiaoDichKho_SoLuong
    CHECK (
        (LoaiGiaoDich IN (N'IMPORT', N'EXPORT')
            AND SoLuong > 0)
        OR
        (LoaiGiaoDich = N'ADJUSTMENT'
            AND SoLuong <> 0)
    )
);
GO

-- =============================================
-- 14. TAO INDEX
-- =============================================

CREATE INDEX IX_SanPham_MaDanhMuc
ON SanPham(MaDanhMuc);

CREATE INDEX IX_SanPham_TrangThai
ON SanPham(TrangThai);

CREATE INDEX IX_DonHang_MaKhachHang
ON DonHang(MaKhachHang);

CREATE INDEX IX_DonHang_TrangThai
ON DonHang(TrangThaiDonHang);

CREATE INDEX IX_DonHang_NgayDat
ON DonHang(NgayDat);

CREATE INDEX IX_ChiTietGioHang_MaGioHang
ON ChiTietGioHang(MaGioHang);

CREATE INDEX IX_DiaChi_MaKhachHang
ON DiaChi(MaKhachHang);

CREATE INDEX IX_ChiTietDonHang_MaDonHang
ON ChiTietDonHang(MaDonHang);

CREATE INDEX IX_GiaoDichKho_MaSanPham
ON GiaoDichKho(MaSanPham);
GO


-- =============================================
-- INSERT DỮ LIỆU
-- =============================================


USE WineStoreDB;
GO

SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    -- =============================================
    -- 1. Bảng Vai Trò
    -- =============================================
    INSERT INTO VaiTro (TenVaiTro, MoTa) VALUES
    (N'ADMIN', N'Quản trị viên, quản lý toàn bộ hệ thống'),
    (N'USER', N'Người dùng, khách hàng của hệ thống');

    -- =============================================
    -- 2. Bảng Khách Hàng
    -- =============================================
    INSERT INTO KhachHang (HoTen, Email, MatKhau, SoDienThoai, AnhDaiDien, NgaySinh, ThoiGianXacMinhDoTuoi, TrangThai, NgayTao, NgayCapNhat) VALUES
    (N'Nguyễn Văn Admin', 'admin@example.com', '123456', '0900000001', NULL, NULL, NULL, N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (N'Trần Thị Lan', 'lan@example.com', '123456', '0900000002', NULL, NULL, NULL, N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (N'Lê Văn Minh', 'minh@example.com', '123456', '0900000003', NULL, NULL, NULL, N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (N'Phạm Thị Hoa', 'hoa@example.com', '123456', '0900000004', NULL, NULL, NULL, N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (N'Đỗ Văn Nam', 'nam@example.com', '123456', '0900000005', NULL, NULL, NULL, N'ACTIVE', SYSDATETIME(), SYSDATETIME());

    -- =============================================
    -- 3. Bảng Khách Hàng - Vai Trò
    -- =============================================
    -- VaiTro.MaVaiTro là IDENTITY: 1 = ADMIN, 2 = USER
    INSERT INTO KhachHang_VaiTro (MaKhachHang, MaVaiTro) VALUES
    (1, 1),
    (2, 2),
    (3, 2),
    (4, 2),
    (5, 2);

    -- =============================================
    -- 4. Bảng Danh Mục
    -- =============================================
    INSERT INTO DanhMuc (TenDanhMuc, DuongDan, MoTa, HinhAnh, MaDanhMucCha, TrangThai, NgayTao) VALUES
    (N'Đồ uống nho đỏ', 'do-uong-nho-do', N'Các sản phẩm nước nho đỏ không cồn', 'Images/Categories/nho-do.jpg', NULL, 1, SYSDATETIME()),
    (N'Đồ uống nho trắng', 'do-uong-nho-trang', N'Các sản phẩm nước nho trắng không cồn', 'Images/Categories/nho-trang.jpg', NULL, 1, SYSDATETIME()),
    (N'Nước ép trái cây', 'nuoc-ep-trai-cay', N'Nước ép trái cây tự nhiên', 'Images/Categories/nuoc-ep.jpg', NULL, 1, SYSDATETIME()),
    (N'Đồ uống cao cấp', 'do-uong-cao-cap', N'Các sản phẩm đồ uống cao cấp', 'Images/Categories/cao-cap.jpg', NULL, 1, SYSDATETIME()),
    (N'Quà tặng', 'qua-tang', N'Các hộp quà đồ uống', 'Images/Categories/qua-tang.jpg', NULL, 1, SYSDATETIME());

    -- =============================================
    -- 5. Bảng Sản Phẩm
    -- =============================================
    INSERT INTO SanPham (MaDanhMuc, TenSanPham, DuongDan, MaSKU, MoTa, Gia, GiaGoc, SoLuongTon, DungTich, NongDoCon, XuatXu, GiongNho, NamSanXuat, ThuongHieu, TrangThai, NgayTao, NgayCapNhat) VALUES
    (1, N'Nước nho đỏ nguyên chất', 'nuoc-nho-do-nguyen-chat', 'SP001', N'Nước ép nho đỏ nguyên chất, không cồn', 120000, NULL, 50, N'750ml', 0, N'Việt Nam', N'Nho đỏ', 2026, N'Fruit Natural', N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (2, N'Nước nho trắng cao cấp', 'nuoc-nho-trang-cao-cap', 'SP002', N'Nước ép nho trắng có hương vị thanh nhẹ', 180000, NULL, 40, N'750ml', 0, N'Việt Nam', N'Nho trắng', 2026, N'Fruit Natural', N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (3, N'Nước ép táo tự nhiên', 'nuoc-ep-tao-tu-nhien', 'SP003', N'Nước ép táo tự nhiên', 150000, NULL, 60, N'500ml', 0, N'Việt Nam', NULL, 2026, N'Fresh Juice', N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (1, N'Nước ép nho đặc biệt', 'nuoc-ep-nho-dac-biet', 'SP004', N'Nước ép nho với hương vị đậm đà', 95000, NULL, 35, N'500ml', 0, N'Việt Nam', N'Nho đỏ', 2026, N'Fruit Natural', N'ACTIVE', SYSDATETIME(), SYSDATETIME()),
    (5, N'Hộp quà đồ uống nho', 'hop-qua-do-uong-nho', 'SP005', N'Hộp quà gồm các sản phẩm đồ uống nho', 250000, NULL, 25, N'Hộp quà', 0, N'Việt Nam', NULL, 2026, N'Fruit Gift', N'ACTIVE', SYSDATETIME(), SYSDATETIME());

    -- =============================================
    -- 6. Bảng Hình Ảnh Sản Phẩm
    -- =============================================
    INSERT INTO HinhAnhSanPham (MaSanPham, DuongDanAnh, LaAnhDaiDien, ThuTuHienThi) VALUES
    (1, N'Images/Products/sp001.jpg', 1, 1),
    (2, N'Images/Products/sp002.jpg', 1, 1),
    (3, N'Images/Products/sp003.jpg', 1, 1),
    (4, N'Images/Products/sp004.jpg', 1, 1),
    (5, N'Images/Products/sp005.jpg', 1, 1);

    -- =============================================
    -- 7. Bảng Giỏ Hàng
    -- =============================================
    INSERT INTO GioHang (MaKhachHang, NgayTao, NgayCapNhat) VALUES
    (1, SYSDATETIME(), SYSDATETIME()),
    (2, SYSDATETIME(), SYSDATETIME()),
    (3, SYSDATETIME(), SYSDATETIME()),
    (4, SYSDATETIME(), SYSDATETIME()),
    (5, SYSDATETIME(), SYSDATETIME());

    -- =============================================
    -- 8. Bảng Chi Tiết Giỏ Hàng
    -- =============================================
    INSERT INTO ChiTietGioHang (MaGioHang, MaSanPham, SoLuong, NgayThem) VALUES
    (1, 1, 2, SYSDATETIME()),
    (2, 2, 1, SYSDATETIME()),
    (3, 3, 3, SYSDATETIME()),
    (4, 4, 2, SYSDATETIME()),
    (5, 5, 1, SYSDATETIME());

    -- =============================================
    -- 9. Bảng Địa Chỉ
    -- =============================================
    INSERT INTO DiaChi (MaKhachHang, TenNguoiNhan, SoDienThoai, TinhThanh, QuanHuyen, PhuongXa, DiaChiChiTiet, LaMacDinh, NgayTao) VALUES
    (1, N'Nguyễn Văn Admin', '0900000001', N'Đà Nẵng', N'Hải Châu', N'Hải Châu', N'12 Nguyễn Văn Linh', 1, SYSDATETIME()),
    (2, N'Trần Thị Lan', '0900000002', N'Đà Nẵng', N'Hải Châu', N'Thạch Thang', N'25 Lê Duẩn', 1, SYSDATETIME()),
    (3, N'Lê Văn Minh', '0900000003', N'TP. Hồ Chí Minh', N'Quận 1', N'Bến Nghé', N'18 Nguyễn Huệ', 1, SYSDATETIME()),
    (4, N'Phạm Thị Hoa', '0900000004', N'Hà Nội', N'Cầu Giấy', N'Dịch Vọng', N'36 Cầu Giấy', 1, SYSDATETIME()),
    (5, N'Đỗ Văn Nam', '0900000005', N'Đà Nẵng', N'Hải Châu', N'Thạch Thang', N'50 Trần Phú', 1, SYSDATETIME());

    -- =============================================
    -- 10. Bảng Đơn Hàng
    -- =============================================
    INSERT INTO DonHang (MaDonHangCode, MaKhachHang, MaDiaChi, TenNguoiNhan, SoDienThoaiNhan, DiaChiGiaoHang, TongTienHang, PhiVanChuyen, TongThanhToan, PhuongThucThanhToan, TrangThaiThanhToan, TrangThaiDonHang, MaGiaoDich, ThoiGianThanhToan, GhiChu, NgayDat, NgayCapNhat) VALUES
    ('DH001', 2, 2, N'Trần Thị Lan', '0900000002', N'25 Lê Duẩn, Thạch Thang, Hải Châu, Đà Nẵng', 240000, 20000, 260000, N'COD', N'UNPAID', N'PENDING', NULL, NULL, NULL, SYSDATETIME(), SYSDATETIME()),
    ('DH002', 3, 3, N'Lê Văn Minh', '0900000003', N'18 Nguyễn Huệ, Bến Nghé, Quận 1, TP. Hồ Chí Minh', 180000, 25000, 205000, N'VNPAY', N'PAID', N'CONFIRMED', 'GD002', SYSDATETIME(), NULL, SYSDATETIME(), SYSDATETIME()),
    ('DH003', 4, 4, N'Phạm Thị Hoa', '0900000004', N'36 Cầu Giấy, Dịch Vọng, Cầu Giấy, Hà Nội', 300000, 20000, 320000, N'BANK_TRANSFER', N'PAID', N'SHIPPING', 'GD003', SYSDATETIME(), NULL, SYSDATETIME(), SYSDATETIME()),
    ('DH004', 5, 5, N'Đỗ Văn Nam', '0900000005', N'50 Trần Phú, Thạch Thang, Hải Châu, Đà Nẵng', 95000, 20000, 115000, N'COD', N'PAID', N'COMPLETED', NULL, SYSDATETIME(), NULL, SYSDATETIME(), SYSDATETIME()),
    ('DH005', 2, 2, N'Trần Thị Lan', '0900000002', N'25 Lê Duẩn, Thạch Thang, Hải Châu, Đà Nẵng', 250000, 20000, 270000, N'COD', N'UNPAID', N'PENDING', NULL, NULL, NULL, SYSDATETIME(), SYSDATETIME());

    -- =============================================
    -- 11. Bảng Chi Tiết Đơn Hàng
    -- =============================================
    INSERT INTO ChiTietDonHang (MaDonHang, MaSanPham, TenSanPham, MaSKU, DonGia, SoLuong, ThanhTien) VALUES
    (1, 1, N'Nước nho đỏ nguyên chất', 'SP001', 120000, 2, 240000),
    (2, 2, N'Nước nho trắng cao cấp', 'SP002', 180000, 1, 180000),
    (3, 3, N'Nước ép táo tự nhiên', 'SP003', 150000, 2, 300000),
    (4, 4, N'Nước ép nho đặc biệt', 'SP004', 95000, 1, 95000),
    (5, 5, N'Hộp quà đồ uống nho', 'SP005', 250000, 1, 250000);

    -- =============================================
    -- 12. Bảng Giao Dịch Kho
    -- =============================================
    INSERT INTO GiaoDichKho (MaSanPham, LoaiGiaoDich, SoLuong, LoaiThamChieu, MaThamChieu, GhiChu, NgayTao) VALUES
    (1, N'IMPORT', 50, N'INITIAL', NULL, N'Nhập hàng ban đầu', SYSDATETIME()),
    (2, N'IMPORT', 40, N'INITIAL', NULL, N'Nhập hàng ban đầu', SYSDATETIME()),
    (3, N'IMPORT', 60, N'INITIAL', NULL, N'Nhập hàng ban đầu', SYSDATETIME()),
    (4, N'IMPORT', 35, N'INITIAL', NULL, N'Nhập hàng ban đầu', SYSDATETIME()),
    (5, N'IMPORT', 25, N'INITIAL', NULL, N'Nhập hàng ban đầu', SYSDATETIME());

    COMMIT TRANSACTION;
    PRINT N'Đã thêm dữ liệu mẫu thành công!';

END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    PRINT N'Có lỗi xảy ra. Toàn bộ thao tác INSERT đã được hoàn tác.';
    THROW;
END CATCH;
GO

-- =============================================
-- 13. Kiểm Tra Số Lượng Dữ Liệu
-- =============================================
SELECT N'VaiTro' AS TenBang, COUNT(*) AS SoLuong FROM VaiTro
UNION ALL SELECT N'KhachHang', COUNT(*) FROM KhachHang
UNION ALL SELECT N'KhachHang_VaiTro', COUNT(*) FROM KhachHang_VaiTro
UNION ALL SELECT N'DanhMuc', COUNT(*) FROM DanhMuc
UNION ALL SELECT N'SanPham', COUNT(*) FROM SanPham
UNION ALL SELECT N'HinhAnhSanPham', COUNT(*) FROM HinhAnhSanPham
UNION ALL SELECT N'GioHang', COUNT(*) FROM GioHang
UNION ALL SELECT N'ChiTietGioHang', COUNT(*) FROM ChiTietGioHang
UNION ALL SELECT N'DiaChi', COUNT(*) FROM DiaChi
UNION ALL SELECT N'DonHang', COUNT(*) FROM DonHang
UNION ALL SELECT N'ChiTietDonHang', COUNT(*) FROM ChiTietDonHang
UNION ALL SELECT N'GiaoDichKho', COUNT(*) FROM GiaoDichKho;
GO
