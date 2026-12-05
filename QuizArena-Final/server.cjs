const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { DatabaseSync } = require('node:sqlite');
const bank = require('./bank.cjs'), db = new DatabaseSync(process.env.QUIZ_DB || path.join(__dirname, 'quiz.sqlite'));
db.exec(`PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL, password TEXT NOT NULL); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT NOT NULL REFERENCES users(id),expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS questions(id TEXT PRIMARY KEY,topic TEXT,mode TEXT,body TEXT); CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY,uid TEXT NOT NULL,topic TEXT,mode TEXT,started INTEGER,questions TEXT,result TEXT);`);
const run = (s, ...a) => db.prepare(s).run(...a), get = (s, ...a) => db.prepare(s).get(...a), all = (s, ...a) => db.prepare(s).all(...a);
for (const [topic, t] of Object.entries(bank))
    for (const mode of ['practice', 'exam'])
        t[mode].forEach((q, i) => run('INSERT OR REPLACE INTO questions VALUES(?,?,?,?)', `${topic}-${mode}-${i}`, topic, mode, JSON.stringify(q)));
const meta = Object.fromEntries(Object.entries(bank).map(([id, { practice, exam, ...t }]) => [id, t]));
const token = () => crypto.randomBytes(32).toString('hex'), hash = s => crypto.createHash('sha256').update(s).digest('hex'), shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
} return a; };
const duration = 60, fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
function session(res, uid, remember = false) { const t = token(); run('INSERT INTO sessions VALUES(?,?,?)', hash(t), uid, Date.now() + 86400000 * (remember ? 30 : 1)); res.setHeader('Set-Cookie', `qa=${t}; HttpOnly; SameSite=Strict; Path=/${remember ? '; Max-Age=2592000' : ''}${process.env.SECURE_COOKIE === '1' ? '; Secure' : ''}`); }
function auth(req) { const t = (req.headers.cookie || '').match(/(?:^|;\s*)qa=([a-f0-9]{64})(?:;|$)/)?.[1]; return t ? get('SELECT users.id,users.email FROM sessions JOIN users ON users.id=sessions.uid WHERE token=? AND expires>?', hash(t), Date.now()) : null; }
async function body(req) { let s = ''; for await (const chunk of req) {
    s += chunk;
    if (s.length > 65536)
        fail(413, 'Request too large');
} try {
    return JSON.parse(s || '{}');
}
catch {
    fail(400, 'Invalid JSON');
} }
function answerList(qs, answers) { if (!Array.isArray(answers) || answers.length !== qs.length || answers.some((v, i) => v !== null && !qs[i].options.includes(v)))
    fail(400, 'Invalid answers'); return answers; }
const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost'), p = u.pathname, method = req.method;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const json = (obj, status = 200) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
    try {
        if (!p.startsWith('/api/')) {
            const name = p === '/' ? 'index.html' : p.slice(1);
            if (name === 'data.js') {
                res.writeHead(200, { 'Content-Type': 'application/javascript' });
                return res.end('const TOPICS = ' + JSON.stringify(meta) + ';');
            }
            if (!/^[\w.-]+$/.test(name))
                fail(404, 'Not found');
            const file = path.join(__dirname, 'public', name);
            if (!fs.existsSync(file) || !fs.statSync(file).isFile())
                fail(404, 'Not found');
            res.writeHead(200, { 'Content-Type': ({ '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.jpg': 'image/jpeg' })[path.extname(file)] || 'application/octet-stream' });
            return fs.createReadStream(file).pipe(res);
        }
        if (method === 'POST' && !(req.headers['content-type'] || '').startsWith('application/json'))
            fail(415, 'JSON required');
        let user = auth(req);
        if (p === '/api/me' && method === 'GET')
            return json({ user: user && !user.email.endsWith('@guest.invalid') ? user : null });
        if (p === '/api/topics' && method === 'GET')
            return json(meta);
        if (['/api/register', '/api/login'].includes(p) && method === 'POST') {
            const { username, password, remember } = await body(req);
            if (typeof username !== 'string' || !/^[a-zA-Z0-9_.-]{3,32}$/.test(username) || typeof password !== 'string' || password.length < 8 || password.length > 128)
                fail(400, 'Username: 3–32 letters, numbers, dots, underscores or hyphens. Password: 8–128 characters.');
            const e = username.toLowerCase();
            if (p.endsWith('register')) {
                if (get('SELECT id FROM users WHERE email=?', e))
                    fail(409, 'Username already registered');
                const salt = token(), id = crypto.randomUUID();
                run('INSERT INTO users VALUES(?,?,?)', id, e, salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex'));
                user = { id, email: e };
            }
            else {
                const row = get('SELECT * FROM users WHERE email=?', e), [salt, h] = (row?.password || ('0'.repeat(64) + ':' + '0'.repeat(128))).split(':');
                if (!crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), Buffer.from(h, 'hex')) || !row)
                    fail(401, 'Invalid username or password');
                user = { id: row.id, email: row.email };
            }
            const old = (req.headers.cookie || '').match(/(?:^|;\s*)qa=([a-f0-9]{64})(?:;|$)/)?.[1];
            if (old) run('DELETE FROM sessions WHERE token=?', hash(old));
            session(res, user.id, remember === true);
            return json({ user });
        }
        if (p === '/api/logout' && method === 'POST') {
            const t = (req.headers.cookie || '').match(/qa=([a-f0-9]{64})/)?.[1];
            if (t)
                run('DELETE FROM sessions WHERE token=?', hash(t));
            res.setHeader('Set-Cookie', 'qa=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
            return json({ ok: true });
        }
        if (!user) {
            const id = crypto.randomUUID();
            const email = id + '@guest.invalid';
            run('INSERT INTO users VALUES(?,?,?)', id, email, token() + ':' + crypto.randomBytes(64).toString('hex'));
            session(res, id, true);
            user = { id, email };
        }
        if (p === '/api/attempts' && method === 'POST') {
            const { topic, mode } = await body(req);
            if (!Object.hasOwn(bank, topic) || !['practice', 'exam'].includes(mode))
                fail(400, 'Invalid topic or mode');
            const qs = shuffle(all('SELECT body FROM questions WHERE topic=? AND mode=?', topic, mode).map(x => JSON.parse(x.body))).map(q => ({ ...q, options: shuffle(q.options) }));
            const id = crypto.randomUUID(), started = Date.now();
            run('INSERT INTO attempts VALUES(?,?,?,?,?,?,NULL)', id, user.id, topic, mode, started, JSON.stringify(qs));
            return json({ id, started, duration, questions: qs.map(({ answer, explanation, ...q }) => mode === 'practice' ? { ...q, answer, explanation } : q) });
        }
        if (p === '/api/results' && method === 'GET')
            return json(all('SELECT result FROM attempts WHERE uid=? AND result IS NOT NULL ORDER BY started DESC', user.id).map(x => JSON.parse(x.result)));
        const match = p.match(/^\/api\/attempts\/([a-f0-9-]+)$/);
        if (match && method === 'POST') {
            const a = get('SELECT * FROM attempts WHERE id=? AND uid=?', match[1], user.id);
            if (!a)
                fail(404, 'Attempt not found');
            if (a.result)
                return json(JSON.parse(a.result));
            const qs = JSON.parse(a.questions), { answers } = await body(req);
            answerList(qs, answers);
            const elapsed = Date.now() - a.started, exam = a.mode === 'exam', timeout = exam && elapsed >= duration * 1000; // Small transport grace for automatic submit; late answers rejected.
            if (exam && elapsed > duration * 1000 + 3000)
                fail(409, 'Exam expired before submission reached server. Start a new attempt.');
            const r = { id: a.id, topic: a.topic, mode: a.mode, correct: qs.filter((q, i) => q.answer === answers[i]).length, total: qs.length, seconds: Math.min(exam ? duration : Infinity, Math.round(elapsed / 1000)), date: new Date().toISOString(), timeout, items: qs.map((q, i) => ({ ...q, selected: answers[i] })) };
            run('UPDATE attempts SET result=? WHERE id=? AND result IS NULL', JSON.stringify(r), a.id);
            return json(r);
        }
        fail(404, 'Not found');
    }
    catch (e) {
        if (!e.status)
            console.error(e);
        json({ error: e.status ? e.message : 'Server error' }, e.status || 500);
    }
});
server.listen(Number(process.env.PORT || 8000), '127.0.0.1', () => console.log('QuizArena: http://localhost:' + (process.env.PORT || 8000)));
