const { convertMedia, checkFFmpegAvailability } = require('./audioConverter');

/**
 * Delegates video operations and audio extraction to media conversion engine
 */
async function convertVideo(inputPath, outputPath, targetFormat) {
  return convertMedia(inputPath, outputPath, targetFormat);
}

module.exports = {
  convertVideo,
  checkFFmpegAvailability
};

