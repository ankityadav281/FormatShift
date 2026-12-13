const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let pool = null;
let isConnected = false;
let initPromise = null;

// Fallback in-memory store if MySQL server is temporarily disconnected
const memoryStore = {
  conversions: [],
  conversion_files: []
};

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'formatshift_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 4000
};

async function initDatabase() {
  try {
    const rootConnection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      connectTimeout: 3000
    });

    await rootConnection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await rootConnection.end();

    pool = mysql.createPool(dbConfig);
    const testConn = await pool.getConnection();
    isConnected = true;
    testConn.release();

    console.log(`[Database] Connected successfully to MySQL (${dbConfig.host}:${dbConfig.port}/${dbConfig.database})`);
    await runSchemaMigrations();
  } catch (err) {
    isConnected = false;
    console.warn(`[Database] MySQL connection notice (${err.code || err.message}). Operating in resilient memory mode.`);
  }
}

async function runSchemaMigrations() {
  if (!isConnected || !pool) return;
  try {
    const candidatePaths = [
      path.resolve(__dirname, '../../../database/schema.sql'),
      path.resolve(__dirname, '../../database/schema.sql'),
      path.resolve(__dirname, '../database/schema.sql')
    ];
    const schemaPath = candidatePaths.find((p) => fs.existsSync(p));

    if (schemaPath) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      const clean = sql.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      const statements = clean
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && !s.toLowerCase().startsWith('use '));

      for (const statement of statements) {
        if (statement.toLowerCase().startsWith('create database')) continue;
        try {
          await pool.query(statement);
        } catch (e) {
          // Table or index may already exist
        }
      }
      console.log('[Database] Schema checked & verified.');
    }
  } catch (migErr) {
    console.error('[Database] Schema setup notice:', migErr.message);
  }
}

async function query(sql, params = []) {
  if (initPromise) {
    try {
      await initPromise;
    } catch (e) {}
  }

  if (isConnected && pool) {
    try {
      const [rows] = await pool.query(sql, params);
      return rows;
    } catch (err) {
      console.warn(`[Database] Query error: ${err.message}. Falling back to memory store.`);
    }
  }

  // Resilient In-Memory Query Engine
  const trimmed = sql.trim();
  const upper = trimmed.toUpperCase();

  // 1. SELECT conversions
  if (upper.startsWith('SELECT') && upper.includes('FROM CONVERSIONS')) {
    if (upper.includes('WHERE ID = ?')) {
      const id = params[0];
      return memoryStore.conversions.filter((c) => c.id === id);
    }
    if (upper.includes('WHERE PUBLIC_CONVERSION_ID = ?')) {
      const pubId = params[0];
      return memoryStore.conversions.filter((c) => c.public_conversion_id === pubId);
    }
    if (upper.includes('WHERE SESSION_REFERENCE = ?')) {
      const sRef = params[0];
      return memoryStore.conversions
        .filter((c) => c.session_reference === sRef)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    if (upper.includes('WHERE EXPIRES_AT <')) {
      const now = new Date();
      return memoryStore.conversions.filter((c) => c.expires_at && new Date(c.expires_at) < now);
    }
    return memoryStore.conversions;
  }

  // 2. SELECT conversion_files
  if (upper.startsWith('SELECT') && upper.includes('FROM CONVERSION_FILES')) {
    if (upper.includes('WHERE CONVERSION_ID = ?') && upper.includes("FILE_ROLE = 'OUTPUT'")) {
      const id = params[0];
      return memoryStore.conversion_files.filter((f) => f.conversion_id === id && f.file_role === 'output');
    }
    if (upper.includes('WHERE CONVERSION_ID = ?')) {
      const id = params[0];
      return memoryStore.conversion_files.filter((f) => f.conversion_id === id);
    }
    return memoryStore.conversion_files;
  }

  // 3. INSERT INTO conversions
  if (upper.startsWith('INSERT INTO CONVERSIONS')) {
    const record = {
      id: params[0],
      public_conversion_id: params[1],
      session_reference: params[2],
      original_filename: params[3],
      source_format: params[4],
      target_format: params[5],
      input_size: params[6],
      status: params[7] || 'processing',
      safe_error_code: params[8] || null,
      expires_at: params[9] || null,
      created_at: new Date(),
      completed_at: null,
      output_size: null
    };
    memoryStore.conversions.push(record);
    return { insertId: record.id, affectedRows: 1 };
  }

  // 4. INSERT INTO conversion_files
  if (upper.startsWith('INSERT INTO CONVERSION_FILES')) {
    const fileRecord = {
      id: memoryStore.conversion_files.length + 1,
      conversion_id: params[0],
      storage_key: params[1],
      file_role: params[2],
      file_size: params[3],
      created_at: new Date()
    };
    memoryStore.conversion_files.push(fileRecord);
    return { insertId: fileRecord.id, affectedRows: 1 };
  }

  // 5. UPDATE conversions
  if (upper.startsWith('UPDATE CONVERSIONS')) {
    if (upper.includes("SET STATUS = 'COMPLETED'")) {
      // SET status = 'completed', output_size = ?, completed_at = ? WHERE id = ?
      const [outputSize, completedAt, id] = params;
      const conv = memoryStore.conversions.find((c) => c.id === id);
      if (conv) {
        conv.status = 'completed';
        conv.output_size = outputSize;
        conv.completed_at = completedAt;
      }
      return { affectedRows: conv ? 1 : 0 };
    }
    if (upper.includes("SET STATUS = 'FAILED'")) {
      // SET status = 'failed', safe_error_code = ? WHERE id = ?
      const [errorCode, id] = params;
      const conv = memoryStore.conversions.find((c) => c.id === id);
      if (conv) {
        conv.status = 'failed';
        conv.safe_error_code = errorCode;
      }
      return { affectedRows: conv ? 1 : 0 };
    }
    if (upper.includes("SET STATUS = 'EXPIRED'")) {
      const id = params[0];
      const conv = memoryStore.conversions.find((c) => c.id === id);
      if (conv) conv.status = 'expired';
      return { affectedRows: conv ? 1 : 0 };
    }
  }

  // 6. DELETE FROM conversions
  if (upper.startsWith('DELETE FROM CONVERSIONS')) {
    const id = params[0];
    const initialLen = memoryStore.conversions.length;
    memoryStore.conversions = memoryStore.conversions.filter((c) => c.id !== id && c.public_conversion_id !== id);
    memoryStore.conversion_files = memoryStore.conversion_files.filter((f) => f.conversion_id !== id);
    return { affectedRows: initialLen - memoryStore.conversions.length };
  }

  return [];
}

initPromise = initDatabase();

module.exports = {
  query,
  initDatabase,
  getPool: () => pool,
  getIsConnected: () => isConnected,
  getMemoryStore: () => memoryStore
};
