'use strict';

/** Consistent API envelope used by every endpoint. */
function success(res, data = null, message = 'OK', status = 200) {
  return res.status(status).json({ success: true, message, data });
}

function failure(res, status = 400, message = 'Request could not be completed', code = 'BAD_REQUEST', details = null) {
  const body = { success: false, error: { code, message } };
  if (details) body.error.details = details;
  return res.status(status).json(body);
}

module.exports = { success, failure };
