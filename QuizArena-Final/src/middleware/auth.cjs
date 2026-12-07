'use strict';

const config = require('../config.cjs');
const userRepo = require('../data/userRepository.cjs');

function extractCookieToken(req) {
  const cookieHeader = req.headers.cookie || '';
  return cookieHeader.match(/(?:^|;\s*)qa=([a-f0-9]{64})(?:;|$)/)?.[1] || null;
}

function writeSessionCookie(res, rawToken, remember = false) {
  const parts = [`qa=${rawToken}`, 'HttpOnly', 'SameSite=Strict', 'Path=/'];
  if (remember) parts.push('Max-Age=2592000');
  if (config.SECURE_COOKIE) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'qa=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
}

function attachUser(req, _res, next) {
  const rawToken = extractCookieToken(req);
  req.sessionToken = rawToken;
  req.user = userRepo.findUserBySessionToken(rawToken);
  next();
}

function ensureUserOrGuest(req, res, next) {
  if (!req.user) {
    const guest = userRepo.createGuestUser();
    const { rawToken } = userRepo.createSession(guest.id, true);
    writeSessionCookie(res, rawToken, true);
    req.user = guest;
  }
  next();
}

module.exports = {
  extractCookieToken,
  writeSessionCookie,
  clearSessionCookie,
  attachUser,
  ensureUserOrGuest,
};
