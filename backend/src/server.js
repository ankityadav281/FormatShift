const http = require('http');
const app = require('./app');
const { startCleanupCron } = require('./services/cleanupService');
const { getPool } = require('./config/database');
require('dotenv').config();

const PORT = parseInt(process.env.PORT, 10) || 5000;

const server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 FormatShift Backend running on port ${PORT}`);
  console.log(`🔗 API Base: http://localhost:${PORT}/api`);
  console.log(`📁 File Retention: ${process.env.FILE_RETENTION_MINUTES || process.env.RETENTION_PERIOD_MINUTES || 60} minutes`);
  console.log(`🛡️ Anonymous-Only Conversion Engine Active`);
  console.log(`===============================================`);

  // Start background file retention and cleanup daemon
  startCleanupCron();
});

// Graceful shutdown handling
function handleShutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    console.log('[Server] HTTP server closed.');
    const pool = getPool();
    if (pool) {
      try {
        await pool.end();
        console.log('[Database] MySQL connection pool closed.');
      } catch (e) {}
    }
    process.exit(0);
  });

  // Force shutdown after 10s if hanging connections remain
  setTimeout(() => {
    console.error('[Server] Forced exit after timeout.');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
