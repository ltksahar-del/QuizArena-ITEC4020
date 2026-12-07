'use strict';

const { DatabaseSync } = require('node:sqlite');
const config = require('../config.cjs');
const bank = require('../../bank.cjs');

let dbInstance = null;

function initDatabase(dbPath = config.QUIZ_DB) {
  if (dbInstance) return dbInstance;

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      topic TEXT NOT NULL,
      mode TEXT NOT NULL,
      body TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attempts (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      topic TEXT NOT NULL,
      mode TEXT NOT NULL,
      started INTEGER NOT NULL,
      questions TEXT NOT NULL,
      result TEXT
    );

    CREATE TABLE IF NOT EXISTS ai_logs (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      prompt TEXT NOT NULL,
      response TEXT NOT NULL,
      model TEXT NOT NULL,
      tools_used TEXT NOT NULL,
      prompt_tokens INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      latency_ms INTEGER NOT NULL DEFAULT 0,
      cost_usd REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS eval_runs (
      id TEXT PRIMARY KEY,
      run_date TEXT NOT NULL,
      model TEXT NOT NULL,
      mode TEXT NOT NULL,
      dataset_size INTEGER NOT NULL,
      summary_json TEXT NOT NULL,
      results_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_attempts_uid_started ON attempts(uid, started DESC);
    CREATE INDEX IF NOT EXISTS idx_questions_topic_mode ON questions(topic, mode);
    CREATE INDEX IF NOT EXISTS idx_ai_logs_created ON ai_logs(created_at DESC);
  `);

  // Seed question bank into SQLite
  const upsertQuestion = db.prepare('INSERT OR REPLACE INTO questions (id, topic, mode, body) VALUES (?, ?, ?, ?)');
  for (const [topic, t] of Object.entries(bank)) {
    for (const mode of ['practice', 'exam']) {
      t[mode].forEach((q, i) => {
        upsertQuestion.run(`${topic}-${mode}-${i}`, topic, mode, JSON.stringify(q));
      });
    }
  }

  dbInstance = db;
  return dbInstance;
}

function getDb() {
  return dbInstance || initDatabase();
}

function run(sql, ...params) {
  return getDb().prepare(sql).run(...params);
}

function get(sql, ...params) {
  return getDb().prepare(sql).get(...params);
}

function all(sql, ...params) {
  return getDb().prepare(sql).all(...params);
}

module.exports = {
  initDatabase,
  getDb,
  run,
  get,
  all,
};
