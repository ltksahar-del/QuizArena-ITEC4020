'use strict';

const crypto = require('node:crypto');
const { run, get, all } = require('./db.cjs');
const bank = require('../../bank.cjs');

const TOPICS_META = Object.fromEntries(
  Object.entries(bank).map(([id, { practice, exam, ...meta }]) => [id, meta])
);

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getTopicsMeta() {
  return TOPICS_META;
}

function isValidTopic(topic) {
  return Object.hasOwn(bank, topic);
}

function getLessonContent(topic) {
  if (!isValidTopic(topic)) return null;
  const t = bank[topic];
  return {
    id: topic,
    name: t.name,
    desc: t.desc,
    lesson: t.lesson,
    code: t.code,
    practiceCount: t.practice.length,
    examCount: t.exam.length,
  };
}

function getShuffledQuestions(topic, mode) {
  const rows = all('SELECT body FROM questions WHERE topic = ? AND mode = ?', topic, mode);
  return shuffle(rows.map((r) => JSON.parse(r.body))).map((q) => ({
    ...q,
    options: shuffle(q.options),
  }));
}

function createAttempt(uid, topic, mode) {
  const questions = getShuffledQuestions(topic, mode);
  const id = crypto.randomUUID();
  const started = Date.now();
  run(
    'INSERT INTO attempts (id, uid, topic, mode, started, questions, result) VALUES (?, ?, ?, ?, ?, ?, NULL)',
    id,
    uid,
    topic,
    mode,
    started,
    JSON.stringify(questions)
  );
  return { id, uid, topic, mode, started, questions };
}

function getAttemptByIdForUser(attemptId, uid) {
  return get('SELECT * FROM attempts WHERE id = ? AND uid = ?', attemptId, uid) || null;
}

function saveAttemptResult(attemptId, resultObj) {
  run('UPDATE attempts SET result = ? WHERE id = ? AND result IS NULL', JSON.stringify(resultObj), attemptId);
  return resultObj;
}

function getCompletedResultsForUser(uid) {
  return all(
    'SELECT result FROM attempts WHERE uid = ? AND result IS NOT NULL ORDER BY started DESC',
    uid
  ).map((row) => JSON.parse(row.result));
}

function getUserPerformanceSummary(uid) {
  const results = getCompletedResultsForUser(uid);
  if (results.length === 0) {
    return {
      totalAttempts: 0,
      averageScorePct: null,
      bestScorePct: null,
      weakestTopic: null,
      strongestTopic: null,
      byTopic: [],
      availableTopics: Object.entries(TOPICS_META).map(([id, t]) => ({ id, name: t.name })),
    };
  }

  const topicMap = {};
  let sumPct = 0;
  let bestPct = 0;

  for (const r of results) {
    const pct = Math.round((r.correct / r.total) * 100);
    sumPct += pct;
    if (pct > bestPct) bestPct = pct;

    if (!topicMap[r.topic]) {
      topicMap[r.topic] = {
        topic: r.topic,
        name: TOPICS_META[r.topic]?.name || r.topic,
        attempts: 0,
        totalCorrect: 0,
        totalQuestions: 0,
        bestScorePct: 0,
        lastMode: r.mode,
      };
    }
    const entry = topicMap[r.topic];
    entry.attempts += 1;
    entry.totalCorrect += r.correct;
    entry.totalQuestions += r.total;
    if (pct > entry.bestScorePct) entry.bestScorePct = pct;
  }

  const byTopic = Object.values(topicMap)
    .map((t) => ({
      ...t,
      accuracyPct: Math.round((t.totalCorrect / t.totalQuestions) * 100),
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct);

  return {
    totalAttempts: results.length,
    averageScorePct: Math.round(sumPct / results.length),
    bestScorePct: bestPct,
    weakestTopic: byTopic[0] || null,
    strongestTopic: byTopic[byTopic.length - 1] || null,
    byTopic,
  };
}

function getUserMissedQuestions(uid, topicFilter = null, limit = 8) {
  const results = getCompletedResultsForUser(uid);
  const missed = [];
  const seen = new Set();
  const safeLimit = Math.max(1, Math.min(20, Number(limit) || 8));

  for (const r of results) {
    if (topicFilter && r.topic !== topicFilter) continue;
    for (const item of r.items || []) {
      if (item.selected !== item.answer) {
        const key = `${r.topic}:${item.q}`;
        if (seen.has(key)) continue;
        seen.add(key);
        missed.push({
          topic: r.topic,
          topicName: TOPICS_META[r.topic]?.name || r.topic,
          mode: r.mode,
          question: item.q,
          userAnswer: item.selected ?? 'Unanswered',
          correctAnswer: item.answer,
          explanation: item.explanation,
          date: r.date,
        });
        if (missed.length >= safeLimit) return missed;
      }
    }
  }
  return missed;
}

function searchCourseKnowledge(query, topicFilter = null, limit = 6) {
  const q = String(query || '').toLowerCase().trim();
  const stopWords = new Set(['what', 'which', 'does', 'that', 'this', 'with', 'from', 'have', 'about', 'explain', 'quizarena', 'question', 'tell', 'mean', 'used', 'between', 'difference', 'the', 'and', 'for', 'are', 'how', 'why']);
  const tokens = q
    .replace(/[^a-z0-9#<>=:/._-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));

  const sql = topicFilter && isValidTopic(topicFilter)
    ? 'SELECT id, topic, mode, body FROM questions WHERE topic = ?'
    : 'SELECT id, topic, mode, body FROM questions';
  const rows = topicFilter && isValidTopic(topicFilter) ? all(sql, topicFilter) : all(sql);

  const scoredQuestions = [];
  for (const row of rows) {
    const item = JSON.parse(row.body);
    const haystack = `${row.topic} ${TOPICS_META[row.topic]?.name || ''} ${item.q} ${item.answer} ${item.explanation} ${(item.options || []).join(' ')}`.toLowerCase();
    let score = 0;
    if (q && haystack.includes(q)) score += 6;
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 2;
      if (item.answer.toLowerCase().includes(tok)) score += 2;
      if (item.q.toLowerCase().includes(tok)) score += 1.5;
    }
    if (score > 0) {
      scoredQuestions.push({
        score,
        id: row.id,
        topic: row.topic,
        topicName: TOPICS_META[row.topic]?.name || row.topic,
        mode: row.mode,
        question: item.q,
        answer: item.answer,
        explanation: item.explanation,
      });
    }
  }
  scoredQuestions.sort((a, b) => b.score - a.score);

  const matchingLessons = [];
  for (const [id, t] of Object.entries(bank)) {
    if (topicFilter && topicFilter !== id) continue;
    const lessonText = `${id} ${t.name} ${t.desc} ${t.lesson} ${t.code}`.toLowerCase();
    let score = 0;
    if (q && lessonText.includes(q)) score += 5;
    for (const tok of tokens) {
      if (lessonText.includes(tok)) score += 1.5;
    }
    if (score > 0) {
      matchingLessons.push({
        score,
        topic: id,
        topicName: t.name,
        lesson: t.lesson,
        code: t.code,
      });
    }
  }
  matchingLessons.sort((a, b) => b.score - a.score);

  return {
    query,
    topicFilter: topicFilter || null,
    availableTopics: Object.entries(TOPICS_META).map(([id, t]) => ({ id, name: t.name })),
    matchedQuestions: scoredQuestions.slice(0, Math.max(1, Math.min(10, Number(limit) || 6))).map(({ score, ...rest }) => rest),
    matchedLessons: matchingLessons.slice(0, 2).map(({ score, ...rest }) => rest),
  };
}

function recommendStudyPlan(uid, focusTopic = null) {
  const summary = getUserPerformanceSummary(uid);
  const allTopicIds = Object.keys(bank);

  if (focusTopic && isValidTopic(focusTopic)) {
    const missed = getUserMissedQuestions(uid, focusTopic, 5);
    const topicStats = summary.byTopic.find((t) => t.topic === focusTopic) || null;
    const recommendedMode = !topicStats || topicStats.accuracyPct < 75 ? 'practice' : 'exam';
    return {
      focusTopic,
      focusTopicName: TOPICS_META[focusTopic].name,
      currentAccuracyPct: topicStats ? topicStats.accuracyPct : null,
      recommendedMode,
      actionUrl: `${recommendedMode}.html?topic=${focusTopic}`,
      lessonUrl: `lesson.html?topic=${focusTopic}`,
      missedCount: missed.length,
      conceptsToReview: missed.map((m) => ({ question: m.question, correctAnswer: m.correctAnswer })),
      rationale: !topicStats
        ? `No completed attempts in ${TOPICS_META[focusTopic].name} yet. Start with the lesson and Practice Mode.`
        : topicStats.accuracyPct < 75
          ? `Current accuracy in ${TOPICS_META[focusTopic].name} is ${topicStats.accuracyPct}%. Review missed concepts in Practice Mode before attempting the 60-second Exam.`
          : `Strong accuracy (${topicStats.accuracyPct}%) in ${TOPICS_META[focusTopic].name}. Challenge yourself with the 60-second Exam Mode.`,
    };
  }

  const attemptedIds = new Set(summary.byTopic.map((t) => t.topic));
  const untouched = allTopicIds.filter((id) => !attemptedIds.has(id));
  const weakest = summary.weakestTopic;

  if (weakest && weakest.accuracyPct < 80) {
    const missed = getUserMissedQuestions(uid, weakest.topic, 5);
    return {
      focusTopic: weakest.topic,
      focusTopicName: weakest.name,
      currentAccuracyPct: weakest.accuracyPct,
      recommendedMode: 'practice',
      actionUrl: `practice.html?topic=${weakest.topic}`,
      lessonUrl: `lesson.html?topic=${weakest.topic}`,
      untouchedTopics: untouched.map((id) => ({ id, name: TOPICS_META[id].name })),
      conceptsToReview: missed.map((m) => ({ question: m.question, correctAnswer: m.correctAnswer })),
      rationale: `${weakest.name} is your lowest-scoring topic at ${weakest.accuracyPct}% across ${weakest.attempts} attempt(s). Focus on Practice Mode and review the missed concepts below.`,
    };
  }

  const nextTopic = untouched[0] || (weakest ? weakest.topic : 'html');
  return {
    focusTopic: nextTopic,
    focusTopicName: TOPICS_META[nextTopic].name,
    currentAccuracyPct: summary.byTopic.find((t) => t.topic === nextTopic)?.accuracyPct ?? null,
    recommendedMode: untouched.length > 0 ? 'practice' : 'exam',
    actionUrl: `${untouched.length > 0 ? 'practice' : 'exam'}.html?topic=${nextTopic}`,
    lessonUrl: `lesson.html?topic=${nextTopic}`,
    untouchedTopics: untouched.map((id) => ({ id, name: TOPICS_META[id].name })),
    conceptsToReview: [],
    rationale: untouched.length > 0
      ? `Try exploring ${TOPICS_META[nextTopic].name} next — you have not completed an attempt in that topic yet.`
      : `You are scoring 80%+ across all topics! Test your speed in ${TOPICS_META[nextTopic].name} Exam Mode.`,
  };
}

module.exports = {
  getTopicsMeta,
  isValidTopic,
  getLessonContent,
  createAttempt,
  getAttemptByIdForUser,
  saveAttemptResult,
  getCompletedResultsForUser,
  getUserPerformanceSummary,
  getUserMissedQuestions,
  searchCourseKnowledge,
  recommendStudyPlan,
};
