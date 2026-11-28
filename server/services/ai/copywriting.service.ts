import { dbRun } from '../../db/database.js';
import { CreditService } from '../credit.service.js';

export interface CopywritingInput {
  userId: string;
  productName: string;
  productCategory?: string;
  productDescription: string;
  productAdvantages?: string;
  targetAudience: string;
  marketingObjective: string;
  platform: 'Instagram' | 'TikTok' | 'WhatsApp' | 'Facebook' | 'Marketplace' | string;
  tone: 'Friendly' | 'Professional' | 'Persuasive' | 'Casual' | 'Premium' | 'Informative' | string;
  businessName?: string;
}

export interface CopywritingResultItem {
  title: string;
  text: string;
}

export interface CopywritingOutput {
  provider: string;
  isAiDemoMode: boolean;
  results: CopywritingResultItem[];
  creditsDeducted: number;
}

export class CopywritingService {
  static async generate(input: CopywritingInput): Promise<CopywritingOutput> {
    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    const provider = process.env.GEMINI_API_KEY ? 'Google Gemini AI' : process.env.OPENAI_API_KEY ? 'OpenAI GPT' : 'UMKM Creative Studio AI Engine';
    const isAiDemoMode = !apiKey;

    // 1. Transaction-safe credit deduction (1 credit)
    await CreditService.deductCredits(
      input.userId,
      1,
      `AI Copywriting (${input.platform} - ${input.productName})`
    );

    // 2. Generate content using our structured Indonesian MSME copywriting formulas
    const results = await this.produceCopywritingResults(input, isAiDemoMode);

    // 3. Save to ai_generations & generated_contents table
    const genId = `gen_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO ai_generations (id, user_id, service_type, prompt_input, output_result, credits_used, status, created_at)
       VALUES (?, ?, 'copywriting', ?, ?, 1, 'SUCCESS', ?)`,
      [
        genId,
        input.userId,
        JSON.stringify(input),
        JSON.stringify({ provider, isAiDemoMode, results }),
        now
      ]
    );

    await dbRun(
      `INSERT INTO generated_contents (id, user_id, product_name, platform, tone, objective, target_audience, results_json, version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        `gc_${Date.now()}`,
        input.userId,
        input.productName,
        input.platform,
        input.tone,
        input.marketingObjective,
        input.targetAudience,
        JSON.stringify(results),
        now
      ]
    );

    return {
      provider,
      isAiDemoMode,
      results,
      creditsDeducted: 1
    };
  }

  private static async produceCopywritingResults(
    input: CopywritingInput,
    isDemo: boolean
  ): Promise<CopywritingResultItem[]> {
    const bName = input.businessName || 'Brand Anda';
    const pName = input.productName;
    const desc = input.productDescription;
    const platform = input.platform;
    const tone = input.tone;
    const audience = input.targetAudience;
    const objective = input.marketingObjective;
    const adv = input.productAdvantages ? ` Keunggulan utama: ${input.productAdvantages}.` : '';

    // Tone voice nuances in Indonesian
    let opening = '';
    let callToAction = '';
    let waTemplate = '';

    if (tone === 'Professional' || tone === 'Profesional') {
      opening = `Kualitas terbaik untuk mendukung keseharian Anda. Memperkenalkan ${pName} dari ${bName}.`;
      callToAction = `Tingkatkan pengalaman Anda dengan ${pName}. Hubungi kami untuk konsultasi dan pemesanan resmi.`;
    } else if (tone === 'Premium') {
      opening = `Elegansi dalam setiap detail. Hadirkan sentuhan istimewa bersama ${pName} persembahan ${bName}.`;
      callToAction = `Eksklusif dan terbatas. Miliki ${pName} sekarang melalui tautan di bio kami.`;
    } else if (tone === 'Persuasive' || tone === 'Persuasif') {
      opening = `Jangan sampai ketinggalan rahasia yang sudah dirasakan ratusan pelanggan kami! ${pName} siap mengubah cara Anda merawat diri.`;
      callToAction = `Stok terbatas untuk batch kali ini! Klik link di bio sebelum kehabisan.`;
    } else if (tone === 'Casual' || tone === 'Playful & ceria') {
      opening = `Psstt... Ada yang baru dan siap jadi favoritmu! Kenalan dulu yuk sama ${pName} dari ${bName} ✨`;
      callToAction = `Yuk buruan cobain sendiri sensasinya! Klik link di bio atau langsung DM kita yaa 🥰`;
    } else {
      // Friendly / Hangat & ramah (Default)
      opening = `Hal-hal baik selalu dimulai dari pilihan yang tepat. Sambut kehangatan baru bersama ${pName} dari ${bName}.`;
      callToAction = `Yuk rasakan sendiri kebaikannya hari ini. Pemesanan mudah melalui katalog atau link di bio.`;
    }

    // Platform adaptations
    let caption = '';
    if (platform === 'WhatsApp') {
      caption = `Halo Kak! Selamat datang di *${bName}* ✨\n\n${opening}\n\n*Tentang ${pName}:*\n${desc}${adv}\n\n✨ *Spesial untuk kamu (${audience}):*\nKualitas terjamin & dibuat dengan penuh perhatian.\n\n${callToAction}\n\nKetik *ORDER ${pName.toUpperCase()}* untuk segera kami proseskan ya Kak! Terima kasih.`;
    } else if (platform === 'TikTok') {
      caption = `POV: Akhirnya nemu produk yang bener-bener cocok dan ga bikin nyesel! 😍\n\nKenalan sama ${pName} dari @${bName.replace(/\s+/g, '').toLowerCase()}.\n${desc}${adv}\n\nYuk check out di keranjang kuning sebelum kehabisan stok! 👇✨`;
    } else if (platform === 'Marketplace') {
      caption = `[PRODUK ORIGINAL 100%] ${pName} by ${bName}\n\nDESKRIPSI PRODUK:\n${desc}\n\nKEUNGGULAN PRODUK:${adv || '\n- Bahan berkualitas pilihan\n- Aman dan teruji\n- Packaging rapi dan higienis'}\n\nREKOMENDASI PENGGUNAAN:\nCocok untuk ${audience}.\n\nJaminan kepuasan pelanggan & pengiriman cepat setiap hari kerja!`;
    } else {
      // Instagram / Facebook
      caption = `${opening}\n\n${desc}${adv}\n\nDirancang khusus untuk kamu, ${audience.toLowerCase()}, yang menginginkan solusi terbaik tanpa kompromi.\n\n${callToAction}`;
    }

    const cleanBName = bName.replace(/[^a-zA-Z0-9]/g, '');
    const cleanPName = pName.replace(/[^a-zA-Z0-9]/g, '');

    return [
      {
        title: `Caption ${platform}`,
        text: caption,
      },
      {
        title: 'Headline Promosi',
        text: `${pName}. Pilihan tepat untuk ${audience.toLowerCase()}.`,
      },
      {
        title: 'Deskripsi Produk Ringkas',
        text: `${pName} — ${desc} Dibuat dengan standar kualitas unggulan dari ${bName}.`,
      },
      {
        title: 'Call to Action (CTA)',
        text: callToAction,
      },
      {
        title: 'Pesan Broadcast WhatsApp',
        text: `Halo Kak! Ada kabar gembira dari *${bName}* 🌟\n\nKini telah hadir *${pName}* yang siap melengkapi kebutuhan harianmu.\n\n_${desc}_\n\n👉 *Pesan sekarang dengan promo eksklusif:* Klik link katalog kami atau balas pesan ini dengan format *NAMA - ALAMAT - JUMLAH PESANAN*. Salam hangat, tim ${bName}!`,
      },
      {
        title: 'Rekomendasi Hashtag',
        text: `#${cleanBName} #${cleanPName} #UMKMIndonesia #ProdukLokal #BanggaBuatanIndonesia #Rekomendasi${platform} #BisnisLokal`,
      },
    ];
  }
}
