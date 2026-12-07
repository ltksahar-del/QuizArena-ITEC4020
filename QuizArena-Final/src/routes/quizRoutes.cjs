'use strict';

const express = require('express');
const config = require('../config.cjs');
const quizRepo = require('../data/quizRepository.cjs');
const { fail, asyncHandler } = require('../middleware/errors.cjs');
const { ensureUserOrGuest } = require('../middleware/auth.cjs');
const { validateAttemptStart, validateAnswerList } = require('../middleware/validate.cjs');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'QuizArena',
    version: '3.0.0',
    aiConfigured: Boolean(config.OPENAI_API_KEY) || config.OPENAI_MOCK,
    aiModel: config.OPENAI_MODEL,
    timestamp: new Date().toISOString(),
  });
});

router.get('/topics', (_req, res) => {
  res.json(quizRepo.getTopicsMeta());
});

router.get('/topics/:topic', (req, res) => {
  const detail = quizRepo.getLessonContent(req.params.topic);
  if (!detail) fail(404, 'Topic not found');
  res.json(detail);
});

router.post('/attempts', ensureUserOrGuest, asyncHandler(async (req, res) => {
  const { topic, mode } = validateAttemptStart(req.body);
  const attempt = quizRepo.createAttempt(req.user.id, topic, mode);
  const questions = attempt.questions.map(({ answer, explanation, ...q }) =>
    mode === 'practice' ? { ...q, answer, explanation } : q
  );
  res.json({
    id: attempt.id,
    started: attempt.started,
    duration: config.EXAM_DURATION_SECONDS,
    questions,
  });
}));

router.post('/attempts/:id', ensureUserOrGuest, asyncHandler(async (req, res) => {
  const attemptId = req.params.id;
  if (!/^[a-f0-9-]+$/.test(attemptId)) fail(400, 'Invalid attempt id');

  const attempt = quizRepo.getAttemptByIdForUser(attemptId, req.user.id);
  if (!attempt) fail(404, 'Attempt not found');
  if (attempt.result) return res.json(JSON.parse(attempt.result));

  const qs = JSON.parse(attempt.questions);
  const answers = validateAnswerList(qs, req.body?.answers);

  const elapsed = Date.now() - attempt.started;
  const isExam = attempt.mode === 'exam';
  const timeout = isExam && elapsed >= config.EXAM_DURATION_SECONDS * 1000;

  if (isExam && elapsed > config.EXAM_DURATION_SECONDS * 1000 + config.EXAM_GRACE_MS) {
    fail(409, 'Exam expired before submission reached server. Start a new attempt.');
  }

  const result = {
    id: attempt.id,
    topic: attempt.topic,
    mode: attempt.mode,
    correct: qs.filter((q, i) => q.answer === answers[i]).length,
    total: qs.length,
    seconds: Math.min(isExam ? config.EXAM_DURATION_SECONDS : Infinity, Math.round(elapsed / 1000)),
    date: new Date().toISOString(),
    timeout,
    items: qs.map((q, i) => ({ ...q, selected: answers[i] })),
  };

  quizRepo.saveAttemptResult(attempt.id, result);
  res.json(result);
}));

router.get('/results', ensureUserOrGuest, (req, res) => {
  res.json(quizRepo.getCompletedResultsForUser(req.user.id));
});

router.get('/analytics', ensureUserOrGuest, (req, res) => {
  res.json({
    summary: quizRepo.getUserPerformanceSummary(req.user.id),
    recentMissed: quizRepo.getUserMissedQuestions(req.user.id, null, 8),
    studyPlan: quizRepo.recommendStudyPlan(req.user.id),
  });
});

module.exports = router;
