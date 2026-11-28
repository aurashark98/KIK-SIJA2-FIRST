import type { LLMCompletionOptions, LLMProvider } from './llm.interface.js';

/**
 * Domain-Specific Indonesian MSME Rule-Based Copywriting Engine
 * Generates natural, persuasive Indonesian copywriting tailored for local MSMEs
 * when external cloud API keys are not supplied or in local development.
 */
export class RuleBasedIndonesianLLMProvider implements LLMProvider {
  readonly name = 'UMKM Indonesian Copy Engine (Deterministic)';
  readonly model = 'umkm-id-v2-local';

  isConfigured(): boolean {
    return true; // Always operational locally
  }

  async generateText(prompt: string, _options?: LLMCompletionOptions): Promise<string> {
    return `[UMKM Creative Studio Copy]\n${prompt}`;
  }

  async generateJSON<T = any>(prompt: string, _options?: LLMCompletionOptions): Promise<T> {
    // 1. Marketing Recommendation prompt detection
    if (prompt.includes('weeklyContentIdeas') || prompt.includes('Rancang rencana konten mingguan')) {
      const bNameMatch = prompt.match(/Nama Usaha:\s*([^\n\r]+)/i);
      const bName = bNameMatch ? bNameMatch[1].trim() : 'UMKM Kita';

      return {
        weeklyContentIdeas: [
          {
            day: 'Senin',
            theme: 'Behind The Scenes & Edukasi Kualitas',
            format: 'Reels/TikTok',
            hook: `Kira-kira rahasia apa yang bikin ${bName} selalu jadi pilihan utama?`,
            captionAngle: 'Edukasi proses produksi higienis dan bahan pilihan',
          },
          {
            day: 'Rabu',
            theme: 'Review Jujur & Kepuasan Pelanggan',
            format: 'Carousel Instagram',
            hook: 'Kenapa pelanggan setia selalu repeat order setiap minggu?',
            captionAngle: 'Testimoni nyata dan keunggulan rasa/manfaat produk',
          },
          {
            day: 'Jumat',
            theme: 'Promo Akhir Pekan & Penawaran Terbatas',
            format: 'WhatsApp Broadcast',
            hook: `Kabar gembira spesial akhir pekan dari ${bName}!`,
            captionAngle: 'Penawaran paket bundling hemat 48 jam',
          },
        ],
        promotionalCampaigns: [
          {
            name: 'Pesta Rasa Nusantara',
            objective: 'Meningkatkan penjualan dan loyalitas pembeli',
            angle: 'Menonjolkan kualitas bahan baku lokal asli Indonesia',
            estimatedTiming: 'Awal bulan / Payday Weekend',
          },
        ],
        productStorytellingAngles: [
          'Cerita dedikasi pengrajin lokal merawat mutu di setiap kemasan',
          'Bagaimana produk ini melengkapi momen hangat bersama keluarga tercinta',
        ],
        seasonalSuggestions: [
          'Paket bundling hemat gajian awal bulan',
          'Edisi spesial hampers menyambut festival hari raya',
        ],
      } as unknown as T;
    }

    // 2. Design Recommendation prompt detection
    if (prompt.includes('recommendedDesignStyle') || prompt.includes('Creative Director')) {
      return {
        recommendedDesignStyle: 'Clean Minimalist Studio',
        suggestedColorPalette: ['#182B3A', '#7C9A83', '#F28C45', '#F8F5EF'],
        suggestedTypography: 'DM Sans (Bold) + Inter (Clean)',
        recommendedLayout: 'centered_hero',
        suggestedHeadline: 'Kualitas Pilihan untuk Kebutuhan Anda',
        suggestedCta: 'PESAN SEKARANG',
        recommendedTemplateCategory: 'promo_diskon',
        tips: [
          'Tempatkan produk di tengah kanvas agar fokus visual optimal.',
          'Gunakan kontras warna Deep Navy dan Warm Cream untuk kesan premium.',
        ],
      } as unknown as T;
    }

    // 3. Copywriting prompt detection
    const pNameMatch = prompt.match(/Nama Produk:\s*([^\n\r]+)/i);
    const pDescMatch = prompt.match(/Deskripsi Produk:\s*([^\n\r]+)/i) || prompt.match(/Deskripsi:\s*([^\n\r]+)/i);
    const platformMatch = prompt.match(/Platform Target:\s*([^\n\r]+)/i) || prompt.match(/Platform:\s*([^\n\r]+)/i);
    const toneMatch = prompt.match(/Tone of Voice:\s*([^\n\r]+)/i) || prompt.match(/Tone:\s*([^\n\r]+)/i);
    const bNameMatch = prompt.match(/Nama Bisnis:\s*([^\n\r]+)/i);

    const pName = pNameMatch ? pNameMatch[1].trim() : 'Produk Unggulan';
    const pDesc = pDescMatch ? pDescMatch[1].trim() : 'Kualitas terbaik untuk Anda.';
    const platform = platformMatch ? platformMatch[1].trim() : 'Instagram';
    const tone = toneMatch ? toneMatch[1].trim() : 'Friendly';
    const bName = bNameMatch ? bNameMatch[1].trim() : 'UMKM Kita';

    const hashtags = [
      `#${pName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
      '#BanggaBuatanIndonesia',
      '#UMKMIndonesia',
      '#ProdukLokalJuara',
      `#${bName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
    ];

    let headline = `${pName}: Rahasia Kualitas Pilihan untuk Kebutuhan Anda!`;
    let caption = `Halo Sahabat ${bName}! ✨\n\nLagi cari solusi terbaik yang bikin hari-harimu makin praktis dan percaya diri? Kenalan yuk sama ${pName}!\n\n${pDesc}\n\nDibuat penuh dedikasi oleh UMKM lokal dengan standar mutu terjamin. Pesan sekarang sebelum kehabisan!`;
    let callToAction = `Yuk, amankan ${pName} milikmu hari ini! Klik link di bio atau kirim pesan langsung sekarang.`;

    if (platform.toLowerCase() === 'tiktok') {
      headline = `POV: Akhirnya Nemuin ${pName} yang Bikin Nagih! 😱🔥`;
      caption = `Jangan scroll dulu! Kalau kamu cari yang berkualitas, ${pName} ini beneran game changer. Cek keranjang kuning sekarang ya! #fyp #racuntiktok`;
      callToAction = `Tap keranjang kuning sekarang sebelum kehabisan promo spesialnya!`;
    } else if (platform.toLowerCase() === 'whatsapp') {
      headline = `*PROMO SPESIAL HARI INI: ${pName}* 🛍️`;
      caption = `Halo Kak! Ada kabar gembira dari *${bName}* 😊\n\nProduk favorit *${pName}* sekarang sudah siap dikirim dengan stok baru!\n\n_${pDesc}_\n\nYuk kak, bisa langsung dibalas pesan ini untuk keep pesanannya yaa 🙏`;
      callToAction = `Balas pesan ini untuk konfirmasi pesanan cepat Kak!`;
    }

    const variations = [
      {
        title: 'Formula AIDA (Attention, Interest, Desire, Action)',
        text: `PERHATIAN! Temukan keistimewaan ${pName} yang dirancang khusus untuk memenuhi ekspektasi Anda. ${pDesc}. Ribuan pelanggan telah membuktikannya. Dapatkan penawaran terbatas hari ini!`,
      },
      {
        title: 'Formula PAS (Problem, Agitate, Solution)',
        text: `Sering merasa kesulitan menemukan produk yang benar-benar berkualitas dan terpercaya? Jangan biarkan waktu dan uang Anda terbuang sia-sia. Hadirkan ${pName} sebagai solusi cerdas kebutuhan Anda!`,
      },
      {
        title: 'Formula Storytelling Emosional',
        text: `Dari dapur UMKM lokal kami, setiap helai dan racikan ${pName} dibuat dengan cinta dan dedikasi. Menghadirkan rasa bangga menikmati produk asli anak bangsa. Terima kasih telah mendukung karya lokal!`,
      },
    ];

    return {
      headline,
      caption,
      description: pDesc,
      callToAction,
      hashtags,
      platform,
      tone,
      variations,
    } as unknown as T;
  }
}
