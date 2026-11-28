import dotenv from 'dotenv';
dotenv.config();

import sharp from 'sharp';
import { GeminiLLMProvider } from '../server/modules/ai/providers/llm/gemini.llm.js';
import { GeminiVisionProvider } from '../server/modules/ai/providers/vision/gemini.vision.js';
import { geminiConfig } from '../server/config/gemini.config.js';

async function runLiveGeminiTests() {
  console.log('========================================================');
  console.log('🚀 TESTING OFFICIAL GOOGLE GEN AI SDK LIVE INTEGRATION');
  console.log('========================================================\n');

  console.log(`📌 Primary Model : ${geminiConfig.primaryModel}`);
  console.log(`📌 Fallback Model: ${geminiConfig.fallbackModel}`);
  console.log(`📌 Configured    : ${geminiConfig.isConfigured()}\n`);

  if (!geminiConfig.isConfigured()) {
    console.error('❌ GEMINI_API_KEY is not set in .env');
    process.exit(1);
  }

  // 1. BASIC HEALTH PROBE
  console.log('--- 1. BASIC HEALTH PROBE ---');
  const llm = new GeminiLLMProvider();
  const startTime = Date.now();
  try {
    const probe = await llm.generateText('Katakan satu kata: Sukses!');
    const latency = Date.now() - startTime;
    console.log(`  ✅ [PASS] Probe Response (${latency}ms): ${probe.trim()}`);
  } catch (err: any) {
    console.error(`  ❌ [FAIL] Probe Error: ${err.message}`);
  }

  // 2. LIVE COPYWRITING WITH REAL MSME PRODUCT DATA
  console.log('\n--- 2. LIVE COPYWRITING (REAL PRODUCT DATA) ---');
  try {
    const copyPrompt = `Anda adalah copywriter spesialis UMKM Indonesia.
Buatkan copywriting promosi Instagram untuk produk berikut dalam format JSON:
Nama Produk: Sambal Roa Asap Khas Manado
Deskripsi: Sambal roa autentik dengan suwiran ikan roa asap melimpah, minyak kelapa murni, dan cabai rawit pedas mantap. Tanpa MSG berlebih dan tanpa pengawet buatan.
Target Audiens: Pecinta kuliner pedas Indonesia dan anak kos perantau
Tone: Friendly & Menggugah Selera

Kembalikan HANYA format JSON murni:
{
  "headline": "judul hook",
  "caption": "caption lengkap",
  "callToAction": "kalimat cta",
  "hashtags": ["#tag1", "#tag2", "#tag3"]
}`;

    const copyResult = await llm.generateJSON<any>(copyPrompt);
    console.log('  ✅ [PASS] Gemini Copywriting generated:');
    console.log(`     Headline : ${copyResult.headline}`);
    console.log(`     Caption  : ${copyResult.caption?.slice(0, 100)}...`);
    console.log(`     CTA      : ${copyResult.callToAction}`);
    console.log(`     Hashtags : ${copyResult.hashtags?.join(' ')}`);

    // Verify no secret leak
    const copyStr = JSON.stringify(copyResult);
    if (copyStr.includes(process.env.GEMINI_API_KEY!)) {
      console.error('  ❌ [FAIL] SECURITY BREACH: API key leaked in output!');
    } else {
      console.log('  ✅ [PASS] Security Check: No API keys exposed in output');
    }
  } catch (err: any) {
    console.error(`  ❌ [FAIL] Live Copywriting Error: ${err.message}`);
  }

  // 3. LIVE PRODUCT VISION (REAL IMAGE BUFFER VIA SHARP)
  console.log('\n--- 3. LIVE PRODUCT VISION (IMAGE UNDERSTANDING) ---');
  const vision = new GeminiVisionProvider();
  try {
    // Generate an authentic sample packaging PNG using Sharp
    const testImage = await sharp({
      create: {
        width: 300,
        height: 300,
        channels: 4,
        background: { r: 24, g: 43, b: 58, alpha: 1 }, // Deep Navy
      },
    })
      .composite([
        {
          input: Buffer.from(
            `<svg width="300" height="300">
              <rect x="50" y="50" width="200" height="200" rx="20" fill="#F28C45"/>
              <circle cx="150" cy="150" r="50" fill="#7C9A83"/>
              <text x="150" y="270" font-size="20" font-family="Arial" fill="#FFFFFF" text-anchor="middle">SAMBAL ROA</text>
            </svg>`
          ),
          top: 0,
          left: 0,
        },
      ])
      .png()
      .toBuffer();

    const visionResult = await vision.analyzeImage(testImage, 'image/png');
    console.log('  ✅ [PASS] Gemini Vision analysis completed:');
    console.log(`     Visible Type     : ${visionResult.visibleProductType}`);
    console.log(`     Likely Category  : ${visionResult.likelyCategory}`);
    console.log(`     Dominant Colors  : ${visionResult.dominantColors?.join(', ')}`);
    console.log(`     Marketing Angles : ${visionResult.suggestedMarketingAngles?.[0]}`);

    const visStr = JSON.stringify(visionResult);
    if (visStr.includes(process.env.GEMINI_API_KEY!)) {
      console.error('  ❌ [FAIL] SECURITY BREACH: API key leaked in vision output!');
    } else {
      console.log('  ✅ [PASS] Security Check: No API keys exposed in vision output');
    }
  } catch (err: any) {
    console.error(`  ❌ [FAIL] Live Vision Error: ${err.message}`);
  }

  console.log('\n========================================================');
  console.log('🏁 GEMINI LIVE INTEGRATION SUITE FINISHED');
  console.log('========================================================\n');
}

runLiveGeminiTests();
