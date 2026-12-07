'use strict';

const express = require('express');
const userRepo = require('../data/userRepository.cjs');
const { fail, asyncHandler } = require('../middleware/errors.cjs');
const { writeSessionCookie, clearSessionCookie } = require('../middleware/auth.cjs');
const { validateAuthPayload } = require('../middleware/validate.cjs');

const router = express.Router();

router.get('/me', (req, res) => {
  const user = req.user && !req.user.email.endsWith('@guest.invalid') ? req.user : null;
  res.json({ user });
});

router.post('/register', asyncHandler(async (req, res) => {
  const { username, password, remember } = validateAuthPayload(req.body);
  if (userRepo.findByEmail(username)) {
    fail(409, 'Username already registered');
  }
  const user = userRepo.createUser(username, password);
  if (req.sessionToken) userRepo.deleteSession(req.sessionToken);
  const { rawToken } = userRepo.createSession(user.id, remember);
  writeSessionCookie(res, rawToken, remember);
  res.json({ user });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { username, password, remember } = validateAuthPayload(req.body);
  const row = userRepo.findByEmail(username);
  if (!userRepo.verifyPassword(row, password)) {
    fail(401, 'Invalid username or password');
  }
  const user = { id: row.id, email: row.email };
  if (req.sessionToken) userRepo.deleteSession(req.sessionToken);
  const { rawToken } = userRepo.createSession(user.id, remember);
  writeSessionCookie(res, rawToken, remember);
  res.json({ user });
}));

router.post('/logout', (req, res) => {
  if (req.sessionToken) userRepo.deleteSession(req.sessionToken);
  clearSessionCookie(res);
  res.json({ ok: true });
});

module.exports = router;
