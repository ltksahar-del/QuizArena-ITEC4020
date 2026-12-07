(() => {
  const mainEl = document.querySelector('main');
  const pageType = mainEl?.dataset?.page || 'home';
  const params = new URLSearchParams(location.search);
  const currentTopic = params.get('topic') || null;
  const isExam = pageType === 'exam';

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Floating toggle button
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'coach-fab';
  toggleBtn.setAttribute('aria-label', 'Open AI Quiz Coach');
  toggleBtn.innerHTML = isExam ? '◷ AI Coach Paused' : '✦ AI Coach';
  if (isExam) {
    toggleBtn.disabled = true;
    toggleBtn.title = 'AI Coach is disabled during timed exams for academic integrity.';
    document.body.append(toggleBtn);
    window.qaOpenCoach = () => {};
    return;
  }
  document.body.append(toggleBtn);

  // Slide-over drawer
  const drawer = document.createElement('aside');
  drawer.className = 'coach-drawer hidden';
  drawer.setAttribute('aria-label', 'QuizArena AI Study Coach');

  const quickPrompts = currentTopic && window.TOPICS?.[currentTopic]
    ? [
        `Summarize ${TOPICS[currentTopic].name}`,
        `My missed ${TOPICS[currentTopic].name} questions`,
        `Study plan for ${TOPICS[currentTopic].name}`,
      ]
    : [
        'Analyze my weakest topics',
        'Review my missed questions',
        'Build my study plan',
      ];

  drawer.innerHTML = `
    <div class="coach-header">
      <div>
        <strong>✦ AI Study Coach</strong>
        <div class="coach-sub">Agentic SQLite + OpenAI Tutor</div>
      </div>
      <button type="button" class="coach-close" aria-label="Close AI Coach">×</button>
    </div>
    <div class="coach-chips">
      ${quickPrompts.map((p) => `<button type="button" class="coach-chip">${esc(p)}</button>`).join('')}
    </div>
    <div class="coach-messages" id="coach-messages" aria-live="polite">
      <div class="coach-msg assistant">
        Hi! I can query your <strong>SQLite quiz history</strong>, inspect your missed questions, and explain concepts from the QuizArena bank. Ask me anything!
      </div>
    </div>
    <div class="coach-status hidden" id="coach-status"></div>
    <form class="coach-form" id="coach-form">
      <input type="text" id="coach-input" placeholder="Ask about scores, missed questions, or web dev..." maxlength="1200" autocomplete="off" required>
      <button type="submit" class="coach-send">Send</button>
    </form>
  `;
  document.body.append(drawer);

  const messagesEl = drawer.querySelector('#coach-messages');
  const statusEl = drawer.querySelector('#coach-status');
  const formEl = drawer.querySelector('#coach-form');
  const inputEl = drawer.querySelector('#coach-input');
  const sendBtn = drawer.querySelector('.coach-send');

  const history = [];
  let activeTopic = currentTopic;
  let busy = false;

  function openDrawer() {
    drawer.classList.remove('hidden');
    inputEl.focus();
  }
  function closeDrawer() {
    drawer.classList.add('hidden');
  }

  toggleBtn.onclick = () => {
    if (drawer.classList.contains('hidden')) openDrawer();
    else closeDrawer();
  };
  drawer.querySelector('.coach-close').onclick = closeDrawer;

  drawer.querySelectorAll('.coach-chip').forEach((chip) => {
    chip.onclick = () => sendMessage(chip.textContent);
  });

  function appendMessage(role, text, meta = null) {
    const div = document.createElement('div');
    div.className = `coach-msg ${role}`;
    const body = document.createElement('div');
    body.className = 'coach-msg-body';
    function renderMarkdown(raw) {
      const blocks = [];
      let s = esc(raw);
      s = s.replace(/```(?:\w+)?\n?([\s\S]*?)```/g, (_, code) => {
        const idx = blocks.length;
        blocks.push(`<pre class="coach-code"><code>${code.replace(/\n$/, '')}</code></pre>`);
        return `@@CODEBLOCK_${idx}@@`;
      });
      s = s.replace(/^#{1,3}\s+(.+)$/gm, '<strong class="coach-h">$1</strong>');
      s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/`([^`\n]+)`/g, '<code class="coach-inline-code">$1</code>');
      return s.replace(/@@CODEBLOCK_(\d+)@@/g, (_, i) => blocks[Number(i)]);
    }
    if (role === 'assistant') body.innerHTML = renderMarkdown(text);
    else body.textContent = text;
    div.append(body);

    if (meta) {
      const footer = document.createElement('div');
      footer.className = 'coach-meta';
      const tools = (meta.toolsUsed || []).map((t) => `<span class="coach-tool-badge">⚙ ${esc(t.name)}</span>`).join('');
      const costStr = meta.costUsd > 0 ? `$${meta.costUsd.toFixed(5)}` : '$0.00';
      footer.innerHTML = `${tools}<span class="coach-perf">${esc(meta.model)} · ${meta.latencyMs}ms · ${costStr}</span>`;
      div.append(footer);
    }

    messagesEl.append(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function setStatus(text) {
    if (!text) {
      statusEl.classList.add('hidden');
      statusEl.textContent = '';
    } else {
      statusEl.classList.remove('hidden');
      statusEl.textContent = text;
    }
  }

  async function sendMessage(text) {
    const clean = String(text || '').trim();
    if (!clean || busy) return;
    busy = true;
    sendBtn.disabled = true;
    inputEl.value = '';

    appendMessage('user', clean);
    setStatus('Connecting to AI Study Coach...');

    try {
      const response = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          topic: activeTopic,
          history: history.slice(-6),
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalResult = null;
      let streamError = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop();

        for (const frame of frames) {
          let eventName = 'message';
          let dataLine = '';
          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            if (line.startsWith('data:')) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);

          if (eventName === 'status') setStatus(`⏳ ${payload.text}`);
          else if (eventName === 'tool_call') setStatus(`⚙ Running server tool: ${payload.name}…`);
          else if (eventName === 'tool_result') setStatus(`✓ Tool ${payload.name} returned SQLite data`);
          else if (eventName === 'done') finalResult = payload;
          else if (eventName === 'error') streamError = payload.error;
        }
      }

      if (streamError) throw new Error(streamError);
      if (!finalResult) throw new Error('No response received from AI Coach.');

      appendMessage('assistant', finalResult.reply, finalResult);
      history.push({ role: 'user', content: clean });
      history.push({ role: 'assistant', content: finalResult.reply });
    } catch (err) {
      appendMessage('error', `Error: ${err.message}`);
    } finally {
      setStatus('');
      busy = false;
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  formEl.onsubmit = (e) => {
    e.preventDefault();
    sendMessage(inputEl.value);
  };

  // Expose helper so lesson/practice/results buttons can trigger grounded prompts
  window.qaOpenCoach = (prefillPrompt, topicOverride = null) => {
    if (topicOverride) activeTopic = topicOverride;
    openDrawer();
    if (prefillPrompt) sendMessage(prefillPrompt);
  };
})();
