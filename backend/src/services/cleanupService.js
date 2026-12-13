const fs = require('fs');
const path = require('path');
const db = require('../config/database');
const { UPLOADS_DIR, CONVERTED_DIR, safeDeleteFile } = require('./storageService');
require('dotenv').config();

const CLEANUP_INTERVAL_MINUTES = parseInt(process.env.CLEANUP_INTERVAL_MINUTES, 10) || 10;
const RETENTION_PERIOD_MINUTES = parseInt(process.env.FILE_RETENTION_MINUTES || process.env.RETENTION_PERIOD_MINUTES, 10) || 60;

/**
 * Runs an automated sweep to purge expired conversion files and orphan temporary storage
 */
async function runCleanupJob() {
  const now = new Date();
  let deletedFilesCount = 0;
  let expiredConversionsCount = 0;

  try {
    // 1. Identify expired conversions in database
    const expiredConversions = await db.query(
      "SELECT id FROM conversions WHERE expires_at IS NOT NULL AND expires_at < ? AND status != 'expired'",
      [now]
    );

    for (const conv of expiredConversions || []) {
      const files = await db.query(
        'SELECT storage_key, file_role FROM conversion_files WHERE conversion_id = ?',
        [conv.id]
      );

      for (const file of files || []) {
        const targetDir = file.file_role === 'input' ? UPLOADS_DIR : CONVERTED_DIR;
        const filePath = path.join(targetDir, file.storage_key);
        if (safeDeleteFile(filePath)) {
          deletedFilesCount++;
        }
      }

      await db.query("UPDATE conversions SET status = 'expired' WHERE id = ?", [conv.id]);
      expiredConversionsCount++;
    }

    // 2. Scan physical directories for orphaned files older than retention limit
    const maxAgeMs = (RETENTION_PERIOD_MINUTES + 10) * 60 * 1000;
    const sweepDir = (dir) => {
      if (!fs.existsSync(dir)) return;
      const files = fs.readdirSync(dir);
      for (const file of files) {
        if (file === '.gitkeep') continue;
        const fullPath = path.join(dir, file);
        try {
          const stats = fs.statSync(fullPath);
          if (now.getTime() - stats.mtimeMs > maxAgeMs) {
            if (stats.isDirectory()) {
              fs.rmSync(fullPath, { recursive: true, force: true });
            } else {
              fs.unlinkSync(fullPath);
              deletedFilesCount++;
            }
          }
        } catch (e) {}
      }
    };

    sweepDir(UPLOADS_DIR);
    sweepDir(CONVERTED_DIR);

    if (deletedFilesCount > 0 || expiredConversionsCount > 0) {
      console.log(
        `[Cleanup Service] Sweep completed: ${deletedFilesCount} temporary files removed, ${expiredConversionsCount} conversion records expired.`
      );
    }
  } catch (err) {
    console.error('[Cleanup Service] Sweep encounter:', err.message);
  }
}

function startCleanupCron() {
  // Run once shortly after startup (after 5 seconds)
  setTimeout(() => {
    runCleanupJob();
  }, 5000);

  // Then schedule periodic sweep
  const intervalMs = CLEANUP_INTERVAL_MINUTES * 60 * 1000;
  setInterval(runCleanupJob, intervalMs);
  console.log(`[Cleanup Service] Automatic retention cleanup scheduled (Every ${CLEANUP_INTERVAL_MINUTES} min, retention: ${RETENTION_PERIOD_MINUTES} min).`);
}

module.exports = {
  runCleanupJob,
  startCleanupCron,
  startCleanupScheduler: startCleanupCron
};
