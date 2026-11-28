# UMKM Creative Studio — AI Engine

Modul & Layanan Kecerdasan Buatan (AI Engine) untuk platform UMKM Creative Studio.
Terintegrasi secara native dengan **Official Google Gen AI SDK (`@google/genai`)** dan **Sharp Pro Image Processing**.

---

## 🧠 Kapabilitas AI Utama

1. **AI Copywriting Engine**:
   - Menghasilkan narasi promosi persuasif berbahasa Indonesia dengan formula teruji: AIDA, PAS, dan Storytelling Emosional.
   - Dilengkapi hashtag relevan (min. 3–5) dan Call to Action (CTA) yang tajam.
2. **Product Vision Engine (Multimodal)**:
   - Menganalisis kemasan fisik produk, komposisi visual, kategori usaha, dan palet warna dominan langsung dari citra foto.
3. **AI Product Photo Studio**:
   - Pemrosesan gambar lokal menggunakan Sharp: background removal presisi, studio compositing, dan penyesuaian pencahayaan/saturasi/ketajaman.
4. **AI Design Assistant**:
   - Rekomendasi gaya desain, tema warna visual, dan copy tata letak promosi untuk katalog dan media sosial.
5. **Marketing Recommendation Engine**:
   - Kalender konten mingguan, kampanye musiman, dan sudut pandang penceritaan produk lokal.

---

## ⚡ Model & Ketahanan (Resilience)

- **Primary Model**: `gemini-2.5-flash`
- **Fallback Model**: `gemini-3.5-flash-lite`
- **SDK**: `@google/genai` (v3.6.1) dengan `apiVersion: 'v1beta'`
- **Fitur Ketahanan**:
  - Exponential Backoff otomatis saat terjadi rate limit (HTTP 429) atau lonjakan beban (HTTP 503).
  - Failover otomatis ke model cadangan bila kuota harian model utama terlampaui.
  - Pembersihan token/kredensial melalui `sanitizeError` sehingga API key tidak pernah bocor.
  - Safe credit refund jika terjadi kegagalan koneksi API eksternal.

---

## 📁 Struktur Direktori

```
server/
├── config/
│   └── gemini.config.ts              # Konfigurasi terpusat model Gemini & retry policy
├── modules/
│   └── ai/
│       ├── prompts/                  # Prompt engineering berbahasa Indonesia (AIDA, PAS, Vision)
│       ├── providers/                # Provider implementasi
│       │   ├── llm/                  # GeminiLLMProvider, OpenAILLMProvider, RuleBasedLLM
│       │   ├── vision/               # GeminiVisionProvider, Multimodal Vision
│       │   ├── background-removal/   # Sharp local cutout & third-party providers
│       │   └── image-enhancement/    # Sharp local color/lighting enhancement
│       ├── services/                 # CopywritingService, ProductVisionService, ImageProcessingService
│       ├── types/ai.types.ts         # TypeScript interface skema I/O
│       └── validators/ai.validator.ts# Validasi skema JSON & pembersih kontrol karakter
├── routes/
│   └── ai.routes.ts                  # REST API endpoints AI & /api/ai/gemini/test
scripts/
└── test-gemini-live-suite.ts         # Live diagnostic test suite produk nyata
tests/
├── phase3-automated.test.mjs         # 69 automated integration test suite (100% pass)
└── run-phase3-suite.ts               # Test runner
```

---

## 🛠️ Cara Menjalankan Pengujian AI

### 1. Salin File Konfigurasi
```bash
cp .env.example .env
```
Isi variabel berikut:
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
```

### 2. Jalankan Pengujian Langsung ke Gemini API
```bash
npx tsx scripts/test-gemini-live-suite.ts
```
*(Menguji koneksi langsung SDK, copywriting Sambal Roa, dan analisis foto produk packaging).*

### 3. Jalankan Seluruh Test Suite AI (69/69 Pass)
```bash
npx tsx tests/run-phase3-suite.ts
```
