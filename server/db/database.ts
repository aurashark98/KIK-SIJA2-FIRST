import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import pg from 'pg';

const { Pool } = pg;

export type DatabaseEngine = 'postgres' | 'sqlite';

let activeEngine: DatabaseEngine = 'sqlite';
let pgPool: pg.Pool | null = null;
let sqlJsInstance: SqlJsDatabase | null = null;

const dbFilePath = path.resolve(process.cwd(), 'data', 'umkm.db');

export interface QueryResult<T = any> {
  rows: T[];
}

/**
 * Convert standard '?' positional placeholders to PostgreSQL '$1, $2, ...' placeholders
 */
export function convertPlaceholders(sql: string): string {
  let paramIndex = 1;
  return sql.replace(/\?/g, () => `$${paramIndex++}`);
}

/**
 * Initialize and get the database connection.
 * Attempts PostgreSQL first if DATABASE_URL is configured.
 * Automatically falls back to SQL.js (WebAssembly SQLite) if PostgreSQL is not available.
 */
export async function getDatabase(): Promise<{ engine: DatabaseEngine; db?: SqlJsDatabase; pool?: pg.Pool }> {
  // If already initialized, return cached instance
  if (activeEngine === 'postgres' && pgPool) {
    return { engine: 'postgres', pool: pgPool };
  }
  if (activeEngine === 'sqlite' && sqlJsInstance) {
    return { engine: 'sqlite', db: sqlJsInstance };
  }

  const databaseUrl = process.env.DATABASE_URL;
  const forceSqlite = process.env.USE_SQLITE_FALLBACK === 'true';

  // 1. Attempt PostgreSQL connection if configured and not explicitly forced to SQLite
  if (databaseUrl && !forceSqlite) {
    try {
      const pool = new Pool({
        connectionString: databaseUrl,
        ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : undefined,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      });

      // Probe connection
      const client = await pool.connect();
      await client.query('SELECT 1 AS probe;');
      client.release();

      pgPool = pool;
      activeEngine = 'postgres';
      console.log('✅ [Database] Connected to PostgreSQL database pool.');
      return { engine: 'postgres', pool: pgPool };
    } catch (err: any) {
      console.warn(`⚠️ [Database] PostgreSQL connection failed (${err.message}). Falling back to SQLite/SQL.js.`);
    }
  }

  // 2. Fallback to SQL.js (SQLite WebAssembly)
  activeEngine = 'sqlite';
  const SQL = await initSqlJs();
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    sqlJsInstance = new SQL.Database(fileBuffer);
  } else {
    sqlJsInstance = new SQL.Database();
  }

  // Enable foreign keys in SQLite
  sqlJsInstance.run('PRAGMA foreign_keys = ON;');
  console.log(`📁 [Database] Using SQL.js WebAssembly engine with persistence at: ${dbFilePath}`);
  return { engine: 'sqlite', db: sqlJsInstance };
}

let inTransaction = false;

/**
 * Persist SQLite database state to disk (only relevant for SQL.js)
 */
export function saveDatabase(): void {
  if (activeEngine !== 'sqlite' || !sqlJsInstance || inTransaction) return;
  try {
    const data = sqlJsInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbFilePath, buffer);
  } catch {
    // Ignore SQLite busy state
  }
}

/**
 * Execute DML / DDL statement without returning rows
 */
export async function dbRun(sql: string, params: any[] = []): Promise<void> {
  const { engine, pool, db } = await getDatabase();

  if (engine === 'postgres' && pool) {
    const pgSql = convertPlaceholders(sql);
    await pool.query(pgSql, params);
  } else if (db) {
    db.run(sql, params);
    saveDatabase();
  }
}

/**
 * Query multiple rows
 */
export async function dbQuery<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const { engine, pool, db } = await getDatabase();

  if (engine === 'postgres' && pool) {
    const pgSql = convertPlaceholders(sql);
    const result = await pool.query(pgSql, params);
    return result.rows as T[];
  }

  if (db) {
    const stmt = db.prepare(sql);
    if (params && params.length > 0) {
      stmt.bind(params);
    }
    const results: T[] = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject() as unknown as T);
    }
    stmt.free();
    return results;
  }

  return [];
}

/**
 * Query a single row or null
 */
export async function dbGet<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await dbQuery<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Run operations inside an atomic transaction
 */
export async function dbTransaction<T>(fn: () => Promise<T>): Promise<T> {
  const { engine, pool, db } = await getDatabase();

  if (engine === 'postgres' && pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn();
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  if (db) {
    if (inTransaction) {
      return await fn();
    }
    inTransaction = true;
    db.run('BEGIN TRANSACTION;');
    try {
      const result = await fn();
      db.run('COMMIT;');
      inTransaction = false;
      saveDatabase();
      return result;
    } catch (err) {
      try {
        db.run('ROLLBACK;');
      } catch {}
      inTransaction = false;
      throw err;
    }
  }

  return fn();
}

/**
 * Check which database engine is currently active
 */
export function getActiveEngine(): DatabaseEngine {
  return activeEngine;
}

/**
 * Gracefully disconnect or save on application shutdown
 */
export async function closeDatabase(): Promise<void> {
  if (activeEngine === 'postgres' && pgPool) {
    await pgPool.end();
    pgPool = null;
  } else if (activeEngine === 'sqlite' && sqlJsInstance) {
    saveDatabase();
    sqlJsInstance.close();
    sqlJsInstance = null;
  }
}
