import type { MarketingRecommendRequest } from '../types/ai.types.js';

export function buildMarketingRecommendPrompt(req: MarketingRecommendRequest): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = `Anda adalah Senior Marketing Strategist untuk sektor UMKM (Usaha Mikro, Kecil, dan Menengah) Indonesia.
Tugas Anda adalah merancang rekomendasi konten dan kampanye promosi praktis yang dapat dieksekusi oleh pemilik usaha kecil.

CATATAN PENTING:
- Bedakan saran konten berbasis analisis dengan data tren live (jangan mengklaim akses real-time API jika berupa ide kreatif).
- Fokus pada ide yang hemat biaya namun berdampak tinggi (organic reach, customer loyalty, WhatsApp retention).
- Kembalikan format JSON murni.`;

  const userPrompt = `Rancang rencana konten mingguan dan strategi kampanye untuk:
Nama Usaha: ${req.businessName || 'UMKM Kreatif'}
Kategori Usaha: ${req.businessCategory || 'Kuliner / Retail'}
Target Audiens: ${req.targetAudience || 'Masyarakat Lokal & Pelanggan Setia'}
Produk Saat Ini: ${req.currentProducts?.join(', ') || 'Produk Unggulan UMKM'}

KEMBALIKAN FORMAT JSON SEBAGAI BERIKUT:
{
  "weeklyContentIdeas": [
    {
      "day": "Senin",
      "theme": "Motivasi & Product Behind The Scene",
      "format": "Reels/TikTok",
      "hook": "Rahasia di balik proses pembuatan produk kami...",
      "captionAngle": "Edukasi proses produksi bersih dan higienis"
    },
    {
      "day": "Rabu",
      "theme": "Problem Solving & Edukasi",
      "format": "Carousel Instagram",
      "hook": "3 Alasan kenapa kamu harus beralih ke...",
      "captionAngle": "Perbandingan manfaat nyata bagi pembeli"
    },
    {
      "day": "Jumat",
      "theme": "Promo Akhir Pekan & Flash Deal",
      "format": "WhatsApp Broadcast",
      "hook": "Kabar gembira buat kamu pelanggan setia!",
      "captionAngle": "Penawaran bundle hemat terbatas 48 jam"
    }
  ],
  "promotionalCampaigns": [
    {
      "name": "Kampanye Bangga Buatan Lokal",
      "objective": "Meningkatkan brand awareness & repeat order",
      "angle": "Menonjolkan bahan lokal berkualitas tinggi",
      "estimatedTiming": "Awal bulan (Payday)"
    }
  ],
  "productStorytellingAngles": [
    "Kisah perjuangan memilih bahan baku terbaik dari petani lokal",
    "Bagaimana produk ini menjadi sahabat rutinitas harian keluarga Indonesia"
  ],
  "seasonalSuggestions": [
    "Persiapan paket hampers hari raya atau seasonal festival",
    "Diskon bundling menyambut momen gajian"
  ]
}`;

  return { systemPrompt, userPrompt };
}
