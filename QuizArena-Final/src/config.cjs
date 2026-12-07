'use strict';

const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

// OpenAI standard per-1M-token USD pricing (verified late 2026)
const MODEL_PRICING = {
  'gpt-4o-mini': { inputPer1M: 0.15, outputPer1M: 0.60 },
  'gpt-4.1-mini': { inputPer1M: 0.40, outputPer1M: 1.60 },
  'gpt-4.1-nano': { inputPer1M: 0.10, outputPer1M: 0.40 },
  'gpt-4o': { inputPer1M: 2.50, outputPer1M: 10.00 },
  'gpt-6-luna': { inputPer1M: 0.10, outputPer1M: 0.50 },
};

function estimateCostUsd(model, promptTokens = 0, completionTokens = 0) {
  const rate = MODEL_PRICING[model] || MODEL_PRICING['gpt-4o-mini'];
  return (promptTokens / 1_000_000) * rate.inputPer1M + (completionTokens / 1_000_000) * rate.outputPer1M;
}

module.exports = {
  PORT: Number(process.env.PORT || 8000),
  HOST: process.env.HOST || '0.0.0.0',
  NODE_ENV: process.env.NODE_ENV || 'development',
  QUIZ_DB: process.env.QUIZ_DB || path.join(__dirname, '..', 'quiz.sqlite'),
  SECURE_COOKIE: process.env.SECURE_COOKIE === '1',
  EXAM_DURATION_SECONDS: 60,
  EXAM_GRACE_MS: 3000,
  OPENAI_API_KEY: (process.env.OPENAI_API_KEY || '').trim(),
  OPENAI_MODEL: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  OPENAI_BASE_URL: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
  OPENAI_MOCK: process.env.OPENAI_MOCK === '1',
  AI_MAX_TOOL_STEPS: 4,
  MODEL_PRICING,
  estimateCostUsd,
};
