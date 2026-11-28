# UMKM Creative Studio — Backend API & Database

Layanan backend inti (Core Backend API) untuk platform UMKM Creative Studio.
Menyediakan autentikasi, manajemen bisnis, katalog publik, proteksi saldo kredit, dan persistensi database.

---

## 🚀 Teknologi Utama

- **Runtime**: Node.js 24 + Express 5
- **Language**: TypeScript (ESM)
- **Database**:
  - Development / Fallback: SQL.js (SQLite WebAssembly terenkapsulasi di `data/umkm.db`)
  - Production: PostgreSQL (`pg` pool) dengan skema relasional 16 tabel ternormalisasi
- **Autentikasi**: JWT (JSON Web Token) + Bcrypt password hashing
- **File Storage**: Local disk storage (`server/uploads`) dengan abstraksi S3/Cloudflare R2 siap pakai

---

## 📁 Struktur Direktori

```
server/
├── app.ts                  # Inisialisasi Express app & middleware
├── standalone.ts           # Entry point standalone server
├── db/
│   ├── database.ts         # Dual-engine database abstraction (PostgreSQL & SQL.js)
│   └── schema.ts           # DDL skema 16 tabel relasional & seed scripts
├── middleware/
│   ├── auth.ts             # JWT authentication & role-based access control
│   ├── rateLimiter.ts      # Rate limiter middleware
│   └── upload.ts           # Multer configuration & filter tipe file
├── routes/
│   ├── auth.routes.ts      # Register, Login, Me, Update Profile
│   ├── business.routes.ts  # Profil usaha & identitas brand
│   ├── catalog.routes.ts   # Katalog publik UMKM (/c/:slug)
│   ├── credits.routes.ts   # Topup kredit, histori transaksi wallet
│   ├── products.routes.ts  # CRUD produk & galeri gambar produk
│   └── users.routes.ts     # Manajemen pengguna
├── services/
│   ├── credit.service.ts   # Atomic transaction credit deduction & refund
│   └── storage.service.ts  # Storage disk/S3 handler
scripts/
└── migrate-sqlite-to-postgres.ts # Skrip migrasi data dari SQL.js ke PostgreSQL
tests/
├── phase2-automated.test.mjs     # 54 automated integration test suite
└── run-phase2-suite.ts           # Test runner harness
.env.example                # Template konfigurasi environment variables
```

---

## 🛠️ Cara Menjalankan

### 1. Salin Environment
```bash
cp .env.example .env
```
Sesuaikan `PORT` (default 3001), `JWT_SECRET`, dan `DATABASE_URL` bila menggunakan PostgreSQL.

### 2. Instalasi Dependencies
```bash
pnpm install
```

### 3. Jalankan Server
```bash
# Jalankan standalone Express server
node --loader ts-node/esm server/standalone.ts
# atau via tsx:
npx tsx server/standalone.ts
```

### 4. Menjalankan Test Suite Backend
```bash
npx tsx tests/run-phase2-suite.ts
```
*(Seluruh 54 test integrasi auth, database, produk, dan kredit akan berjalan otomatis).*

---

## 🔒 Proteksi Kredit & Transaksi

Setiap operasi yang membutuhkan kredit dilindungi secara transaksional melalui `CreditService.deductCredits()` dan `CreditService.refundCredits()` untuk mencegah race-condition atau kehilangan kredit saat kegagalan sistem.
