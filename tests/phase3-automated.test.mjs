import sharp from 'sharp';

/**
 * Phase 3 Automated Test Suite: AI Engine Development
 * Tests Copywriting, Vision, Image Studio (Bg Removal, Replacement, Enhancement),
 * Design Assistant, Marketing Recommendations, Credit Engine & Security.
 */

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3099';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${message}`);
  } else {
    failedTests++;
    console.error(`  ❌ [FAIL] ${message}`);
  }
}

async function runTestSuite() {
  console.log('========================================================');
  console.log(`🚀 RUNNING PHASE 3 AI ENGINE TEST SUITE (${BASE_URL})`);
  console.log('========================================================\n');

  const testEmail = `ai_tester_${Date.now()}@umkmtest.id`;
  const testPassword = 'Password_Phase3_AI_123';
  let authToken = '';
  let authUserId = '';
  let uploadedImageUrl = '';
  let copywritingId = '';

  // ------------------------------------------------------------------
  // SETUP: REGISTER TEST USER
  // ------------------------------------------------------------------
  console.log('--- 0. SETUP & AUTHENTICATION ---');
  try {
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
        password_confirmation: testPassword,
        full_name: 'Budi Hartono',
        business_name: 'Kripik Singkong Nusantara',
        business_category: 'Makanan & minuman',
      }),
    });
    const regData = await regRes.json();
    assert(regRes.status === 201, 'Test user registered with HTTP 201');
    authToken = regData.token;
    authUserId = regData.user.id;

    // Check initial credits (should have 15)
    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const meData = await meRes.json();
    const balance = typeof meData.credits === 'number' ? meData.credits : meData.credits?.balance;
    assert(balance >= 15, `User initialized with ${balance} credits`);
  } catch (err) {
    assert(false, `Setup exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 1. AI COPYWRITING ENGINE
  // ------------------------------------------------------------------
  console.log('\n--- 1. AI COPYWRITING ENGINE ---');
  try {
    // 1.1 Invalid input rejection (empty name/description)
    const invalidCopyRes = await fetch(`${BASE_URL}/api/ai/copywriting/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        productName: '',
        productDescription: '',
      }),
    });
    assert(invalidCopyRes.status === 400, 'Rejects empty copywriting request with HTTP 400');

    // 1.2 Valid generation request (Instagram)
    const validCopyRes = await fetch(`${BASE_URL}/api/ai/copywriting/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        productName: 'Kripik Singkong Pedas Manis',
        productCategory: 'Camilan',
        productDescription: 'Kripik singkong renyah dengan bumbu cabai asli pilihan dan gula aren murni.',
        productAdvantages: 'Tanpa pengawet, renyah tahan lama, bumbu melimpah',
        targetAudience: 'Anak muda dan keluarga pecinta camilan',
        marketingObjective: 'Meningkatkan penjualan akhir pekan',
        platform: 'Instagram',
        tone: 'Friendly',
      }),
    });
    const copyData = await validCopyRes.json();
    if (validCopyRes.status !== 200) {
      console.error('Copywriting error status:', validCopyRes.status, 'Body:', copyData);
    }
    assert(validCopyRes.status === 200, 'POST /api/ai/copywriting/generate returns HTTP 200');
    assert(copyData.success === true, 'Copywriting reports success: true');
    assert(Boolean(copyData.data.provider), `Provider identified: ${copyData.data.provider}`);
    assert(Boolean(copyData.data.structured.headline), 'Generates non-empty headline');
    assert(Boolean(copyData.data.structured.caption), 'Generates persuasive caption');
    assert(Array.isArray(copyData.data.structured.hashtags), 'Generates array of hashtags');
    assert(copyData.data.structured.hashtags.length >= 3, 'Includes at least 3 relevant hashtags');
    assert(Array.isArray(copyData.data.results), 'Generates multiple formula variations');
    assert(copyData.data.results.length >= 2, 'Generates at least 2 distinct copy variations');
    assert(copyData.data.creditsDeducted === 1, 'Deducts exactly 1 credit for copywriting');

    // 1.3 Verify Copywriting History
    const historyRes = await fetch(`${BASE_URL}/api/ai/copywriting/history`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const historyData = await historyRes.json();
    assert(historyRes.status === 200, 'GET /api/ai/copywriting/history returns HTTP 200');
    assert(Array.isArray(historyData.history), 'History returned as array');
    assert(historyData.history.length > 0, 'New copy item saved into history');
    copywritingId = historyData.history[0].id;

    // 1.4 Get Copywriting by ID
    const getByIdRes = await fetch(`${BASE_URL}/api/ai/copywriting/${copywritingId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const getByIdData = await getByIdRes.json();
    assert(getByIdRes.status === 200, 'GET /api/ai/copywriting/:id returns HTTP 200');
    assert(getByIdData.item.product_name === 'Kripik Singkong Pedas Manis', 'Item product_name matches');

    // 1.5 Update Copywriting
    const updateRes = await fetch(`${BASE_URL}/api/ai/copywriting/${copywritingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        headline: 'Headline Diperbarui Pemilik Usaha',
        caption: 'Caption baru yang telah disunting.',
      }),
    });
    assert(updateRes.status === 200, 'PUT /api/ai/copywriting/:id updates item with HTTP 200');

    // 1.6 Delete Copywriting
    const deleteRes = await fetch(`${BASE_URL}/api/ai/copywriting/${copywritingId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert(deleteRes.status === 200, 'DELETE /api/ai/copywriting/:id deletes item with HTTP 200');
  } catch (err) {
    assert(false, `Copywriting test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 2. PRODUCT IMAGE UPLOAD & PHOTO STUDIO
  // ------------------------------------------------------------------
  console.log('\n--- 2. PRODUCT IMAGE UPLOAD & PHOTO STUDIO ---');
  try {
    // 2.1 Real 200x200 PNG buffer generated by Sharp
    const imgBuffer = await sharp({
      create: {
        width: 200,
        height: 200,
        channels: 4,
        background: { r: 124, g: 154, b: 131, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    const blob = new Blob([imgBuffer], { type: 'image/png' });
    const formData = new FormData();
    formData.append('image', blob, 'test-product.png');

    const uploadRes = await fetch(`${BASE_URL}/api/ai/image/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: formData,
    });
    const uploadData = await uploadRes.json();
    if (uploadRes.status !== 200) {
      console.error('Image upload error status:', uploadRes.status, 'Body:', uploadData);
    }
    assert(uploadRes.status === 200, 'POST /api/ai/image/upload returns HTTP 200');
    assert(Boolean(uploadData.imageUrl), `Saved image URL: ${uploadData.imageUrl}`);
    uploadedImageUrl = uploadData.imageUrl;

    // 2.2 Verify uploaded image is accessible via HTTP
    const verifyImgRes = await fetch(`${BASE_URL}${uploadedImageUrl}`);
    assert(verifyImgRes.status === 200, 'Uploaded image reachable via public static HTTP route');

    // 2.3 Real Background Removal
    const removeBgRes = await fetch(`${BASE_URL}/api/ai/image/remove-background`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ imageUrl: uploadedImageUrl }),
    });
    const removeBgData = await removeBgRes.json();
    if (removeBgRes.status !== 200) {
      console.error('removeBgRes error status:', removeBgRes.status, 'Body:', removeBgData);
    }
    assert(removeBgRes.status === 200, 'POST /api/ai/image/remove-background returns HTTP 200');
    assert(Boolean(removeBgData.data.processedUrl), `Cutout saved: ${removeBgData.data.processedUrl}`);
    assert(removeBgData.data.creditsUsed === 2, 'Deducts 2 credits for background removal');

    // Verify cutout image exists and is readable
    const cutoutCheckRes = await fetch(`${BASE_URL}${removeBgData.data.processedUrl}`);
    assert(cutoutCheckRes.status === 200, 'Cutout PNG accessible via static HTTP route');

    // 2.4 Real Background Replacement
    const replaceBgRes = await fetch(`${BASE_URL}/api/ai/image/replace-background`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        imageUrl: uploadedImageUrl,
        preset: 'Natural environment',
      }),
    });
    const replaceBgData = await replaceBgRes.json();
    assert(replaceBgRes.status === 200, 'POST /api/ai/image/replace-background returns HTTP 200');
    assert(Boolean(replaceBgData.data.processedUrl), `Composited image: ${replaceBgData.data.processedUrl}`);
    assert(replaceBgData.data.creditsUsed === 3, 'Deducts 3 credits for background replacement');

    // 2.5 Real Sharp Image Enhancement
    const enhanceRes = await fetch(`${BASE_URL}/api/ai/image/enhance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        imageUrl: uploadedImageUrl,
        lighting: 110,
        sharpness: 30,
        saturation: 105,
        preset: 'Food photography',
      }),
    });
    const enhanceData = await enhanceRes.json();
    assert(enhanceRes.status === 200, 'POST /api/ai/image/enhance returns HTTP 200');
    assert(Boolean(enhanceData.data.processedUrl), `Enhanced image saved: ${enhanceData.data.processedUrl}`);
    assert(Boolean(enhanceData.data.enhancementDetails), 'Returns physical enhancement details');
    assert(enhanceData.data.creditsUsed === 2, 'Deducts 2 credits for enhancement');

    // 2.6 Unified processImage endpoint (App.tsx compatibility)
    const unifiedRes = await fetch(`${BASE_URL}/api/ai/image/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        imageUrl: uploadedImageUrl,
        action: 'all',
        preset: 'Minimalist studio',
        lighting: 105,
      }),
    });
    const unifiedData = await unifiedRes.json();
    assert(unifiedRes.status === 200, 'POST /api/ai/image/process returns HTTP 200');
    assert(Boolean(unifiedData.data.processedUrl), 'Unified process returns processedUrl');
  } catch (err) {
    assert(false, `Image Studio test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 3. PRODUCT VISION ENGINE
  // ------------------------------------------------------------------
  console.log('\n--- 3. PRODUCT VISION ENGINE ---');
  await new Promise((r) => setTimeout(r, 2500));
  try {
    const visionRes = await fetch(`${BASE_URL}/api/ai/vision/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ imageUrl: uploadedImageUrl }),
    });
    const visionData = await visionRes.json();
    if (visionRes.status !== 200) {
      console.error('Vision test error status:', visionRes.status, 'Body:', visionData);
    }
    assert(visionRes.status === 200, 'POST /api/ai/vision/analyze returns HTTP 200');
    assert(visionData.success === true, 'Vision analysis reports success: true');
    assert(Boolean(visionData.data.visibleProductType), `Identified visible type: ${visionData.data.visibleProductType}`);
    assert(Array.isArray(visionData.data.dominantColors), 'Dominant colors array returned');
    assert(Array.isArray(visionData.data.suggestedMarketingAngles), 'Marketing angles array returned');
    assert(visionData.creditsDeducted === 1, 'Deducts 1 credit for vision analysis');
  } catch (err) {
    assert(false, `Vision test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 4. AI DESIGN ASSISTANT
  // ------------------------------------------------------------------
  console.log('\n--- 4. AI DESIGN ASSISTANT ---');
  await new Promise((r) => setTimeout(r, 2000));
  try {
    const designRes = await fetch(`${BASE_URL}/api/ai/design/recommend`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        businessCategory: 'Kuliner',
        productCategory: 'Camilan Tradisional',
        marketingObjective: 'Diskon & Promo Akhir Pekan',
        targetPlatform: 'Instagram Post',
      }),
    });
    const designData = await designRes.json();
    assert(designRes.status === 200, 'POST /api/ai/design/recommend returns HTTP 200');
    assert(Boolean(designData.data.recommendedDesignStyle), `Recommended style: ${designData.data.recommendedDesignStyle}`);
    assert(Array.isArray(designData.data.suggestedColorPalette), 'Suggested color palette array returned');
    assert(Boolean(designData.data.suggestedHeadline), 'Suggested headline returned');
    assert(Boolean(designData.data.suggestedCta), 'Suggested CTA returned');
    assert(designData.creditsDeducted === 1, 'Deducts 1 credit for design recommendation');
  } catch (err) {
    assert(false, `Design Assistant test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 5. MARKETING RECOMMENDATION ENGINE
  // ------------------------------------------------------------------
  console.log('\n--- 5. MARKETING RECOMMENDATION ENGINE ---');
  await new Promise((r) => setTimeout(r, 2000));
  try {
    const mktRes = await fetch(`${BASE_URL}/api/ai/marketing/recommend`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        businessName: 'Kripik Singkong Nusantara',
        businessCategory: 'Makanan & Minuman',
        targetAudience: 'Pecinta kuliner lokal',
        currentProducts: ['Kripik Singkong Pedas', 'Kripik Balado Manis'],
      }),
    });
    const mktData = await mktRes.json();
    assert(mktRes.status === 200, 'POST /api/ai/marketing/recommend returns HTTP 200');
    assert(Array.isArray(mktData.data.weeklyContentIdeas), 'Returns weekly content ideas array');
    assert(mktData.data.weeklyContentIdeas.length >= 2, 'Includes multiple weekly content plans');
    assert(Array.isArray(mktData.data.productStorytellingAngles), 'Returns storytelling angles');
    assert(mktData.creditsDeducted === 1, 'Deducts 1 credit for marketing recommendation');

    // 5.2 Content ideas endpoint
    await new Promise((r) => setTimeout(r, 2000));
    const ideasRes = await fetch(`${BASE_URL}/api/ai/marketing/content-ideas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        businessName: 'Kripik Singkong Nusantara',
      }),
    });
    const ideasData = await ideasRes.json();
    assert(ideasRes.status === 200, 'POST /api/ai/marketing/content-ideas returns HTTP 200');
    assert(Array.isArray(ideasData.contentIdeas), 'Returns contentIdeas list');
  } catch (err) {
    assert(false, `Marketing recommendation test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 6. AI AUDIT HISTORY
  // ------------------------------------------------------------------
  console.log('\n--- 6. AI AUDIT HISTORY ---');
  try {
    const histRes = await fetch(`${BASE_URL}/api/ai/history`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const histData = await histRes.json();
    assert(histRes.status === 200, 'GET /api/ai/history returns HTTP 200');
    assert(Array.isArray(histData.history), 'History is an array');
    assert(histData.history.length >= 4, 'Multiple AI operations recorded in audit log');
    assert(Boolean(histData.history[0].provider_name), `Audit record includes provider: ${histData.history[0].provider_name}`);

    // Get individual log
    const logId = histData.history[0].id;
    const logItemRes = await fetch(`${BASE_URL}/api/ai/history/${logId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert(logItemRes.status === 200, 'GET /api/ai/history/:id returns HTTP 200');
  } catch (err) {
    assert(false, `AI history test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 7. CREDIT ENGINE: DEDUCTIONS, REFUNDS & CONCURRENCY
  // ------------------------------------------------------------------
  console.log('\n--- 7. CREDIT ENGINE: ATOMIC DEDUCTION, REFUND & SAFETY ---');
  try {
    // 7.1 Verify remaining balance
    const walletRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const walletData = await walletRes.json();
    const currentBalance = typeof walletData.credits === 'number' ? walletData.credits : walletData.credits?.balance;
    console.log(`  ℹ️ Remaining wallet balance: ${currentBalance}`);

    // 7.2 Trigger intentional failure with invalid image to verify automatic refund
    const failedOpRes = await fetch(`${BASE_URL}/api/ai/image/enhance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ imageUrl: '/uploads/non-existent-image-file-12345.png' }),
    });
    assert(failedOpRes.status === 400, 'Failed operation returns HTTP 400 error');

    // 7.3 Verify wallet balance was NOT charged / was refunded
    const postFailWalletRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const postFailWalletData = await postFailWalletRes.json();
    const postBalance = typeof postFailWalletData.credits === 'number' ? postFailWalletData.credits : postFailWalletData.credits?.balance;
    assert(
      postBalance === currentBalance,
      `Balance untouched after failed operation (${postBalance} credits)`
    );

    // 7.4 Security: Unauthenticated request rejection
    const unauthRes = await fetch(`${BASE_URL}/api/ai/copywriting/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productName: 'Hack', productDescription: 'Test' }),
    });
    assert(unauthRes.status === 401, 'Rejects unauthenticated AI operation with HTTP 401');

    // 7.5 Security: Cross-user access protection on copywriting items
    const otherUserEmail = `other_user_${Date.now()}@test.id`;
    const otherRegRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: otherUserEmail,
        password: 'OtherPassword123',
        password_confirmation: 'OtherPassword123',
        full_name: 'Other User',
      }),
    });
    const otherRegData = await otherRegRes.json();

    const crossAccessRes = await fetch(`${BASE_URL}/api/ai/copywriting/${copywritingId}`, {
      headers: { Authorization: `Bearer ${otherRegData.token}` },
    });
    assert(crossAccessRes.status === 404, 'Blocks cross-user access to copywriting item (HTTP 404)');
  } catch (err) {
    assert(false, `Credit & Security test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 8. GEMINI LIVE CONNECTION DIAGNOSTIC (DEV/ADMIN ENDPOINT)
  // ------------------------------------------------------------------
  console.log('\n--- 8. GEMINI DIAGNOSTIC ENDPOINT ---');
  await new Promise((r) => setTimeout(r, 2000));
  try {
    const diagRes = await fetch(`${BASE_URL}/api/ai/gemini/test`);
    const diagData = await diagRes.json();
    if (diagRes.status !== 200) {
      console.error('Gemini test endpoint returned status:', diagRes.status, 'Body:', diagData);
    }
    assert(diagRes.status === 200, 'GET /api/ai/gemini/test returns HTTP 200 in development/test');
    assert(diagData.success === true, 'Gemini diagnostic reports success: true');
    assert(Boolean(diagData.model), `Diagnostic reports model: ${diagData.model}`);
    assert(typeof diagData.latency_ms === 'number' && diagData.latency_ms > 0, `Diagnostic reports latency: ${diagData.latency_ms}ms`);
    assert(Boolean(diagData.sample_output), `Diagnostic sample output received: "${diagData.sample_output?.slice(0, 60)}..."`);
  } catch (err) {
    assert(false, `Gemini diagnostic exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // SUMMARY
  // ------------------------------------------------------------------
  console.log('\n========================================================');
  console.log(`📊 PHASE 3 TEST SUMMARY: ${passedTests}/${totalTests} PASSED (${failedTests} FAILED)`);
  console.log('========================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal Test Runner Exception:', err);
  process.exit(1);
});
