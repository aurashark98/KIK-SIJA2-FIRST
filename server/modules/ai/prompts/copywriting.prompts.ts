import type { CopywritingGenerateRequest } from '../types/ai.types.js';

export function buildCopywritingPrompt(req: CopywritingGenerateRequest): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = `Anda adalah Senior Digital Marketing Copywriter spesialis UMKM dan Brand Lokal Indonesia.
Tugas Anda adalah merangkai teks promosi persuasif yang menjual, otentik, dan sesuai kultur konsumen Indonesia.

PRINSIP WAJIB:
1. Gunakan Bahasa Indonesia yang luwes, natural, dan sesuai platform.
2. JANGAN PERNAH mengarang sertifikasi (Halal, BPOM, ISO), penghargaan palsu, atau klaim medis yang tidak tercantum dalam deskripsi.
3. Hormati persona dan tone brand yang diminta.
4. Hasilkan variasi copywriting dengan formula marketing teruji: AIDA (Attention, Interest, Desire, Action), PAS (Problem, Agitate, Solution), dan Storytelling Emosional.
5. Kembalikan HANYA format JSON valid sesuai skema yang diminta.`;

  const userPrompt = `Buatkan copywriting promosi untuk produk UMKM berikut:

Nama Bisnis: ${req.businessName || 'Brand UMKM'}
Nama Produk: ${req.productName}
Kategori Produk: ${req.productCategory || 'Umum'}
Deskripsi Produk: ${req.productDescription}
${req.productAdvantages ? `Keunggulan Produk: ${req.productAdvantages}` : ''}
${req.price ? `Harga: Rp ${req.price}` : ''}
Target Audiens: ${req.targetAudience || 'Konsumen Indonesia'}
Tujuan Pemasaran: ${req.marketingObjective || 'Meningkatkan Penjualan'}
Platform Target: ${req.platform || 'Instagram'}
Tone of Voice: ${req.tone || 'Friendly'}
Jenis Konten: ${req.contentType || 'caption'}

KEMBALIKAN OUTPUT DALAM FORMAT JSON SEBAGAI BERIKUT:
{
  "headline": "Judul utama yang memikat perhatian (Hook)",
  "caption": "Teks caption lengkap dengan format paragraf rapi dan emoji yang proporsional",
  "description": "Deskripsi produk ringkas dan padat untuk marketplace / katalog",
  "callToAction": "Kalimat ajakan bertindak (CTA) yang jelas dan menarik",
  "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4", "#Tag5"],
  "platform": "${req.platform || 'Instagram'}",
  "tone": "${req.tone || 'Friendly'}",
  "variations": [
    {
      "title": "Formula AIDA (Attention, Interest, Desire, Action)",
      "text": "Teks variasi lengkap..."
    },
    {
      "title": "Formula PAS (Problem, Agitate, Solution)",
      "text": "Teks variasi lengkap..."
    },
    {
      "title": "Formula Storytelling",
      "text": "Teks variasi lengkap..."
    }
  ]
}`;

  return { systemPrompt, userPrompt };
}
