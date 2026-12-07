'use strict';

const express = require('express');
const aiCoachService = require('../services/aiCoachService.cjs');
const aiLogRepo = require('../data/aiLogRepository.cjs');
const { asyncHandler } = require('../middleware/errors.cjs');
const { ensureUserOrGuest } = require('../middleware/auth.cjs');
const { validateAiChatPayload } = require('../middleware/validate.cjs');

const router = express.Router();

router.post('/ai/chat', ensureUserOrGuest, asyncHandler(async (req, res) => {
  const { message, topic, history } = validateAiChatPayload(req.body);
  const result = await aiCoachService.askCoach({
    uid: req.user.id,
    message,
    topic,
    history,
  });
  res.json(result);
}));

// Server-Sent Events (SSE) endpoint for live tool-call progress & response streaming
router.post('/ai/chat/stream', ensureUserOrGuest, async (req, res) => {
  let payload;
  try {
    payload = validateAiChatPayload(req.body);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message });
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const result = await aiCoachService.askCoach({
      uid: req.user.id,
      message: payload.message,
      topic: payload.topic,
      history: payload.history,
      onEvent: (type, data) => sendEvent(type, data),
    });
    sendEvent('done', result);
  } catch (err) {
    sendEvent('error', {
      status: err.status || 500,
      error: err.message || 'AI Coach request failed.',
    });
  } finally {
    res.end();
  }
});

router.get('/ai/stats', (_req, res) => {
  res.json(aiLogRepo.getUsageStats());
});

module.exports = router;
