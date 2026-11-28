import type {
  CopywritingGenerateRequest,
  CopywritingStructuredResult,
  DesignRecommendRequest,
  MarketingRecommendRequest,
} from '../types/ai.types.js';

export class AIValidator {
  static validateCopywritingInput(req: Partial<CopywritingGenerateRequest>): { valid: boolean; error?: string } {
    if (!req.productName || !req.productName.trim()) {
      return { valid: false, error: 'Nama produk wajib diisi.' };
    }
    if (!req.productDescription || !req.productDescription.trim()) {
      return { valid: false, error: 'Deskripsi produk wajib diisi.' };
    }
    if (req.productName.length > 200) {
      return { valid: false, error: 'Nama produk tidak boleh melebihi 200 karakter.' };
    }
    if (req.productDescription.length > 2000) {
      return { valid: false, error: 'Deskripsi produk tidak boleh melebihi 2000 karakter.' };
    }
    return { valid: true };
  }

  static validateCopywritingOutput(output: any): CopywritingStructuredResult {
    if (!output || typeof output !== 'object') {
      throw new Error('Hasil AI tidak valid sebagai objek data.');
    }

    const headline = String(output.headline || 'Produk Pilihan Terbaik untuk Anda');
    const caption = String(output.caption || output.description || 'Hadir untuk memenuhi kebutuhan Anda.');
    const description = String(output.description || caption);
    const callToAction = String(output.callToAction || 'Pesan sekarang sebelum kehabisan!');
    let hashtags = Array.isArray(output.hashtags) ? output.hashtags.map(String).filter(Boolean) : [];
    if (hashtags.length < 3) {
      const defaults = ['#UMKMIndonesia', '#ProdukLokal', '#BanggaBuatanIndonesia', '#KulinerNusantara', '#KaryaAnakBangsa'];
      for (const tag of defaults) {
        if (!hashtags.includes(tag)) hashtags.push(tag);
        if (hashtags.length >= 5) break;
      }
    }
    const platform = String(output.platform || 'Instagram');
    const tone = String(output.tone || 'Friendly');

    let variations = Array.isArray(output.variations)
      ? output.variations.map((v: any) => ({
          title: String(v.title || 'Variasi'),
          text: String(v.text || ''),
        }))
      : [];

    if (variations.length === 0) {
      variations = [
        { title: 'Opsi Standar', text: caption },
        { title: 'Opsi Singkat', text: `${headline}. ${callToAction}` },
      ];
    }

    return {
      headline,
      caption,
      description,
      callToAction,
      hashtags,
      platform,
      tone,
      variations,
    };
  }

  static validateDesignInput(req: Partial<DesignRecommendRequest>): { valid: boolean; error?: string } {
    return { valid: true };
  }

  static validateMarketingInput(req: Partial<MarketingRecommendRequest>): { valid: boolean; error?: string } {
    return { valid: true };
  }
}
