const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');

// Configure bundled FFmpeg binary if available
let ffmpegAvailable = null;
try {
  const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
  if (ffmpegInstaller && ffmpegInstaller.path && fs.existsSync(ffmpegInstaller.path)) {
    ffmpeg.setFfmpegPath(ffmpegInstaller.path);
    ffmpegAvailable = true;
  }
} catch (e) {
  // Fall back to system path check
}

/**
 * Checks if FFmpeg is installed and accessible
 */
async function checkFFmpegAvailability() {
  if (ffmpegAvailable !== null) return ffmpegAvailable;
  return new Promise((resolve) => {
    ffmpeg.getAvailableCodecs((err) => {
      ffmpegAvailable = !err;
      resolve(ffmpegAvailable);
    });
  });
}

/**
 * Converts Audio & Video using FFmpeg
 * Supports:
 * - WAV <-> MP3
 * - MP3 / WAV -> OGG
 * - MP4 / WebM -> MP3 (audio extraction)
 */
async function convertMedia(inputPath, outputPath, targetFormat) {
  const isAvailable = await checkFFmpegAvailability();
  if (!isAvailable) {
    throw new Error(
      'FFmpeg is not available on this server. Media conversions require the FFmpeg processing engine.'
    );
  }

  const normTarget = targetFormat.toLowerCase().replace('.', '');

  return new Promise((resolve, reject) => {
    let command = ffmpeg(inputPath);

    if (normTarget === 'mp3') {
      command = command
        .toFormat('mp3')
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .noVideo();
    } else if (normTarget === 'wav') {
      command = command
        .toFormat('wav')
        .audioCodec('pcm_s16le')
        .noVideo();
    } else if (normTarget === 'ogg') {
      command = command
        .toFormat('ogg')
        .audioCodec('libvorbis')
        .noVideo();
    } else {
      command = command.toFormat(normTarget);
    }

    // Set maximum conversion processing timeout (45 seconds)
    const timeout = setTimeout(() => {
      try {
        command.kill('SIGKILL');
      } catch (e) {}
      reject(new Error('Media conversion exceeded maximum duration limit of 45 seconds.'));
    }, 45000);

    command
      .on('end', () => {
        clearTimeout(timeout);
        if (fs.existsSync(outputPath)) {
          const stats = fs.statSync(outputPath);
          resolve({
            outputPath,
            outputSize: stats.size
          });
        } else {
          reject(new Error('FFmpeg finished processing but output file was not produced.'));
        }
      })
      .on('error', (err) => {
        clearTimeout(timeout);
        reject(new Error(`FFmpeg media processing failed: ${err.message}`));
      })
      .save(outputPath);
  });
}

module.exports = {
  convertMedia,
  checkFFmpegAvailability
};
