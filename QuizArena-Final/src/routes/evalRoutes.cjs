'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const aiLogRepo = require('../data/aiLogRepository.cjs');

const router = express.Router();
const DATASET_PATH = path.join(__dirname, '..', '..', 'data', 'ai-eval-dataset.json');
const RESULTS_FILE_PATH = path.join(__dirname, '..', '..', 'Documentation', 'ai-eval-results.json');

function loadFileEvaluation() {
  if (!fs.existsSync(RESULTS_FILE_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(RESULTS_FILE_PATH, 'utf8'));
  } catch {
    return null;
  }
}

router.get('/evaluation/dataset', (_req, res) => {
  if (!fs.existsSync(DATASET_PATH)) {
    return res.status(404).json({ error: 'Evaluation dataset not found' });
  }
  const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf8'));
  res.json({
    count: dataset.length,
    categories: dataset.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {}),
    items: dataset,
  });
});

router.get('/evaluation', (_req, res) => {
  const dbRun = aiLogRepo.getLatestEvalRun();
  const fileEval = loadFileEvaluation();
  const liveTelemetry = aiLogRepo.getUsageStats();

  // Prefer the latest live OpenAI DB run if available, otherwise fall back to Documentation/ai-eval-results.json
  const activeEval = dbRun && dbRun.mode === 'live'
    ? {
        runDate: dbRun.runDate,
        model: dbRun.model,
        mode: dbRun.mode,
        datasetSize: dbRun.datasetSize,
        summary: dbRun.summary,
        results: dbRun.results,
        baselineComparison: fileEval?.baselineComparison || null,
        hallucinationCaseStudies: fileEval?.hallucinationCaseStudies || [],
      }
    : fileEval;

  res.json({
    evaluation: activeEval,
    liveTelemetry,
  });
});

module.exports = router;
