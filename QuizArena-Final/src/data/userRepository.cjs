'use strict';

const crypto = require('node:crypto');
const { run, get } = require('./db.cjs');

const hashToken = (s) => crypto.createHash('sha256').update(s).digest('hex');
const randomToken = () => crypto.randomBytes(32).toString('hex');

function findByEmail(email) {
  return get('SELECT id, email, password FROM users WHERE email = ?', email.toLowerCase()) || null;
}

function createUser(email, password) {
  const id = crypto.randomUUID();
  const salt = randomToken();
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const normalized = email.toLowerCase();
  run('INSERT INTO users (id, email, password) VALUES (?, ?, ?)', id, normalized, `${salt}:${derived}`);
  return { id, email: normalized };
}

function createGuestUser() {
  const id = crypto.randomUUID();
  const email = `${id}@guest.invalid`;
  const fakePassword = `${randomToken()}:${crypto.randomBytes(64).toString('hex')}`;
  run('INSERT INTO users (id, email, password) VALUES (?, ?, ?)', id, email, fakePassword);
  return { id, email };
}

function verifyPassword(userRow, password) {
  const [salt, storedHex] = (userRow?.password || `${'0'.repeat(64)}:${'0'.repeat(128)}`).split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, 'hex');
  return Boolean(userRow && derived.length === stored.length && crypto.timingSafeEqual(derived, stored));
}

function createSession(uid, remember = false) {
  const rawToken = randomToken();
  const expires = Date.now() + 86400000 * (remember ? 30 : 1);
  run('INSERT INTO sessions (token, uid, expires) VALUES (?, ?, ?)', hashToken(rawToken), uid, expires);
  return { rawToken, expires };
}

function findUserBySessionToken(rawToken) {
  if (!rawToken) return null;
  return (
    get(
      'SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.uid WHERE token = ? AND expires > ?',
      hashToken(rawToken),
      Date.now()
    ) || null
  );
}

function deleteSession(rawToken) {
  if (!rawToken) return;
  run('DELETE FROM sessions WHERE token = ?', hashToken(rawToken));
}

module.exports = {
  findByEmail,
  createUser,
  createGuestUser,
  verifyPassword,
  createSession,
  findUserBySessionToken,
  deleteSession,
};
