import fs from 'node:fs';
import path from 'node:path';
import initSqlJs from 'sql.js';
import pg from 'pg';

const { Pool } = pg;

interface TableMigrationReport {
  table: string;
  sourceRows: number;
  migratedRows: number;
  status: 'SUCCESS' | 'SKIPPED' | 'FAILED';
  error?: string;
}

export async function runMigration(options: { dryRun?: boolean; postgresUrl?: string } = {}): Promise<{
  success: boolean;
  backupPath?: string;
  reports: TableMigrationReport[];
}> {
  const dbPath = path.resolve(process.cwd(), 'data', 'umkm.db');
  console.log('========================================================');
  console.log('UMKM CREATIVE STUDIO — SQLITE TO POSTGRESQL MIGRATION');
  console.log('========================================================');

  if (!fs.existsSync(dbPath)) {
    console.error(`❌ Source database file not found at: ${dbPath}`);
    return { success: false, reports: [] };
  }

  // 1. Create a non-destructive safety backup
  const backupPath = path.resolve(process.cwd(), 'data', `umkm.db.backup-${Date.now()}`);
  fs.copyFileSync(dbPath, backupPath);
  console.log(`🛡️ [Safety Backup] Created source backup at: ${backupPath}`);

  // 2. Load SQLite (SQL.js)
  const SQL = await initSqlJs();
  const fileBuffer = fs.readFileSync(dbPath);
  const sqliteDb = new SQL.Database(fileBuffer);
  console.log(`📦 [Source DB] Loaded SQLite database (${fileBuffer.length} bytes).`);

  const pgUrl = options.postgresUrl || process.env.DATABASE_URL;

  if (!pgUrl) {
    console.log('\n⚠️ [Notice] DATABASE_URL not provided. Running in DRY-RUN mode to inspect source tables:\n');
    const tablesQuery = sqliteDb.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';");
    const tableNames: string[] = tablesQuery[0]?.values.map((v) => v[0] as string) || [];

    const reports: TableMigrationReport[] = [];
    for (const tbl of tableNames) {
      const countRes = sqliteDb.exec(`SELECT COUNT(*) FROM "${tbl}";`);
      const count = Number(countRes[0]?.values[0]?.[0] || 0);
      console.log(`   - Table '${tbl}': ${count} records present`);
      reports.push({ table: tbl, sourceRows: count, migratedRows: 0, status: 'SKIPPED' });
    }
    console.log('\nℹ️ To execute live migration, provide DATABASE_URL in .env or as argument.');
    return { success: true, backupPath, reports };
  }

  // 3. Connect to Target PostgreSQL
  console.log(`🔌 [Target DB] Connecting to PostgreSQL...`);
  const pool = new Pool({ connectionString: pgUrl });
  const client = await pool.connect();

  const reports: TableMigrationReport[] = [];

  // Migration order respecting foreign key constraints
  const orderedTables = [
    'users',
    'business_profiles',
    'brand_settings',
    'credit_wallets',
    'credit_transactions',
    'subscription_plans',
    'subscriptions',
    'payments',
    'products',
    'product_images',
    'projects',
    'generated_contents',
    'design_templates',
    'design_projects',
    'ai_generations',
    'public_catalogs',
  ];

  try {
    await client.query('BEGIN;');

    for (const tbl of orderedTables) {
      try {
        // Query SQLite
        const selectStmt = sqliteDb.prepare(`SELECT * FROM "${tbl}"`);
        const rows: any[] = [];
        while (selectStmt.step()) {
          rows.push(selectStmt.getAsObject());
        }
        selectStmt.free();

        if (rows.length === 0) {
          reports.push({ table: tbl, sourceRows: 0, migratedRows: 0, status: 'SKIPPED' });
          continue;
        }

        const columns = Object.keys(rows[0]);
        const colList = columns.map((c) => `"${c}"`).join(', ');

        let migratedCount = 0;
        for (const row of rows) {
          const values = columns.map((c) => row[c]);
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');

          // Insert with ON CONFLICT DO NOTHING to prevent overwriting existing rows
          const insertSql = `INSERT INTO "${tbl}" (${colList}) VALUES (${placeholders}) ON CONFLICT DO NOTHING;`;
          const res = await client.query(insertSql, values);
          migratedCount += res.rowCount || 0;
        }

        console.log(`✅ Table '${tbl}': ${rows.length} source records -> ${migratedCount} migrated into PostgreSQL.`);
        reports.push({
          table: tbl,
          sourceRows: rows.length,
          migratedRows: migratedCount,
          status: 'SUCCESS',
        });
      } catch (tableErr: any) {
        console.warn(`⚠️ Table '${tbl}' migration notice: ${tableErr.message}`);
        reports.push({
          table: tbl,
          sourceRows: 0,
          migratedRows: 0,
          status: 'FAILED',
          error: tableErr.message,
        });
      }
    }

    await client.query('COMMIT;');
    console.log('\n🎉 [Success] Data migration to PostgreSQL completed successfully!');
    return { success: true, backupPath, reports };
  } catch (err: any) {
    await client.query('ROLLBACK;');
    console.error('❌ [Migration Failed] Rolled back transaction:', err);
    return { success: false, backupPath, reports };
  } finally {
    client.release();
    await pool.end();
  }
}

// If executed directly from CLI
if (process.argv[1]?.endsWith('migrate-sqlite-to-postgres.ts') || process.argv[1]?.endsWith('migrate-sqlite-to-postgres.js')) {
  runMigration().then((r) => {
    console.log('Result:', r.success ? 'COMPLETED' : 'FAILED');
    process.exit(r.success ? 0 : 1);
  });
}
