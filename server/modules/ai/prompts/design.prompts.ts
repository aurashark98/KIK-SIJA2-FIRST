import type { DesignRecommendRequest } from '../types/ai.types.js';

export function buildDesignRecommendPrompt(req: DesignRecommendRequest): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = `Anda adalah Creative Director spesialis desain grafis promosi untuk media sosial dan katalog UMKM.
Tugas Anda adalah memberikan rekomendasi arah visual, palet warna, tipografi, dan tata letak yang memaksimalkan konversi penjualan.
Kembalikan HANYA format JSON valid.`;

  const userPrompt = `Berikan rekomendasi desain promosi visual untuk:
Kategori Bisnis: ${req.businessCategory || 'Retail UMKM'}
Kategori Produk: ${req.productCategory || 'Produk Pilihan'}
Tujuan Promosi: ${req.marketingObjective || 'Diskon & Promosi Penjualan'}
Pesan Promosi: ${req.promotionalMessage || 'Promo Spesial'}
Identitas Brand: ${JSON.stringify(req.brandIdentity || {})}
Platform Target: ${req.targetPlatform || 'Instagram'}

KEMBALIKAN FORMAT JSON SEBAGAI BERIKUT:
{
  "recommendedDesignStyle": "Gaya desain (misal: Bold & Energetic, Clean Minimalist, Warm Earthy, Elegant Luxury)",
  "suggestedColorPalette": ["#Hex1", "#Hex2", "#Hex3", "#Hex4"],
  "suggestedTypography": "Kombinasi font (misal: DM Sans (Heading) + Inter (Body))",
  "recommendedLayout": "centered_hero / split_showcase / bold_headline / lifestyle_framing",
  "suggestedHeadline": "Headline visual singkat untuk banner/flyer",
  "suggestedCta": "Teks tombol CTA banner (misal: PESAN SEKARANG)",
  "recommendedTemplateCategory": "promo_diskon / product_launch / storytelling / testimoni / minimalist",
  "tips": [
    "Tips penempatan foto produk agar tidak terpotong",
    "Tips kontras teks terhadap background"
  ]
}`;

  return { systemPrompt, userPrompt };
}
