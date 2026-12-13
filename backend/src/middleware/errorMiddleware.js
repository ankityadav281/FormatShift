const multer = require('multer');

function errorHandler(err, req, res, next) {
  // Never expose raw stack traces or internal filesystem paths to client
  let statusCode = err.status || err.statusCode || 500;
  let errorCode = err.code || 'INTERNAL_ERROR';
  let clientMessage = err.message || 'An unexpected error occurred during processing.';

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = process.env.MAX_FILE_SIZE_MB || 50;
      errorCode = 'FILE_TOO_LARGE';
      clientMessage = `File exceeds the maximum permitted size limit of ${maxMb}MB.`;
    } else {
      errorCode = 'UPLOAD_ERROR';
      clientMessage = `File upload failed: ${err.message}`;
    }
  }

  // Sanitize internal server paths from error message if any leaked
  if (typeof clientMessage === 'string') {
    clientMessage = clientMessage.replace(/([A-Za-z]:\\[^"'\s]+|\/[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)+)/g, '[internal path]');
  }

  return res.status(statusCode).json({
    success: false,
    message: clientMessage,
    error: {
      code: errorCode,
      message: clientMessage
    }
  });
}

function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Resource not found: ${req.method} ${req.originalUrl}`,
    error: {
      code: 'NOT_FOUND',
      message: `The requested endpoint does not exist.`
    }
  });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
