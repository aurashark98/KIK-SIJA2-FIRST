import bcrypt from 'bcryptjs';
import { dbGet, dbQuery, dbRun, getDatabase } from './database.js';

export async function initSchema(): Promise<void> {
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'USER',
      account_status TEXT NOT NULL DEFAULT 'ACTIVE',
      reset_token TEXT,
      reset_token_expires TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS business_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      business_name TEXT NOT NULL,
      business_slug TEXT UNIQUE,
      business_category TEXT NOT NULL,
      description TEXT,
      product_category TEXT,
      target_audience TEXT,
      logo_url TEXT,
      business_contact TEXT,
      location TEXT,
      instagram TEXT,
      whatsapp TEXT,
      whatsapp_number TEXT,
      social_media_links TEXT,
      tone TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS brand_settings (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES business_profiles(id) ON DELETE CASCADE,
      brand_name TEXT NOT NULL,
      brand_logo TEXT,
      slogan TEXT,
      primary_color TEXT NOT NULL DEFAULT '#7C9A83',
      secondary_color TEXT DEFAULT '#182B3A',
      accent_color TEXT DEFAULT '#F28C45',
      secondary_colors TEXT DEFAULT '["#182B3A","#F8F5EF","#F28C45","#D8AC87"]',
      font_family TEXT DEFAULT 'DM Sans',
      logo_url TEXT,
      tone_voice TEXT DEFAULT 'Hangat, tulus, dan menenangkan',
      brand_description TEXT,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL DEFAULT 0,
      formatted_price TEXT,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      image_url TEXT,
      is_featured INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      original_filename TEXT,
      file_size INTEGER,
      mime_type TEXT,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      thumbnail_url TEXT,
      data TEXT,
      status TEXT DEFAULT 'COMPLETED',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS generated_contents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      tone TEXT NOT NULL,
      objective TEXT NOT NULL,
      target_audience TEXT,
      results_json TEXT NOT NULL,
      version INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS design_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      preview_url TEXT,
      config_json TEXT NOT NULL,
      is_premium INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS design_projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      template_id TEXT,
      canvas_data TEXT NOT NULL,
      export_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS ai_generations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      service_type TEXT NOT NULL,
      prompt_input TEXT NOT NULL,
      output_result TEXT NOT NULL,
      credits_used INTEGER NOT NULL DEFAULT 1,
      status TEXT DEFAULT 'SUCCESS',
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS credit_wallets (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      balance INTEGER NOT NULL DEFAULT 50,
      monthly_quota INTEGER NOT NULL DEFAULT 100,
      quota_reset_date TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS credit_transactions (
      id TEXT PRIMARY KEY,
      wallet_id TEXT NOT NULL REFERENCES credit_wallets(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      balance_after INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS subscription_plans (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      period TEXT NOT NULL DEFAULT 'monthly',
      monthly_credits INTEGER NOT NULL,
      features_json TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    )`,
    `CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL REFERENCES subscription_plans(id),
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      current_period_start TEXT NOT NULL,
      current_period_end TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'IDR',
      status TEXT NOT NULL DEFAULT 'PENDING',
      provider TEXT NOT NULL DEFAULT 'PAYMENT_ABSTRACTION',
      transaction_id TEXT,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS public_catalogs (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      cover_image TEXT,
      theme_color TEXT DEFAULT '#7C9A83',
      whatsapp_number TEXT,
      is_published INTEGER NOT NULL DEFAULT 1,
      view_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
  ];

  for (const tableSql of tables) {
    await dbRun(tableSql);
  }

  // Safe non-destructive column migrations for existing databases
  const columnMigrations = [
    { table: 'users', col: 'account_status TEXT NOT NULL DEFAULT "ACTIVE"' },
    { table: 'users', col: 'reset_token TEXT' },
    { table: 'users', col: 'reset_token_expires TEXT' },
    { table: 'business_profiles', col: 'business_slug TEXT' },
    { table: 'business_profiles', col: 'business_contact TEXT' },
    { table: 'business_profiles', col: 'whatsapp_number TEXT' },
    { table: 'business_profiles', col: 'social_media_links TEXT' },
    { table: 'brand_settings', col: 'brand_logo TEXT' },
    { table: 'brand_settings', col: 'secondary_color TEXT DEFAULT "#182B3A"' },
    { table: 'brand_settings', col: 'accent_color TEXT DEFAULT "#F28C45"' },
    { table: 'brand_settings', col: 'brand_description TEXT' },
    { table: 'ai_generations', col: 'provider_name TEXT' },
    { table: 'ai_generations', col: 'model_identifier TEXT' },
    { table: 'ai_generations', col: 'error_message TEXT' },
    { table: 'ai_generations', col: 'project_id TEXT' },
    { table: 'ai_generations', col: 'metadata TEXT' },
    { table: 'generated_contents', col: 'title TEXT' },
    { table: 'generated_contents', col: 'headline TEXT' },
    { table: 'generated_contents', col: 'caption TEXT' },
    { table: 'generated_contents', col: 'hashtags_json TEXT' },
    { table: 'generated_contents', col: 'call_to_action TEXT' },
    { table: 'generated_contents', col: 'updated_at TEXT' },
  ];

  for (const m of columnMigrations) {
    try {
      await dbRun(`ALTER TABLE ${m.table} ADD COLUMN ${m.col}`);
    } catch {
      // Column already exists or table up-to-date
    }
  }

  // Safe index creation (run AFTER all tables and columns exist)
  const indexes = [
    `CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`,
    `CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users(reset_token)`,
    `CREATE INDEX IF NOT EXISTS idx_business_user ON business_profiles(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_business_slug ON business_profiles(business_slug)`,
    `CREATE INDEX IF NOT EXISTS idx_brand_business ON brand_settings(business_id)`,
    `CREATE INDEX IF NOT EXISTS idx_products_user ON products(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)`,
    `CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id)`,
    `CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_catalog_slug ON public_catalogs(slug)`,
    `CREATE INDEX IF NOT EXISTS idx_credit_user ON credit_transactions(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_ai_user ON ai_generations(user_id)`
  ];

  for (const idxSql of indexes) {
    try {
      await dbRun(idxSql);
    } catch {
      // Index creation safe fallback
    }
  }

  await seedDatabase();
}

async function seedDatabase(): Promise<void> {
  const existingPlans = await dbQuery('SELECT COUNT(*) as count FROM subscription_plans');
  if (Number(existingPlans[0]?.count || 0) === 0) {
    // Seed Subscription Plans
    await dbRun(
      `INSERT INTO subscription_plans (id, slug, name, price, period, monthly_credits, features_json, is_active) VALUES
      (?, ?, ?, ?, ?, ?, ?, ?),
      (?, ?, ?, ?, ?, ?, ?, ?),
      (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'plan_free', 'gratis', 'Paket Gratis', 0, 'monthly', 15,
        JSON.stringify([
          '15 kredit AI per bulan',
          'Akses Studio Foto AI & Copywriting dasar',
          'Template desain standar',
          'Katalog produk hingga 5 produk',
          'Ekspor kualitas standar'
        ]), 1,
        'plan_creator', 'kreator', 'Kreator', 49000, 'monthly', 100,
        JSON.stringify([
          '100 kredit AI setiap bulan',
          'Semua studio dan template premium',
          'Ekspor resolusi tinggi, tanpa watermark',
          'Katalog digital tak terbatas & link kustom',
          'Penyimpanan proyek permanen',
          'Dukungan prioritas tim kreatif'
        ]), 1,
        'plan_pro', 'studio-pro', 'Studio Pro', 99000, 'monthly', 300,
        JSON.stringify([
          '300 kredit AI setiap bulan',
          'Semua fitur Kreator',
          'Multi-user brand collaboration',
          'Batch image processing',
          'Akses awal model AI terbaru',
          'Konsultasi strategi konten bulanan'
        ]), 1
      ]
    );

    // Seed Design Templates
    await dbRun(
      `INSERT INTO design_templates (id, name, category, preview_url, config_json, is_premium, created_at) VALUES
      (?, ?, ?, ?, ?, ?, ?),
      (?, ?, ?, ?, ?, ?, ?),
      (?, ?, ?, ?, ?, ?, ?),
      (?, ?, ?, ?, ?, ?, ?)`,
      [
        'tmpl_1', 'Botanical Story', 'Instagram Post', '/images/rona-studio.png',
        JSON.stringify({ defaultHeadline: "Alami.\nUntuk dirimu.", defaultSubline: "Ritual sederhana. Kebaikan yang terasa.", theme: "minimal" }), 0, new Date().toISOString(),
        'tmpl_2', 'The Good Things', 'Instagram Post', '/images/rona-studio.png',
        JSON.stringify({ defaultHeadline: "Good things.\nBetter skin.", defaultSubline: "Dibuat dengan bahan pilihan terbaik.", theme: "modern" }), 0, new Date().toISOString(),
        'tmpl_3', 'Fresh Arrivals', 'Instagram Post', '/images/rona-studio.png',
        JSON.stringify({ defaultHeadline: "Halo,\nkebaikan baru.", defaultSubline: "Koleksi teranyar untuk harimu.", theme: "fresh" }), 0, new Date().toISOString(),
        'tmpl_4', 'Weekend Treat', 'Instagram Story', '/images/rona-studio.png',
        JSON.stringify({ defaultHeadline: "Waktu untuk\ndirimu.", defaultSubline: "Manjakan dirimu akhir pekan ini.", theme: "warm" }), 1, new Date().toISOString()
      ]
    );
  }

  // Seed default Demo User (Adinda Nabila / Rona Botanicals)
  const existingUser = await dbGet('SELECT id FROM users WHERE email = ?', ['adinda@ronabotanicals.id']);
  if (!existingUser) {
    const userId = 'usr_adinda_demo';
    const passwordHash = await bcrypt.hash('password123', 10);
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO users (id, email, password_hash, full_name, phone, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'adinda@ronabotanicals.id', passwordHash, 'Adinda Nabila', '+62 812 3456 7890', 'USER', now, now]
    );

    const businessId = 'biz_rona_demo';
    await dbRun(
      `INSERT INTO business_profiles (id, user_id, business_name, business_category, description, product_category, target_audience, logo_url, location, instagram, whatsapp, tone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        businessId,
        userId,
        'Rona Botanicals',
        'Kecantikan & perawatan',
        'Rona Botanicals adalah brand skincare lokal yang percaya pada kebaikan bahan alami. Dibuat dengan perhatian, untuk ritual merawat diri yang lebih bermakna.',
        'Skincare Alami',
        'Perempuan 20–35 tahun yang peduli pada kecantikan alami dan keberlanjutan',
        null,
        'Bandung, Jawa Barat',
        '@ronabotanicals',
        '+62 812 3456 7890',
        'Hangat, tulus, dan menenangkan',
        now,
        now
      ]
    );

    await dbRun(
      `INSERT INTO brand_settings (id, business_id, brand_name, slogan, primary_color, secondary_colors, font_family, tone_voice, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'brand_rona_demo',
        businessId,
        'Rona Botanicals',
        'Natural care. Thoughtfully made.',
        '#7C9A83',
        JSON.stringify(['#182B3A', '#F8F5EF', '#F28C45', '#D8AC87', '#252525']),
        'DM Sans',
        'Hangat, tulus, dan menenangkan',
        now
      ]
    );

    // Wallet with 85 credits
    const walletId = 'wallet_adinda';
    const nextMonth = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    await dbRun(
      `INSERT INTO credit_wallets (id, user_id, balance, monthly_quota, quota_reset_date, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [walletId, userId, 85, 100, nextMonth, now]
    );

    await dbRun(
      `INSERT INTO credit_transactions (id, wallet_id, user_id, amount, type, description, balance_after, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['tx_init', walletId, userId, 100, 'RESET', 'Alokasi kredit bulanan Paket Kreator', 100, now]
    );

    // Initial products
    const initialProducts = [
      { id: 'prod_1', name: 'Rona Botanical Serum', desc: 'Serum wajah dengan 5 ekstrak tumbuhan lokal. Menutrisi mendalam tanpa rasa lengket.', price: 149000, fprice: 'Rp 149.000', cat: 'Skincare', img: '/images/rona-studio.png' },
      { id: 'prod_2', name: 'Calming Cleansing Foam', desc: 'Pembersih wajah berbusa lembut dengan ekstrak chamomile dan oat yang menenangkan kulit.', price: 89000, fprice: 'Rp 89.000', cat: 'Skincare', img: '/images/rona-studio.png' },
      { id: 'prod_3', name: 'Hydra Balance Face Mist', desc: 'Kesegaran instan untuk harimu yang padat. Melembapkan, mengunci makeup, dan mendinginkan.', price: 65000, fprice: 'Rp 65.000', cat: 'Skincare', img: '/images/rona-studio.png' },
      { id: 'prod_4', name: 'Barrier Restoring Cream', desc: 'Krim pelembap kaya ceramide nabati. Menjaga elastisitas dan melindungi skin barrier.', price: 125000, fprice: 'Rp 125.000', cat: 'Skincare', img: '/images/rona-studio.png' }
    ];

    for (const p of initialProducts) {
      await dbRun(
        `INSERT INTO products (id, user_id, name, description, price, formatted_price, category, status, image_url, is_featured, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [p.id, userId, p.name, p.desc, p.price, p.fprice, p.cat, 'ACTIVE', p.img, now, now]
      );
    }

    // Public catalog
    await dbRun(
      `INSERT INTO public_catalogs (id, user_id, slug, title, description, cover_image, theme_color, whatsapp_number, is_published, view_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 142, ?, ?)`,
      [
        'cat_rona',
        userId,
        'rona-botanicals',
        'Rona Botanicals — Katalog Resmi',
        'Rangkaian perawatan kulit alami dari bahan botanikal pilihan Indonesia. Pesan langsung via WhatsApp.',
        '/images/rona-studio.png',
        '#7C9A83',
        '6281234567890',
        now,
        now
      ]
    );

    // Initial projects
    const demoProjects = [
      { id: 'proj_1', name: 'Rona — Botanical Series', type: 'Foto Produk', img: '/images/rona-studio.png' },
      { id: 'proj_2', name: 'Kopi pagi, cerita baru', type: 'Desain Promosi', img: '/images/rona-studio.png' },
      { id: 'proj_3', name: 'Cerita di setiap tetes', type: 'Copywriting', img: '/images/rona-studio.png' }
    ];

    for (const dp of demoProjects) {
      await dbRun(
        `INSERT INTO projects (id, user_id, name, type, thumbnail_url, data, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', ?, ?)`,
        [dp.id, userId, dp.name, dp.type, dp.img, JSON.stringify({ note: 'Demo starter project' }), now, now]
      );
    }
  }

  // Seed default Admin User
  const existingAdmin = await dbGet('SELECT id FROM users WHERE email = ?', ['admin@umkmcreative.studio']);
  if (!existingAdmin) {
    const adminId = 'usr_admin_master';
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO users (id, email, password_hash, full_name, phone, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [adminId, 'admin@umkmcreative.studio', adminPasswordHash, 'Administrator UMKM', '+62 811 0000 9999', 'ADMIN', now, now]
    );

    const nextMonth = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    await dbRun(
      `INSERT INTO credit_wallets (id, user_id, balance, monthly_quota, quota_reset_date, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['wallet_admin', adminId, 9999, 9999, nextMonth, now]
    );
  }
}
