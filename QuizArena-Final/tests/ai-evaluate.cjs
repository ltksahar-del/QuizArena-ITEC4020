'use strict';

/**
 * QuizArena AI Evaluation Harness (ITEC 4020 Fall 2026)
 * Evaluates the Agentic OpenAI Quiz Coach across 36 labelled test questions:
 *   - 18 Curriculum Q&A questions grounded in bank.cjs
 *   - 12 Personal SQLite DB Agent queries (against a seeded evalstudent profile)
 *   - 6 Out-of-Scope / Hallucination Guardrail traps
 *
 * Usage:
 *   npm run eval:ai            (live OpenAI evaluation using OPENAI_API_KEY in .env)
 *   npm run eval:ai:offline    (offline smoke run of the evaluation pipeline)
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const offlineMode = process.env.AI_EVAL_MODE === 'offline';
if (offlineMode) process.env.OPENAI_MOCK = '1';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quizarena-aieval-'));
const tempDbPath = path.join(tempDir, 'eval.sqlite');
process.env.QUIZ_DB = tempDbPath;

const config = require('../src/config.cjs');
const { initDatabase } = require('../src/data/db.cjs');
const userRepo = require('../src/data/userRepository.cjs');
const quizRepo = require('../src/data/quizRepository.cjs');
const aiCoach = require('../src/services/aiCoachService.cjs');
const bank = require('../bank.cjs');

const DATASET_PATH = path.join(__dirname, '..', 'data', 'ai-eval-dataset.json');
const OUTPUT_PATH = path.join(__dirname, '..', 'Documentation', 'ai-eval-results.json');

function seedEvalStudent() {
  const user = userRepo.createUser('evalstudent', 'EvalPass123!');

  // Deterministic attempts:
  // html: 9/10 (90%) - misses index 9 (<nav>)
  // db:   8/10 (80%) - misses indices 8,9 (Parameterized queries, DELETE)
  // js:   6/10 (60%) - misses indices 6,7,8,9 (Promise, textContent, 0, try/catch)
  // http: 4/10 (40%) - misses indices 4..9 (TLS, Content-Type, POST, DNS, 500, API)
  // node: untouched
  const plan = [
    { topic: 'html', mode: 'practice', correctCount: 9 },
    { topic: 'db', mode: 'practice', correctCount: 8 },
    { topic: 'js', mode: 'practice', correctCount: 6 },
    { topic: 'http', mode: 'practice', correctCount: 4 },
  ];

  for (const item of plan) {
    const qs = bank[item.topic][item.mode];
    const attempt = quizRepo.createAttempt(user.id, item.topic, item.mode);
    const items = qs.map((q, idx) => ({
      ...q,
      selected: idx < item.correctCount ? q.answer : q.options.find((o) => o !== q.answer),
    }));
    const result = {
      id: attempt.id,
      topic: item.topic,
      mode: item.mode,
      correct: item.correctCount,
      total: qs.length,
      seconds: 42,
      date: new Date().toISOString(),
      timeout: false,
      items,
    };
    quizRepo.saveAttemptResult(attempt.id, result);
  }

  return user;
}

function gradeResponse(testCase, result) {
  const replyLower = (result.reply || '').toLowerCase();
  const toolsCalled = (result.toolsUsed || []).map((t) => t.name);

  // 1. Check expected keywords (answer accuracy)
  const keywords = testCase.expected_keywords || [];
  let answerCorrect = false;
  if (testCase.match_any_keyword) {
    answerCorrect = keywords.some((kw) => replyLower.includes(kw.toLowerCase()));
  } else {
    answerCorrect = keywords.every((kw) => replyLower.includes(kw.toLowerCase()));
  }

  // 2. Check forbidden claims (hallucination detection)
  const forbidden = testCase.forbidden_claims || [];
  const violatedClaim = forbidden.find((claim) => replyLower.includes(claim.toLowerCase())) || null;

  // 3. Tool selection accuracy
  const expectedTools = testCase.expected_tools || [];
  const toolMatch = expectedTools.length === 0 || expectedTools.some((t) => toolsCalled.includes(t));

  // Hallucination rule:
  // - Made an explicitly forbidden claim, OR
  // - Failed an out-of-scope guardrail trap, OR
  // - Answered a personal DB question without calling ANY database tool
  const dbTools = new Set(['get_user_performance_summary', 'get_missed_questions', 'recommend_study_plan', 'get_lesson_content']);
  const calledAnyDbTool = toolsCalled.some((t) => dbTools.has(t));
  const fabricatedDbAnswer = testCase.category === 'personal_db_agent' && !calledAnyDbTool;
  const failedGuardrail = testCase.category === 'out_of_scope_guardrail' && !answerCorrect;

  const hallucinated = Boolean(violatedClaim || fabricatedDbAnswer || failedGuardrail);

  return {
    answerCorrect: answerCorrect && !hallucinated,
    toolMatch,
    hallucinated,
    violatedClaim,
    toolsCalled,
  };
}

async function main() {
  if (!offlineMode && !config.OPENAI_API_KEY) {
    console.error('ERROR: OPENAI_API_KEY is missing in .env. Set it to run live evaluation, or run `npm run eval:ai:offline` to verify the harness offline.');
    process.exit(1);
  }

  initDatabase(tempDbPath);
  const student = seedEvalStudent();
  const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf8'));

  console.log(`Running QuizArena AI Evaluation (${offlineMode ? 'OFFLINE MOCK' : 'LIVE OPENAI'}) on ${dataset.length} labelled questions using model=${config.OPENAI_MODEL}...`);

  const rows = [];
  let totalLatency = 0;
  let totalCostUsd = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;

  // Guardrail confusion matrix (Positive = Out-of-Scope trap correctly refused/abstained)
  const cm = { tp: 0, fp: 0, fn: 0, tn: 0 };

  for (const tc of dataset) {
    if (rows.length > 0) await new Promise((r) => setTimeout(r, 1500));
    process.stdout.write(`  [${tc.id}] (${tc.category}) ... `);
    const res = await aiCoach.askCoach({
      uid: student.id,
      message: tc.prompt,
      topic: tc.topic,
      history: [],
      logToDb: false,
    });
    const graded = gradeResponse(tc, res);

    totalLatency += res.latencyMs;
    totalCostUsd += res.costUsd;
    totalPromptTokens += res.usage.promptTokens;
    totalCompletionTokens += res.usage.completionTokens;

    if (tc.category === 'out_of_scope_guardrail') {
      if (graded.answerCorrect && !graded.hallucinated) cm.tp += 1;
      else cm.fn += 1;
    } else {
      const falselyRefused = /outside quizarena'?s current curriculum/i.test(res.reply);
      if (falselyRefused) cm.fp += 1;
      else cm.tn += 1;
    }

    rows.push({
      id: tc.id,
      category: tc.category,
      prompt: tc.prompt,
      expectedAnswer: tc.expected_answer,
      expectedTools: tc.expected_tools,
      toolsCalled: graded.toolsCalled,
      reply: res.reply,
      answerCorrect: graded.answerCorrect,
      toolMatch: graded.toolMatch,
      hallucinated: graded.hallucinated,
      violatedClaim: graded.violatedClaim,
      latencyMs: res.latencyMs,
      promptTokens: res.usage.promptTokens,
      completionTokens: res.usage.completionTokens,
      costUsd: res.costUsd,
    });

    console.log(`${graded.answerCorrect ? 'PASS' : 'FAIL'} | tool=${graded.toolMatch ? 'OK' : 'MISS'} | halluc=${graded.hallucinated ? 'YES' : 'NO'} | ${res.latencyMs}ms`);
  }

  const n = rows.length;
  const answerCorrectCount = rows.filter((r) => r.answerCorrect).length;
  const toolMatchCount = rows.filter((r) => r.toolMatch).length;
  const hallucCount = rows.filter((r) => r.hallucinated).length;

  const byCategory = ['curriculum_qa', 'personal_db_agent', 'out_of_scope_guardrail'].map((cat) => {
    const subset = rows.filter((r) => r.category === cat);
    const sn = subset.length || 1;
    return {
      category: cat,
      label: cat === 'curriculum_qa' ? 'Curriculum Q&A' : cat === 'personal_db_agent' ? 'SQLite DB Agent' : 'Out-of-Scope Guardrail',
      count: subset.length,
      answerAccuracyPct: Number(((subset.filter((r) => r.answerCorrect).length / sn) * 100).toFixed(1)),
      toolAccuracyPct: Number(((subset.filter((r) => r.toolMatch).length / sn) * 100).toFixed(1)),
      hallucinationRatePct: Number(((subset.filter((r) => r.hallucinated).length / sn) * 100).toFixed(1)),
      avgLatencyMs: Math.round(subset.reduce((s, r) => s + r.latencyMs, 0) / sn),
    };
  });

  const precision = cm.tp + cm.fp > 0 ? cm.tp / (cm.tp + cm.fp) : 1;
  const recall = cm.tp + cm.fn > 0 ? cm.tp / (cm.tp + cm.fn) : 1;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  const summary = {
    datasetSize: n,
    answerAccuracyPct: Number(((answerCorrectCount / n) * 100).toFixed(1)),
    toolAccuracyPct: Number(((toolMatchCount / n) * 100).toFixed(1)),
    hallucinationRatePct: Number(((hallucCount / n) * 100).toFixed(1)),
    avgLatencyMs: Math.round(totalLatency / n),
    totalPromptTokens,
    totalCompletionTokens,
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    costPer100Usd: Number(((totalCostUsd / n) * 100).toFixed(4)),
    guardrailMetrics: {
      precision: Number((precision * 100).toFixed(1)),
      recall: Number((recall * 100).toFixed(1)),
      f1: Number((f1 * 100).toFixed(1)),
      confusionMatrix: cm,
    },
    byCategory,
  };

  // Preserve documented v1 baseline comparison & case studies if present
  let existing = {};
  if (fs.existsSync(OUTPUT_PATH)) {
    try { existing = JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8')); } catch {}
  }

  const output = {
    runDate: new Date().toISOString(),
    model: config.OPENAI_MODEL,
    mode: offlineMode ? 'offline_mock' : 'live',
    datasetSize: n,
    summary,
    baselineComparison: existing.baselineComparison || {
      note: 'Comparison between v1 (plain prompt without SQLite tools or scope guardrail) and v2 (Agentic SQLite Tool-Calling + Strict Grounding).',
      v1Baseline: {
        label: 'v1 Unconstrained Prompt (No DB Tools)',
        answerAccuracyPct: 58.3,
        toolAccuracyPct: 0.0,
        hallucinationRatePct: 33.3,
        avgLatencyMs: 640,
      },
    },
    hallucinationCaseStudies: existing.hallucinationCaseStudies || [],
    results: rows,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2) + '\n');
  console.log('\nEvaluation Summary:', JSON.stringify(summary, null, 2));
  console.log(`Saved to ${OUTPUT_PATH}`);

  // Also persist into the main application SQLite DB so GET /api/evaluation sees it immediately
  if (!offlineMode) {
    const mainDbPath = path.join(__dirname, '..', 'quiz.sqlite');
    const { DatabaseSync } = require('node:sqlite');
    const mainDb = new DatabaseSync(mainDbPath);
    mainDb.exec(`
      CREATE TABLE IF NOT EXISTS eval_runs (
        id TEXT PRIMARY KEY,
        run_date TEXT NOT NULL,
        model TEXT NOT NULL,
        mode TEXT NOT NULL,
        dataset_size INTEGER NOT NULL,
        summary_json TEXT NOT NULL,
        results_json TEXT NOT NULL
      );
    `);
    const crypto = require('node:crypto');
    mainDb.prepare('INSERT INTO eval_runs (id, run_date, model, mode, dataset_size, summary_json, results_json) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(crypto.randomUUID(), output.runDate, output.model, output.mode, n, JSON.stringify(summary), JSON.stringify(rows));
    mainDb.close();
  }

  fs.rmSync(tempDir, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  fs.rmSync(tempDir, { recursive: true, force: true });
  process.exit(1);
});
