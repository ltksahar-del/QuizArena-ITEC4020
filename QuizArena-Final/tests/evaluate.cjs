'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const bank = require('../bank.cjs');

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'quiztest-'));
const port = 18762;
const child = spawn(process.execPath, [path.join(__dirname, '../server.cjs')], {
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    QUIZ_DB: path.join(temp, 'test.sqlite'),
    OPENAI_MOCK: '1',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});

let cookie = '';
const rows = [];
const checks = [];

async function req(url, data, c = cookie) {
  const r = await fetch(`http://127.0.0.1:${port}/api/${url}`, {
    method: data === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: c },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie') };
}

async function check(name, fn) {
  try {
    await fn();
    checks.push({ name, result: 'PASS' });
  } catch (e) {
    checks.push({ name, result: 'FAIL', detail: e.message });
  }
}

(async () => {
  try {
    await new Promise((resolve, reject) => {
      child.stdout.once('data', resolve);
      child.once('error', reject);
      child.once('exit', reject);
    });

    // Core Auth Checks (original)
    let r = await req('register', { username: 'teststudent', password: 'Testing123', remember: true });
    assert.equal(r.status, 200);
    cookie = r.cookie.split(';')[0];
    checks.push({ name: 'Register and persistent cookie', result: r.cookie.includes('Max-Age=2592000') ? 'PASS' : 'FAIL' });

    await check('Duplicate username rejected', async () =>
      assert.equal((await req('register', { username: 'teststudent', password: 'Testing123' })).status, 409)
    );
    await check('Wrong password rejected', async () =>
      assert.equal((await req('login', { username: 'teststudent', password: 'Wrong1234' })).status, 401)
    );

    // 20 Automated Grading Attempts (original)
    for (const [topic, t] of Object.entries(bank)) {
      for (const mode of ['practice', 'exam']) {
        for (const expected of [10, 4]) {
          let row = { topic: t.name, mode, expected, actual: null, result: 'FAIL' };
          try {
            let a = await req('attempts', { topic, mode });
            assert.equal(a.status, 200);
            assert.equal(a.data.questions.length, 10);
            assert.equal(a.data.duration, 60);
            if (mode === 'exam') assert(a.data.questions.every((q) => !('answer' in q) && !('explanation' in q)));
            let answers = a.data.questions.map((q, i) => {
              let key = t[mode].find((x) => x.q === q.q).answer;
              return i < expected ? key : q.options.find((o) => o !== key);
            });
            let s = await req('attempts/' + a.data.id, { answers });
            assert.equal(s.status, 200);
            row.actual = s.data.correct;
            assert.equal(s.data.total, 10);
            assert.equal(row.actual, expected);
            row.result = 'PASS';
          } catch (e) {
            row.error = e.message;
          }
          rows.push(row);
        }
      }
    }

    // Original Session & Isolation Checks
    await check('History contains all 20 attempts', async () => assert.equal((await req('results')).data.length, 20));
    await check('Invalid topic rejected', async () =>
      assert.equal((await req('attempts', { topic: 'invalid', mode: 'exam' })).status, 400)
    );
    await check('Logout revokes session', async () => {
      await req('logout', {});
      assert.equal((await req('me')).data.user, null);
    });
    await check('Login restores history', async () => {
      let lr = await req('login', { username: 'teststudent', password: 'Testing123' });
      assert.equal(lr.status, 200);
      cookie = lr.cookie.split(';')[0];
      assert.equal((await req('results')).data.length, 20);
    });
    await check('Another account cannot access history', async () => {
      let or = await req('register', { username: 'otherstudent', password: 'Testing123' }, '');
      assert.equal(or.status, 200);
      assert.equal((await req('results', undefined, or.cookie.split(';')[0])).data.length, 0);
    });

    // New v3 AI, Analytics & Evaluation API Checks
    await check('GET /api/health returns 200 ok', async () => {
      const h = await req('health');
      assert.equal(h.status, 200);
      assert.equal(h.data.ok, true);
    });
    await check('GET /api/analytics returns performance summary', async () => {
      const an = await req('analytics');
      assert.equal(an.status, 200);
      assert.equal(an.data.summary.totalAttempts, 20);
    });
    await check('POST /api/ai/chat rejects empty prompt with 400', async () => {
      const bad = await req('ai/chat', { message: ' ' });
      assert.equal(bad.status, 400);
    });
    await check('POST /api/ai/chat executes SQLite agentic tool', async () => {
      const chat = await req('ai/chat', { message: 'What is my average score and weakest topic?' });
      assert.equal(chat.status, 200);
      assert(chat.data.toolsUsed.some((t) => t.name === 'get_user_performance_summary'));
      assert(chat.data.reply.includes('20'));
    });
    await check('GET /api/evaluation/dataset has >= 30 labelled questions', async () => {
      const ds = await req('evaluation/dataset');
      assert.equal(ds.status, 200);
      assert(ds.data.count >= 30);
    });
    await check('GET /api/evaluation returns evaluation report and telemetry', async () => {
      const ev = await req('evaluation');
      assert.equal(ev.status, 200);
      assert(ev.data.evaluation && ev.data.liveTelemetry);
      assert(ev.data.liveTelemetry.totalCalls >= 1);
    });

    const out = { date: new Date().toISOString(), node: process.version, rows, checks };
    fs.writeFileSync(process.argv[2] || 'test-results.json', JSON.stringify(out, null, 2));
    console.log(JSON.stringify(out, null, 2));
    if ([...rows, ...checks].some((x) => x.result !== 'PASS')) process.exitCode = 1;
  } finally {
    child.kill();
    await new Promise((r) => child.once('exit', r));
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
  child.kill();
});
