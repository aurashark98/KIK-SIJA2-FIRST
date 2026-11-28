# UMKM Creative Studio — Frontend Application

Platform digital marketing bertenaga AI untuk UMKM Indonesia.
Bagian ini khusus mengelola antarmuka pengguna (Frontend UI).

---

## 🚀 Teknologi Utama

- **Framework**: React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + `@tailwindcss/vite`
- **Build Tool**: Vite 8
- **Icons**: Lucide React
- **Design Origin**: Figma Make UI (Deep Navy `#182B3A`, Warm Cream `#F8F5EF`, Tangerine `#F28C45`, Sage Green `#7C9A83`)

---

## 📁 Struktur Direktori

```
src/
├── api/
│   └── client.ts            # REST API Client wrapper & JWT handling
├── components/
│   ├── AdminPanel.tsx       # Panel monitoring kuota, user, dan kredit
│   ├── AuthModal.tsx        # Modal Login & Registrasi UMKM
│   ├── PaymentModal.tsx     # Modal Topup Kredit & Pembayaran
│   ├── ProductModal.tsx     # Modal Manajemen & Unggah Produk
│   └── PublicCatalogPage.tsx# Halaman Katalog Publik UMKM
├── App.tsx                  # Komponen utama & navigasi tab studio
├── index.css                # Tailwind CSS v4 imports & theme tokens
└── main.tsx                 # React entry point
index.html                   # HTML template
vite.config.ts               # Vite configuration
```

---

## 🛠️ Cara Menjalankan

### 1. Instalasi Dependencies
```bash
pnpm install
```

### 2. Jalankan Development Server
```bash
pnpm run dev
```
Akses UI di: `http://localhost:8443`

### 3. Build untuk Produksi
```bash
pnpm run build
```

---

## 🔗 Integrasi Backend

Frontend berkomunikasi dengan backend Express melalui URL konfigurasi pada `src/api/client.ts` atau environment variable `VITE_API_BASE_URL`.
Pastikan Backend API (branch `backend`) berjalan di port 3001 atau 8443.
