'use strict';

const { failure } = require('../utils/response');

function notFound(req, res) {
  return failure(res, 404, `Endpoint not found: ${req.method} ${req.path}`, 'NOT_FOUND');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  if (error instanceof SyntaxError && 'body' in error) {
    return failure(res, 400, 'Request body is not valid JSON', 'INVALID_JSON');
  }
  if (error && error.code && String(error.code).startsWith('SQLITE_CONSTRAINT')) {
    return failure(res, 409, 'This value is already in use or conflicts with existing data', 'CONFLICT');
  }
  if (error?.name === 'MulterError' && error.code === 'LIMIT_FILE_SIZE') {
    return failure(res, 413, 'The file is too large. Maximum size is 5 MB.', 'FILE_TOO_LARGE');
  }
  if (error?.message === 'Only PDF, JPG and PNG files are allowed') {
    return failure(res, 415, 'Only PDF, JPG and PNG files are allowed', 'INVALID_FILE_TYPE');
  }
  if (error?.name === 'MulterError') {
    return failure(res, 400, 'The upload could not be completed', 'UPLOAD_ERROR');
  }

  console.error('[GramaCare error]', error);
  return failure(res, 500, 'Something went wrong. Please try again.', 'INTERNAL_ERROR');
}

module.exports = { notFound, errorHandler };
