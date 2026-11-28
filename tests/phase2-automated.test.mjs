/**
 * Phase 2 Automated Test Suite
 * Tests Database, Authentication, User Management, Business Profile, Brand Settings, and File Uploads.
 */

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:8443';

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
  console.log(`🚀 RUNNING PHASE 2 AUTOMATED TEST SUITE (${BASE_URL})`);
  console.log('========================================================\n');

  const testEmail = `test_owner_${Date.now()}@umkmtest.id`;
  const initialPassword = 'Password_Phase2_123';
  const updatedPassword = 'NewPassword_Phase2_456';
  let authToken = '';
  let authUserId = '';
  let resetToken = '';

  // ------------------------------------------------------------------
  // 1. DATABASE & HEALTH ENDPOINTS
  // ------------------------------------------------------------------
  console.log('--- 1. DATABASE & HEALTH CHECKS ---');
  try {
    const healthRes = await fetch(`${BASE_URL}/api/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200, 'GET /api/health returns HTTP 200');
    assert(healthData.status === 'ok', 'Health status is ok');
    assert(Boolean(healthData.database_engine), `Reports database engine: ${healthData.database_engine}`);

    const dbHealthRes = await fetch(`${BASE_URL}/api/health/database`);
    const dbHealthData = await dbHealthRes.json();
    assert(dbHealthRes.status === 200, 'GET /api/health/database returns HTTP 200');
    assert(dbHealthData.status === 'healthy', 'Database health reports healthy status');
    assert(typeof dbHealthData.latency_ms === 'number', `Database query latency: ${dbHealthData.latency_ms}ms`);
    assert(dbHealthData.tables_verified === 16, 'All 16 schema tables verified');
  } catch (err) {
    assert(false, `Health check exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 2. AUTHENTICATION — REGISTRATION & VALIDATION
  // ------------------------------------------------------------------
  console.log('\n--- 2. AUTHENTICATION & REGISTRATION ---');
  try {
    // 2.1 Successful registration
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: initialPassword,
        password_confirmation: initialPassword,
        full_name: 'Budi Santoso',
        business_name: 'Kripik Tempe Budi Jaya',
        business_category: 'Makanan & minuman',
        phone: '+6281299998888',
      }),
    });
    const regData = await regRes.json();
    if (regRes.status !== 201) {
      console.error('Registration failed! Status:', regRes.status, 'Body:', regData);
    }
    assert(regRes.status === 201, 'POST /api/auth/register returns HTTP 201 Created');
    assert(regData.success === true, 'Registration reports success: true');
    assert(Boolean(regData.token), 'Registration returns valid JWT authentication token');
    assert(regData.user.email === testEmail.toLowerCase(), 'Registered user email matches');
    assert(regData.user.account_status === 'ACTIVE', 'User account_status initialized to ACTIVE');

    authToken = regData.token;
    authUserId = regData.user.id;

    // 2.2 Password confirmation mismatch rejection
    const mismatchRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `mismatch_${Date.now()}@test.id`,
        password: initialPassword,
        password_confirmation: 'DifferentPassword123',
        full_name: 'Mismatch Test',
      }),
    });
    assert(mismatchRes.status === 400, 'Rejects registration when password confirmation does not match (HTTP 400)');

    // 2.3 Duplicate email rejection
    const dupRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: initialPassword,
        full_name: 'Duplicate Budi',
      }),
    });
    assert(dupRes.status === 409, 'Rejects duplicate email registration with HTTP 409 Conflict');
  } catch (err) {
    assert(false, `Registration test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 3. AUTHENTICATION — LOGIN & ACCESS CONTROL
  // ------------------------------------------------------------------
  console.log('\n--- 3. AUTHENTICATION — LOGIN & LOGOUT ---');
  try {
    // 3.1 Incorrect password rejection
    const wrongLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword123' }),
    });
    assert(wrongLoginRes.status === 401, 'Rejects login with incorrect password (HTTP 401)');

    // 3.2 Successful login
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: initialPassword }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200, 'POST /api/auth/login returns HTTP 200 OK');
    assert(loginData.success === true, 'Login reports success: true');
    assert(Boolean(loginData.token), 'Login returns fresh JWT session token');
    assert(loginData.user.full_name === 'Budi Santoso', 'User identity verified on login');

    // 3.3 Protected endpoint access without token
    const unauthRes = await fetch(`${BASE_URL}/api/auth/me`);
    assert(unauthRes.status === 401, 'Rejects unauthenticated request to /api/auth/me (HTTP 401)');

    // 3.4 Protected endpoint access with Bearer token
    const authMeRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const authMeData = await authMeRes.json();
    assert(authMeRes.status === 200, 'GET /api/auth/me with Bearer token returns HTTP 200');
    assert(authMeData.user.id === authUserId, 'Current user id verified');
    assert(authMeData.credits === 15, 'Initial 15 free AI credits allocated');

    // 3.5 Logout endpoint
    const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, { method: 'POST' });
    assert(logoutRes.status === 200, 'POST /api/auth/logout returns HTTP 200');
  } catch (err) {
    assert(false, `Login test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 4. USER PROFILE MANAGEMENT
  // ------------------------------------------------------------------
  console.log('\n--- 4. USER MANAGEMENT ---');
  try {
    // 4.1 Get user profile
    const userMeRes = await fetch(`${BASE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const userMeData = await userMeRes.json();
    assert(userMeRes.status === 200, 'GET /api/users/me returns HTTP 200');
    assert(userMeData.user.email === testEmail.toLowerCase(), 'Profile email matches');

    // 4.2 Update user profile
    const updateMeRes = await fetch(`${BASE_URL}/api/users/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ full_name: 'Budi Santoso Updated', phone: '+6281200001111' }),
    });
    const updateMeData = await updateMeRes.json();
    assert(updateMeRes.status === 200, 'PUT /api/users/me returns HTTP 200');
    assert(updateMeData.user.full_name === 'Budi Santoso Updated', 'User full_name updated in database');
    assert(updateMeData.user.phone === '+6281200001111', 'User phone updated in database');
  } catch (err) {
    assert(false, `User management test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 5. PASSWORD MANAGEMENT & FORGOT PASSWORD WORKFLOW
  // ------------------------------------------------------------------
  console.log('\n--- 5. PASSWORD MANAGEMENT & RESET WORKFLOW ---');
  try {
    // 5.1 Change password via /api/users/me/password
    const changePwRes = await fetch(`${BASE_URL}/api/users/me/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        old_password: initialPassword,
        new_password: updatedPassword,
        new_password_confirmation: updatedPassword,
      }),
    });
    assert(changePwRes.status === 200, 'PUT /api/users/me/password changes password successfully (HTTP 200)');

    // Verify old password no longer works
    const testOldLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: initialPassword }),
    });
    assert(testOldLogin.status === 401, 'Old password rejected after change (HTTP 401)');

    // Verify new password works
    const testNewLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: updatedPassword }),
    });
    assert(testNewLogin.status === 200, 'New password accepted for login (HTTP 200)');

    // 5.2 Forgot password request
    const forgotRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    });
    const forgotData = await forgotRes.json();
    assert(forgotRes.status === 200, 'POST /api/auth/forgot-password returns HTTP 200');
    assert(Boolean(forgotData.developmentResetToken), 'Forgot password generates secure token in dev mode');
    resetToken = forgotData.developmentResetToken;

    // 5.3 Reset password using token
    const finalPassword = 'Final_Reset_Password_789';
    const resetRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reset_token: resetToken,
        new_password: finalPassword,
        new_password_confirmation: finalPassword,
      }),
    });
    assert(resetRes.status === 200, 'POST /api/auth/reset-password resets password using token (HTTP 200)');

    // Verify login with final reset password
    const testFinalLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: finalPassword }),
    });
    const finalLoginData = await testFinalLogin.json();
    assert(testFinalLogin.status === 200, 'Login with reset password succeeds (HTTP 200)');
    authToken = finalLoginData.token; // Update token
  } catch (err) {
    assert(false, `Password management test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 6. BUSINESS PROFILE MANAGEMENT
  // ------------------------------------------------------------------
  console.log('\n--- 6. BUSINESS PROFILE MANAGEMENT ---');
  try {
    // 6.1 Retrieve business profile
    const bizGetRes = await fetch(`${BASE_URL}/api/business`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const bizGetData = await bizGetRes.json();
    assert(bizGetRes.status === 200, 'GET /api/business returns HTTP 200');
    assert(bizGetData.business.business_name === 'Kripik Tempe Budi Jaya', 'Business profile matches registered name');

    // 6.2 Update business profile
    const bizUpdateRes = await fetch(`${BASE_URL}/api/business`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        business_name: 'Budi Jaya Artisan Snacks',
        business_category: 'Makanan & minuman',
        business_description: 'Camilan tempe organik renyah khas Nusantara.',
        target_audience: 'Keluarga & pecinta kuliner sehat',
        location: 'Yogyakarta, DI Yogyakarta',
        whatsapp_number: '+628123456789',
        instagram: '@budijaya.snack',
      }),
    });
    const bizUpdateData = await bizUpdateRes.json();
    assert(bizUpdateRes.status === 200, 'PUT /api/business updates profile (HTTP 200)');
    assert(bizUpdateData.business.business_name === 'Budi Jaya Artisan Snacks', 'Updated business_name persisted');
    assert(bizUpdateData.business.location === 'Yogyakarta, DI Yogyakarta', 'Updated location persisted');
  } catch (err) {
    assert(false, `Business management test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 7. BRAND IDENTITY SETTINGS & VALIDATION
  // ------------------------------------------------------------------
  console.log('\n--- 7. BRAND IDENTITY SETTINGS ---');
  try {
    // 7.1 Rejection of invalid hex color
    const invalidColorRes = await fetch(`${BASE_URL}/api/business/brand`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ primary_color: 'invalid-non-hex-color' }),
    });
    assert(invalidColorRes.status === 400, 'Rejects invalid hex color format with HTTP 400');

    // 7.2 Successful brand update with valid hex colors
    const brandUpdateRes = await fetch(`${BASE_URL}/api/business/brand`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        brand_name: 'Budi Jaya Organics',
        brand_slogan: 'Renyah Alami dari Hati.',
        primary_color: '#7C9A83',
        secondary_color: '#182B3A',
        accent_color: '#F28C45',
        font_family: 'DM Sans',
        writing_tone: 'Hangat, tulus, dan menenangkan',
        brand_description: 'Brand camilan lokal ramah lingkungan.',
      }),
    });
    const brandUpdateData = await brandUpdateRes.json();
    assert(brandUpdateRes.status === 200, 'PUT /api/business/brand updates brand settings (HTTP 200)');
    assert(brandUpdateData.brand.brand_name === 'Budi Jaya Organics', 'Brand name persisted');
    assert(brandUpdateData.brand.primary_color === '#7C9A83', 'Brand primary_color persisted');

    // 7.3 Retrieve brand
    const brandGetRes = await fetch(`${BASE_URL}/api/business/brand`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const brandGetData = await brandGetRes.json();
    assert(brandGetRes.status === 200, 'GET /api/business/brand returns HTTP 200');
    assert(brandGetData.brand.brand_slogan === 'Renyah Alami dari Hati.', 'Retrieved brand slogan verified');
  } catch (err) {
    assert(false, `Brand management test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // 8. FILE UPLOAD FOUNDATION
  // ------------------------------------------------------------------
  console.log('\n--- 8. FILE UPLOAD INFRASTRUCTURE ---');
  try {
    // 8.1 Unauthorized upload rejection
    const unauthUploadRes = await fetch(`${BASE_URL}/api/business/logo`, {
      method: 'POST',
      body: new FormData(),
    });
    assert(unauthUploadRes.status === 401, 'Rejects unauthorized file upload (HTTP 401)');

    // 8.2 Valid PNG image upload (1x1 transparent PNG)
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const validBlob = new Blob([pngBuffer], { type: 'image/png' });
    const formData = new FormData();
    formData.append('logo', validBlob, 'test-logo.png');

    const uploadRes = await fetch(`${BASE_URL}/api/business/logo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: formData,
    });
    const uploadData = await uploadRes.json();
    assert(uploadRes.status === 200, 'POST /api/business/logo with valid PNG returns HTTP 200');
    assert(uploadData.success === true, 'Upload reports success: true');
    assert(uploadData.logo_url && uploadData.logo_url.startsWith('/uploads/business-logo/'), `File saved to path: ${uploadData.logo_url}`);

    // Verify uploaded file is reachable via static serving
    const staticCheckRes = await fetch(`${BASE_URL}${uploadData.logo_url}`);
    assert(staticCheckRes.status === 200, 'Uploaded file is reachable via public static HTTP route (HTTP 200)');

    // 8.3 Invalid MIME type rejection (text file uploaded as logo)
    const textBlob = new Blob(['invalid binary content'], { type: 'text/plain' });
    const invalidForm = new FormData();
    invalidForm.append('logo', textBlob, 'hack.txt');

    const invalidUploadRes = await fetch(`${BASE_URL}/api/business/logo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: invalidForm,
    });
    assert(invalidUploadRes.status === 400, 'Rejects non-image MIME type upload (HTTP 400)');

    // 8.4 Oversized file rejection (> 2MB for logo)
    const oversizedBuffer = Buffer.alloc(2.5 * 1024 * 1024); // 2.5MB
    const oversizedBlob = new Blob([oversizedBuffer], { type: 'image/png' });
    const oversizedForm = new FormData();
    oversizedForm.append('logo', oversizedBlob, 'large-logo.png');

    const oversizedUploadRes = await fetch(`${BASE_URL}/api/business/logo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
      body: oversizedForm,
    });
    assert(oversizedUploadRes.status === 400, 'Rejects file exceeding size limit with HTTP 400');
  } catch (err) {
    assert(false, `Upload test exception: ${err.message}`);
  }

  // ------------------------------------------------------------------
  // SUMMARY
  // ------------------------------------------------------------------
  console.log('\n========================================================');
  console.log(`📊 TEST SUITE SUMMARY: ${passedTests}/${totalTests} PASSED (${failedTests} FAILED)`);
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
