'use strict';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function fail(status, message) {
  throw new HttpError(status, message);
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function errorMiddleware(err, req, res, _next) {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).set('Cache-Control', 'no-store').json({ error: 'Request too large' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).set('Cache-Control', 'no-store').json({ error: 'Invalid JSON' });
  }
  const status = err && Number.isInteger(err.status) ? err.status : 500;
  if (status >= 500) console.error('[QuizArena Error]', err);
  res.status(status).set('Cache-Control', 'no-store').json({
    error: status < 500 || err?.expose ? err.message : (err?.status ? err.message : 'Server error'),
  });
}

module.exports = {
  HttpError,
  fail,
  asyncHandler,
  errorMiddleware,
};
