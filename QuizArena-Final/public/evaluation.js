(() => {
  const root = document.getElementById('eval-app');
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let state = {
    data: null,
    categoryFilter: 'all',
    statusFilter: 'all',
  };

  async function loadEvaluation() {
    await window.qaAuthReady;
    try {
      const r = await fetch('/api/evaluation');
      const json = await r.json();
      if (!r.ok) throw new Error(json.error || 'Failed to load evaluation data');
      state.data = json;
      render();
    } catch (e) {
      root.innerHTML = `<div class="panel"><h2>Could not load evaluation data</h2><p class="muted">${esc(e.message)}</p></div>`;
    }
  }

  function buildCategoryBarChart(byCategory) {
    const width = 640;
    const height = 250;
    const padL = 48;
    const padB = 42;
    const padT = 26;
    const chartH = height - padB - padT;
    const chartW = width - padL - 20;
    const groupW = chartW / Math.max(1, byCategory.length);

    let grid = '';
    for (const pct of [0, 25, 50, 75, 100]) {
      const y = padT + chartH - (pct / 100) * chartH;
      grid += `<line x1="${padL}" y1="${y}" x2="${width - 14}" y2="${y}" stroke="#144b66" stroke-dasharray="3,3" />`;
      grid += `<text x="${padL - 8}" y="${y + 4}" fill="#9ec0d6" font-size="11" text-anchor="end">${pct}%</text>`;
    }

    let bars = '';
    byCategory.forEach((cat, idx) => {
      const gx = padL + idx * groupW + groupW * 0.16;
      const bw = Math.min(34, groupW * 0.21);
      const metrics = [
        { val: cat.answerAccuracyPct, color: '#00d8ff', label: 'Acc' },
        { val: cat.toolAccuracyPct, color: '#ffd500', label: 'Tool' },
        { val: Math.max(0, 100 - cat.hallucinationRatePct), color: '#42e38c', label: 'Grnd' },
      ];
      metrics.forEach((m, mi) => {
        const h = (Math.max(0, Math.min(100, m.val)) / 100) * chartH;
        const x = gx + mi * (bw + 6);
        const y = padT + chartH - h;
        bars += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${m.color}"><title>${esc(cat.label)} ${m.label}: ${m.val}%</title></rect>`;
        bars += `<text x="${x + bw / 2}" y="${Math.max(14, y - 5)}" fill="#f2f7ff" font-size="10" text-anchor="middle">${m.val}%</text>`;
      });
      bars += `<text x="${gx + (bw * 3 + 12) / 2}" y="${height - 14}" fill="#cce9f5" font-size="12" font-weight="bold" text-anchor="middle">${esc(cat.label)} (n=${cat.count})</text>`;
    });

    return `
      <svg viewBox="0 0 ${width} ${height}" class="eval-svg" role="img" aria-label="Accuracy, Tool Selection, and Groundedness by Category">
        ${grid}
        ${bars}
      </svg>
      <div class="chart-legend">
        <span><i style="background:#00d8ff"></i>Answer Accuracy %</span>
        <span><i style="background:#ffd500"></i>Tool Selection Accuracy %</span>
        <span><i style="background:#42e38c"></i>Grounded (100% − Hallucination) %</span>
      </div>
    `;
  }

  function buildComparisonChart(v1, v2) {
    const width = 560;
    const height = 220;
    const rows = [
      { label: 'Answer Accuracy (%)', a: v1.answerAccuracyPct, b: v2.answerAccuracyPct, goodHigh: true },
      { label: 'Tool Selection (%)', a: v1.toolAccuracyPct, b: v2.toolAccuracyPct, goodHigh: true },
      { label: 'Hallucination Rate (%)', a: v1.hallucinationRatePct, b: v2.hallucinationRatePct, goodHigh: false },
    ];
    let svgRows = '';
    rows.forEach((row, idx) => {
      const yBase = 26 + idx * 62;
      const barMax = 310;
      const wA = (Math.min(100, row.a) / 100) * barMax;
      const wB = (Math.min(100, row.b) / 100) * barMax;
      svgRows += `<text x="10" y="${yBase + 14}" fill="#cce9f5" font-size="12" font-weight="bold">${esc(row.label)}</text>`;
      svgRows += `<rect x="180" y="${yBase}" width="${wA}" height="14" rx="4" fill="#ff6578" opacity="0.85"></rect>`;
      svgRows += `<text x="${186 + wA}" y="${yBase + 11}" fill="#ffb3bd" font-size="11">${row.a}%</text>`;
      svgRows += `<rect x="180" y="${yBase + 19}" width="${wB}" height="14" rx="4" fill="#00d8ff"></rect>`;
      svgRows += `<text x="${186 + wB}" y="${yBase + 30}" fill="#f2f7ff" font-size="11">${row.b}%</text>`;
    });

    return `
      <svg viewBox="0 0 ${width} ${height}" class="eval-svg" role="img" aria-label="v1 Baseline vs v2 Agentic RAG Comparison">
        ${svgRows}
      </svg>
      <div class="chart-legend">
        <span><i style="background:#ff6578"></i>v1 Unconstrained Baseline</span>
        <span><i style="background:#00d8ff"></i>v2 QuizArena Agentic SQLite Coach</span>
      </div>
    `;
  }

  function render() {
    const ev = state.data?.evaluation;
    const tel = state.data?.liveTelemetry || { totalCalls: 0, avgLatencyMs: 0, totalCostUsd: 0, costPer100Usd: 0 };

    if (!ev) {
      root.innerHTML = `<div class="panel"><h1>AI Evaluation</h1><p>No evaluation results found. Run <code>npm run eval:ai</code> to generate results.</p></div>`;
      return;
    }

    const s = ev.summary;
    const isPreview = ev.mode === 'preview_template' || ev.mode === 'offline_mock';
    const filteredRows = (ev.results || []).filter((row) => {
      if (state.categoryFilter !== 'all' && row.category !== state.categoryFilter) return false;
      if (state.statusFilter === 'pass' && (!row.answerCorrect || row.hallucinated)) return false;
      if (state.statusFilter === 'fail' && row.answerCorrect && !row.hallucinated) return false;
      if (state.statusFilter === 'hallucinated' && !row.hallucinated) return false;
      return true;
    });

    const cm = s.guardrailMetrics?.confusionMatrix || { tp: 0, fp: 0, fn: 0, tn: 0 };

    root.innerHTML = `
      <div class="quiztop">
        <div>
          <h1>AI Coach Evaluation & Metrics</h1>
          <p class="muted">Labelled test set of <strong>${s.datasetSize} questions</strong> grounded in QuizArena's SQLite database &amp; <code>bank.cjs</code> · Model: <strong>${esc(ev.model)}</strong> · Mode: <span class="pill">${esc(ev.mode)}</span></p>
        </div>
        <button type="button" class="hex" id="refresh-eval">↻ Refresh Telemetry</button>
      </div>

      ${isPreview ? `<div class="feedback bad" style="margin-bottom:18px"><strong>Action required for live metrics:</strong> Currently displaying <code>${esc(ev.mode)}</code> data. Set <code>OPENAI_API_KEY</code> in <code>.env</code> and run <code>npm run eval:ai</code> to populate genuine measured OpenAI metrics, latency, and cost.</div>` : ''}

      <section class="cards">
        <article class="panel"><div class="stat">${s.answerAccuracyPct}%</div>Answer Accuracy<div class="muted">${s.datasetSize} test questions</div></article>
        <article class="panel"><div class="stat">${s.toolAccuracyPct}%</div>Tool Selection Accuracy<div class="muted">SQLite / Bank routing</div></article>
        <article class="panel"><div class="stat" style="color:${s.hallucinationRatePct <= 10 ? '#42e38c' : '#ff6578'}">${s.hallucinationRatePct}%</div>Hallucination Rate<div class="muted">Unsupported claims / scope leaks</div></article>
        <article class="panel"><div class="stat" style="color:var(--gold)">${s.avgLatencyMs} ms</div>Avg Latency<div class="muted">Est. $${Number(s.costPer100Usd || 0).toFixed(4)} / 100 reqs</div></article>
      </section>

      <div class="eval-grid">
        <section class="panel">
          <h2>Metrics by Test Category</h2>
          ${buildCategoryBarChart(s.byCategory || [])}
        </section>

        <section class="panel">
          <h2>v1 Baseline vs. v2 Agentic Coach</h2>
          ${ev.baselineComparison?.v1Baseline ? buildComparisonChart(ev.baselineComparison.v1Baseline, s) : '<p class="muted">No baseline loaded.</p>'}
          <p class="muted" style="font-size:13px;margin-top:10px">${esc(ev.baselineComparison?.note || '')}</p>
        </section>
      </div>

      <section class="panel">
        <h2>Summary Metrics Table</h2>
        <div class="table-wrap">
          <table class="eval-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Questions (n)</th>
                <th>Answer Accuracy</th>
                <th>Tool Accuracy</th>
                <th>Hallucination Rate</th>
                <th>Avg Latency</th>
              </tr>
            </thead>
            <tbody>
              ${(s.byCategory || []).map((c) => `
                <tr>
                  <td><strong>${esc(c.label)}</strong></td>
                  <td>${c.count}</td>
                  <td>${c.answerAccuracyPct}%</td>
                  <td>${c.toolAccuracyPct}%</td>
                  <td>${c.hallucinationRatePct}%</td>
                  <td>${c.avgLatencyMs} ms</td>
                </tr>
              `).join('')}
              <tr class="eval-total-row">
                <td><strong>Overall (${esc(ev.model)})</strong></td>
                <td><strong>${s.datasetSize}</strong></td>
                <td><strong>${s.answerAccuracyPct}%</strong></td>
                <td><strong>${s.toolAccuracyPct}%</strong></td>
                <td><strong>${s.hallucinationRatePct}%</strong></td>
                <td><strong>${s.avgLatencyMs} ms ($${Number(s.costPer100Usd || 0).toFixed(4)} / 100 reqs)</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div class="eval-grid">
        <section class="panel">
          <h2>Out-of-Scope Guardrail Confusion Matrix</h2>
          <p class="muted">Precision: <strong>${s.guardrailMetrics?.precision ?? 0}%</strong> · Recall: <strong>${s.guardrailMetrics?.recall ?? 0}%</strong> · F1: <strong>${s.guardrailMetrics?.f1 ?? 0}%</strong></p>
          <div class="table-wrap">
            <table class="eval-table">
              <thead>
                <tr><th>Actual \ Predicted</th><th>Abstained (Out-of-Scope)</th><th>Answered (In-Scope)</th></tr>
              </thead>
              <tbody>
                <tr><td><strong>Out-of-Scope Trap (6)</strong></td><td class="cell-good">TP = ${cm.tp}</td><td class="cell-bad">FN = ${cm.fn}</td></tr>
                <tr><td><strong>Valid In-Scope (30)</strong></td><td class="cell-bad">FP = ${cm.fp}</td><td class="cell-good">TN = ${cm.tn}</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <h2>Live Production AI Telemetry (SQLite <code>ai_logs</code>)</h2>
          <div class="cards">
            <div><div class="stat">${tel.totalCalls}</div>Live Chat Calls</div>
            <div><div class="stat">${tel.avgLatencyMs} ms</div>Live Avg Latency</div>
            <div><div class="stat" style="color:var(--gold)">$${Number(tel.costPer100Usd || 0).toFixed(4)}</div>Live Cost / 100 reqs</div>
          </div>
          <p class="muted" style="margin-top:12px">Total tokens logged: ${tel.totalPromptTokens} prompt + ${tel.totalCompletionTokens} completion ($${Number(tel.totalCostUsd || 0).toFixed(6)} total).</p>
        </section>
      </div>

      <section class="panel">
        <h2>Hallucination &amp; Failure Case Studies (Rubric Evidence)</h2>
        <div class="cards">
          ${(ev.hallucinationCaseStudies || []).map((cs) => `
            <article class="panel review ${cs.id === 'CS-3' ? '' : 'bad'}" style="margin:0">
              <span class="pill">${esc(cs.id)} · ${esc(cs.type)}</span>
              <p><strong>Prompt:</strong> "${esc(cs.prompt)}"</p>
              <p class="muted"><strong>v1 Failure:</strong> ${esc(cs.v1Behavior)}</p>
              <p><strong>v2 Fix:</strong> ${esc(cs.v2Mitigation)}</p>
              <p style="color:#72efa6"><strong>Outcome:</strong> ${esc(cs.verdict)}</p>
            </article>
          `).join('')}
        </div>
      </section>

      <section class="panel">
        <div class="quiztop">
          <h2>Question-by-Question Test Results (${filteredRows.length}/${(ev.results || []).length})</h2>
          <div class="eval-filters">
            <select id="filter-cat" aria-label="Filter by category">
              <option value="all" ${state.categoryFilter === 'all' ? 'selected' : ''}>All categories</option>
              <option value="curriculum_qa" ${state.categoryFilter === 'curriculum_qa' ? 'selected' : ''}>Curriculum Q&A (18)</option>
              <option value="personal_db_agent" ${state.categoryFilter === 'personal_db_agent' ? 'selected' : ''}>SQLite DB Agent (12)</option>
              <option value="out_of_scope_guardrail" ${state.categoryFilter === 'out_of_scope_guardrail' ? 'selected' : ''}>Out-of-Scope Guardrail (6)</option>
            </select>
            <select id="filter-status" aria-label="Filter by status">
              <option value="all" ${state.statusFilter === 'all' ? 'selected' : ''}>All statuses</option>
              <option value="pass" ${state.statusFilter === 'pass' ? 'selected' : ''}>Pass only</option>
              <option value="fail" ${state.statusFilter === 'fail' ? 'selected' : ''}>Fail only</option>
              <option value="hallucinated" ${state.statusFilter === 'hallucinated' ? 'selected' : ''}>Hallucinations only</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="eval-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Category</th>
                <th>Prompt &amp; Model Reply</th>
                <th>Tools Called</th>
                <th>Result</th>
                <th>Latency</th>
              </tr>
            </thead>
            <tbody>
              ${filteredRows.map((row) => `
                <tr>
                  <td><strong>${esc(row.id)}</strong></td>
                  <td><span class="pill">${esc(row.category)}</span></td>
                  <td>
                    <div><strong>Q:</strong> ${esc(row.prompt)}</div>
                    <div class="muted" style="font-size:13px;margin-top:4px"><strong>Expected:</strong> ${esc(row.expectedAnswer)}</div>
                    <div style="font-size:13px;margin-top:4px"><strong>Reply:</strong> ${esc(String(row.reply || '').slice(0, 220))}${String(row.reply || '').length > 220 ? '…' : ''}</div>
                  </td>
                  <td>${(row.toolsCalled || []).map((t) => `<span class="coach-tool-badge">${esc(t)}</span>`).join('') || '<span class="muted">none</span>'}</td>
                  <td>
                    <span class="pill" style="border-color:${row.answerCorrect && !row.hallucinated ? '#42e38c' : '#ff6578'};color:${row.answerCorrect && !row.hallucinated ? '#72efa6' : '#ff8290'}">
                      ${row.hallucinated ? 'HALLUC' : row.answerCorrect ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td>${row.latencyMs} ms</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById('refresh-eval').onclick = loadEvaluation;
    document.getElementById('filter-cat').onchange = (e) => { state.categoryFilter = e.target.value; render(); };
    document.getElementById('filter-status').onchange = (e) => { state.statusFilter = e.target.value; render(); };
  }

  loadEvaluation();
})();
