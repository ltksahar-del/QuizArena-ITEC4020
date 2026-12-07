'use strict';

const { fail } = require('./errors.cjs');
const quizRepo = require('../data/quizRepository.cjs');

function requireJsonOnPost(req, _res, next) {
  if (req.method === 'POST' && !(req.headers['content-type'] || '').startsWith('application/json')) {
    return next(Object.assign(new Error('JSON required'), { status: 415 }));
  }
  next();
}

function validateAuthPayload(body) {
  const { username, password, remember } = body || {};
  if (
    typeof username !== 'string' ||
    !/^[a-zA-Z0-9_.-]{3,32}$/.test(username) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128
  ) {
    fail(400, 'Username: 3–32 letters, numbers, dots, underscores or hyphens. Password: 8–128 characters.');
  }
  return { username: username.toLowerCase(), password, remember: remember === true };
}

function validateAttemptStart(body) {
  const { topic, mode } = body || {};
  if (!quizRepo.isValidTopic(topic) || !['practice', 'exam'].includes(mode)) {
    fail(400, 'Invalid topic or mode');
  }
  return { topic, mode };
}

function validateAnswerList(questions, answers) {
  if (
    !Array.isArray(answers) ||
    answers.length !== questions.length ||
    answers.some((v, i) => v !== null && !questions[i].options.includes(v))
  ) {
    fail(400, 'Invalid answers');
  }
  return answers;
}

function validateAiChatPayload(body) {
  const { message, topic, history } = body || {};
  if (typeof message !== 'string' || message.trim().length < 2) {
    fail(400, 'Please enter a message of at least 2 characters.');
  }
  if (message.trim().length > 1200) {
    fail(400, 'Message is too long (maximum 1200 characters).');
  }
  const safeTopic = topic && quizRepo.isValidTopic(topic) ? topic : null;
  const safeHistory = Array.isArray(history)
    ? history
        .slice(-6)
        .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.slice(0, 800) }))
    : [];

  return {
    message: message.trim(),
    topic: safeTopic,
    history: safeHistory,
  };
}

module.exports = {
  requireJsonOnPost,
  validateAuthPayload,
  validateAttemptStart,
  validateAnswerList,
  validateAiChatPayload,
};
