'use strict';

const crypto = require('node:crypto');
const { run, get, all } = require('./db.cjs');

function logInteraction({
  uid,
  prompt,
  response,
  model,
  toolsUsed,
  promptTokens,
  completionTokens,
  latencyMs,
  costUsd,
}) {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  run(
    `INSERT INTO ai_logs
      (id, uid, prompt, response, model, tools_used, prompt_tokens, completion_tokens, latency_ms, cost_usd, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    uid,
    String(prompt).slice(0, 2000),
    String(response).slice(0, 8000),
    model,
    JSON.stringify(toolsUsed || []),
    Number(promptTokens) || 0,
    Number(completionTokens) || 0,
    Math.round(Number(latencyMs) || 0),
    Number(costUsd) || 0,
    createdAt
  );
  return { id, createdAt };
}

function getUsageStats() {
  const row = get(`
    SELECT
      COUNT(*) AS totalCalls,
      COALESCE(AVG(latency_ms), 0) AS avgLatencyMs,
      COALESCE(SUM(prompt_tokens), 0) AS totalPromptTokens,
      COALESCE(SUM(completion_tokens), 0) AS totalCompletionTokens,
      COALESCE(SUM(cost_usd), 0) AS totalCostUsd
    FROM ai_logs
  `);

  const totalCalls = Number(row?.totalCalls || 0);
  const totalCostUsd = Number(row?.totalCostUsd || 0);
  const costPer100 = totalCalls > 0 ? (totalCostUsd / totalCalls) * 100 : 0;

  const recent = all(
    'SELECT id, model, tools_used, prompt_tokens, completion_tokens, latency_ms, cost_usd, created_at FROM ai_logs ORDER BY created_at DESC LIMIT 10'
  ).map((r) => ({
    id: r.id,
    model: r.model,
    toolsUsed: JSON.parse(r.tools_used || '[]'),
    promptTokens: r.prompt_tokens,
    completionTokens: r.completion_tokens,
    latencyMs: r.latency_ms,
    costUsd: r.cost_usd,
    createdAt: r.created_at,
  }));

  return {
    totalCalls,
    avgLatencyMs: Math.round(Number(row?.avgLatencyMs || 0)),
    totalPromptTokens: Number(row?.totalPromptTokens || 0),
    totalCompletionTokens: Number(row?.totalCompletionTokens || 0),
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    costPer100Usd: Number(costPer100.toFixed(4)),
    recent,
  };
}

function saveEvalRun({ model, mode, datasetSize, summary, results }) {
  const id = crypto.randomUUID();
  const runDate = new Date().toISOString();
  run(
    'INSERT INTO eval_runs (id, run_date, model, mode, dataset_size, summary_json, results_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
    id,
    runDate,
    model,
    mode,
    datasetSize,
    JSON.stringify(summary),
    JSON.stringify(results)
  );
  return { id, runDate };
}

function getLatestEvalRun() {
  const row = get('SELECT * FROM eval_runs ORDER BY run_date DESC LIMIT 1');
  if (!row) return null;
  return {
    id: row.id,
    runDate: row.run_date,
    model: row.model,
    mode: row.mode,
    datasetSize: row.dataset_size,
    summary: JSON.parse(row.summary_json),
    results: JSON.parse(row.results_json),
  };
}

module.exports = {
  logInteraction,
  getUsageStats,
  saveEvalRun,
  getLatestEvalRun,
};
