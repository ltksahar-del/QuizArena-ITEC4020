const params = new URLSearchParams(location.search), app = document.getElementById('app'), topic = params.get('topic'), data = TOPICS[topic];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = (url, label, gold = false) => `<a class="hex ${gold ? 'gold' : ''}" href="${url}">${label}</a>`;
const shuffled = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
} return a; };
async function api(url, body) { const r = await fetch('/api/' + url, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const data = await r.json(); if (!r.ok)
    throw Error(data.error); return data; }
function report(e) { app.innerHTML = `<div class="panel"><h2>${esc(e.message)}</h2>${link('topics.html', 'Back to topics')}</div>`; }
function topicCards(mode) { return Object.entries(TOPICS).map(([id, t]) => `<article class="panel"><h2>${esc(t.name)}</h2><p class="muted">${esc(t.desc)}</p><span class="pill">10 practice</span><span class="pill">10 exam</span><div class="actions">${link(`lesson.html?topic=${id}${mode ? '&mode=' + mode : ''}`, 'Study lesson')}${mode ? link(`${mode}.html?topic=${id}`, mode === 'exam' ? 'Start exam' : 'Start practice', mode === 'exam') : ''}</div></article>`).join(''); }
async function initPage() {
await window.qaAuthReady;
if (!app) {
    const topicsEl = document.getElementById('topics');
    if (topicsEl) topicsEl.innerHTML = Object.entries(TOPICS).map(([id, t]) => link(`lesson.html?topic=${id}`, esc(t.name))).join('');
}
else if (app.dataset.page === 'topics') {
    let mode = ['practice', 'exam'].includes(params.get('mode')) ? params.get('mode') : '';
    app.innerHTML = `<h1>${mode === 'exam' ? 'Exam Mode' : mode === 'practice' ? 'Practice Mode' : 'Explore Topics'}</h1><p class="muted">Choose your subject. Study the lesson first or begin a quiz.</p><div class="cards">${topicCards(mode)}</div>`;
}
else if (app.dataset.page === 'results') {
    api('results').then(r => renderResults(r)).catch(report);
}
else if (!data) {
    app.innerHTML = `<h1>Choose a topic first</h1>${link('topics.html', 'Browse topics')}`;
}
else if (app.dataset.page === 'lesson') {
    app.innerHTML = `<p class="muted"><a href="topics.html">← All topics</a></p><h1>${esc(data.name)}</h1><p>${esc(data.desc)}</p><article class="panel"><h2>Learn the essentials</h2>${data.lesson.split('\n').map(p => `<p>${esc(p)}</p>`).join('')}<h3>Code example</h3><pre class="lesson-code">${esc(data.code)}</pre></article><div class="panel"><h2>Ready to challenge yourself?</h2><p>Practice with instant explanations or take a 1-minute timed exam.</p><div class="actions">${link(`practice.html?topic=${topic}`, '▶ Start Practice')}${link(`exam.html?topic=${topic}`, '◷ Start Exam', true)}<button type="button" class="hex" id="ask-lesson-coach">✦ Ask AI Coach about ${esc(data.name)}</button></div></div>`;
    const btn = document.getElementById('ask-lesson-coach');
    if (btn) btn.onclick = () => window.qaOpenCoach && window.qaOpenCoach(`Explain the key takeaways and code example from the ${data.name} lesson.`, topic);
}
else if (['practice', 'exam'].includes(app.dataset.page)) {
    runQuiz(app.dataset.page).catch(report);
}
}
initPage().catch(report);
async function runQuiz(mode) {
    const exam = mode === 'exam', attempt = await api('attempts', { topic, mode }), qs = attempt.questions, answers = Array(qs.length).fill(null);
    let i = 0, ended = false, interval, start = attempt.started, deadline = Date.now() + attempt.duration * 1000;
    function render() { const q = qs[i], selected = answers[i], locked = !exam && selected !== null; app.innerHTML = `<div class="quiztop"><div><span class="pill">${esc(data.name)}</span><span class="pill">${exam ? 'Exam Mode' : 'Practice Mode'}</span></div>${exam ? '<div class="timer" id="timer" role="timer">01:00</div>' : ''}</div><div class="progress" aria-label="Quiz progress"><div style="width:${(i + 1) / qs.length * 100}%"></div></div><p class="muted">Question ${i + 1} of ${qs.length} · ${answers.filter(x => x !== null).length} answered</p><article class="panel"><h1>${esc(q.q)}</h1><div class="answers">${q.options.map((o, k) => { let cls = locked ? (o === q.answer ? 'correct' : o === selected ? 'wrong' : '') : (o === selected ? 'selected' : ''); return `<button class="answer ${cls}" data-index="${k}" ${locked ? 'disabled' : ''} aria-pressed="${o === selected}"><b>${'ABCD'[k]}</b><span>${esc(o)}</span>${locked && o === q.answer ? ' ✓' : locked && o === selected ? ' ✕' : ''}</button>`; }).join('')}</div><div id="feedback" aria-live="polite">${locked ? `<div class="feedback ${selected === q.answer ? 'good' : 'bad'}"><strong>${selected === q.answer ? '✓ Correct!' : '✕ Incorrect'}</strong><br>${esc(q.explanation)}<div style="margin-top:10px"><button type="button" class="coach-inline-btn" id="explain-q-btn">✦ Ask AI Coach to explain deeper</button></div></div>` : ''}</div><div class="actions">${exam ? '<button id="prev" class="hex" ' + (i === 0 ? 'disabled' : '') + '>Previous</button>' : ''}<button id="next" class="hex ${exam ? 'gold' : ''}" ${!exam && !locked ? 'disabled' : ''}>${i === qs.length - 1 ? 'Finish Quiz' : 'Next Question'} →</button>${exam ? '<button id="submit" class="hex gold">Submit Exam</button>' : ''}</div></article><a class="muted" href="lesson.html?topic=${topic}">← Back to lesson</a>`; app.querySelectorAll('.answer').forEach(b => b.onclick = () => { answers[i] = q.options[Number(b.dataset.index)]; render(); }); const explainBtn = document.getElementById('explain-q-btn'); if (explainBtn) explainBtn.onclick = () => window.qaOpenCoach && window.qaOpenCoach(`Explain why "${q.answer}" is the correct answer to: "${q.q}"`, topic); document.getElementById('next').onclick = () => { if (i === qs.length - 1) {
        if (exam && answers.includes(null) && !confirm('Some questions are unanswered. Submit anyway?'))
            return;
        finish();
    }
    else {
        i++;
        render();
    } }; if (exam) {
        document.getElementById('prev').onclick = () => { if (i > 0) {
            i--;
            render();
        } };
        document.getElementById('submit').onclick = () => { if (confirm('Submit your exam now?'))
            finish(); };
        tick();
    } }
    function tick() { if (ended)
        return; let seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)), t = document.getElementById('timer'); if (t)
        t.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; if (seconds === 0)
        finish(true); }
    async function finish(timeout = false) { if (ended)
        return; ended = true; clearInterval(interval); app.querySelectorAll('button').forEach(b => b.disabled = true); try {
        const result = await api('attempts/' + attempt.id, { answers });
        location.href = 'results.html?id=' + encodeURIComponent(result.id);
    }
    catch (e) {
        const notice = document.createElement('div');
        notice.className = 'feedback bad';
        notice.textContent = e.message;
        const retry = document.createElement('button');
        retry.className = 'hex';
        retry.textContent = 'Retry submission';
        retry.onclick = () => { notice.remove(); ended = false; finish(timeout); };
        notice.append(retry);
        app.append(notice);
    } }
    render();
    if (exam && !ended)
        interval = setInterval(tick, 250);
}
function renderResults(records, forcedId, unsaved = false) {
    const requested = forcedId || params.get('id'), r = requested ? records.find(x => String(x.id) === String(requested)) : null;
    let html = '<h1>My Results</h1>';
    if (unsaved)
        html += '<p class="feedback bad">Browser storage unavailable. This result will not be saved.</p>';
    if (r) {
        const score = Math.round(r.correct / r.total * 100), unanswered = r.items.filter(x => x.selected === null).length;
        html += `<section class="panel center"><span class="pill">${esc(TOPICS[r.topic].name)} · ${esc(r.mode)}</span><div class="score-ring" style="--pct:${score}%"><div>${score}%</div></div><h2>${score >= 80 ? 'Excellent work!' : score >= 60 ? 'Good progress!' : 'Keep practicing!'}</h2>${r.timeout ? '<p>Time expired. Your exam was submitted automatically.</p>' : ''}<div class="cards"><div><div class="stat">${r.correct}/${r.total}</div>Correct</div><div><div class="stat">${r.total - r.correct - unanswered}</div>Incorrect</div><div><div class="stat">${unanswered}</div>Unanswered</div><div><div class="stat">${Math.floor(r.seconds / 60)}m ${r.seconds % 60}s</div>Time taken</div></div><div class="actions" style="justify-content:center">${link(`${r.mode}.html?topic=${r.topic}`, 'Try Again')}${link(`lesson.html?topic=${r.topic}`, 'Review Lesson')}<button type="button" class="hex gold" id="coach-review-attempt">✦ Ask AI Coach to Review</button>${link('results.html', 'All Results')}</div></section><h2>Answer Review</h2>${r.items.map((q, i) => `<article class="panel review ${q.selected !== q.answer ? 'bad' : ''}"><h3>${i + 1}. ${esc(q.q)}</h3><p>Your answer: <strong>${esc(q.selected ?? 'Unanswered')}</strong> ${q.selected === q.answer ? '✓' : '✕'}</p><p style="color:#72efa6">Correct answer: ${esc(q.answer)}</p><p class="muted">${esc(q.explanation)}</p>${q.selected !== q.answer ? `<button type="button" class="coach-inline-btn ask-missed-q" data-idx="${i}">✦ Ask AI Coach why I missed this</button>` : ''}</article>`).join('')}`;
    }
    else {
        html += records.length ? `<div class="cards"><article class="panel"><div class="stat">${records.length}</div>Completed attempts</article><article class="panel"><div class="stat">${Math.round(records.reduce((s, x) => s + x.correct / x.total * 100, 0) / records.length)}%</div>Average score</article><article class="panel"><div class="stat">${Math.max(...records.map(x => Math.round(x.correct / x.total * 100)))}%</div>Best score</article></div><div class="actions"><button type="button" class="hex gold" id="coach-study-plan">✦ Generate Personalized AI Study Plan</button><button type="button" class="hex" id="coach-weak-topics">✦ Analyze My Weakest Topics</button></div><h2 style="margin-top:30px">Quiz History</h2>${records.map(x => `<article class="panel"><h3>${esc(TOPICS[x.topic]?.name || x.topic)} · ${esc(x.mode)}</h3><p>${x.correct}/${x.total} correct · ${Math.round(x.correct / x.total * 100)}% · ${esc(new Date(x.date).toLocaleString())}</p>${link('results.html?id=' + x.id, 'Review answers')}</article>`).join('')}` : `<section class="panel center"><h2>No attempts yet</h2><p>Complete a practice quiz or exam to see your results here.</p>${link('topics.html', 'Choose a topic')}</section>`;
    }
    app.innerHTML = html;

    const reviewBtn = document.getElementById('coach-review-attempt');
    if (reviewBtn && r) {
        reviewBtn.onclick = () => window.qaOpenCoach && window.qaOpenCoach(`Review my missed ${TOPICS[r.topic].name} questions and tell me what to focus on next.`, r.topic);
    }
    app.querySelectorAll('.ask-missed-q').forEach(btn => {
        btn.onclick = () => {
            const q = r.items[Number(btn.dataset.idx)];
            window.qaOpenCoach && window.qaOpenCoach(`For "${q.q}", I picked "${q.selected ?? 'Unanswered'}" instead of "${q.answer}". Explain the concept simply.`, r.topic);
        };
    });
    const planBtn = document.getElementById('coach-study-plan');
    if (planBtn) planBtn.onclick = () => window.qaOpenCoach && window.qaOpenCoach('Build me a personalized study plan based on my SQLite quiz history.');
    const weakBtn = document.getElementById('coach-weak-topics');
    if (weakBtn) weakBtn.onclick = () => window.qaOpenCoach && window.qaOpenCoach('Analyze my overall quiz scores, weakest topic, and top missed questions.');
}
