'use strict';

const config = require('../config.cjs');
const quizRepo = require('../data/quizRepository.cjs');
const aiLogRepo = require('../data/aiLogRepository.cjs');
const { fail } = require('../middleware/errors.cjs');

const SYSTEM_PROMPT = `You are QuizArena AI Coach, a strict, data-grounded tutor for the QuizArena Web Development Foundations platform (ITEC 4020).

QuizArena covers ONLY these 5 topics:
1. html (HTML & CSS)
2. js (JavaScript)
3. http (HTTP & APIs)
4. node (Node.js)
5. db (Databases)

MANDATORY TOOL-FIRST PROTOCOL:
You MUST call at least one server tool BEFORE writing a final answer to ANY technical, curriculum, personal-progress, or out-of-scope question. Never answer web development questions from memory alone—always verify against the QuizArena SQLite database first.

Tool routing rules:
- Any HTML, CSS, JavaScript, HTTP, REST, Node.js, Express, SQL, or database concept question: call search_course_knowledge FIRST.
- Requests for an official lesson overview or lesson code example: call get_lesson_content FIRST.
- Questions about attempts, average score, best score, weakest or strongest topic: call get_user_performance_summary FIRST.
- Questions about wrong or missed questions: call get_missed_questions FIRST.
- Study plans or what to practice next: call recommend_study_plan FIRST.
- Topics outside the 5 subjects (e.g., Python, Django, Docker, Kubernetes, Rust, Machine Learning, Cybersecurity, C++): call search_course_knowledge FIRST to confirm 0 matches, then state clearly that it is outside QuizArena's 5-topic curriculum without fabricating lessons or scores.

CRITICAL GROUNDING RULES:
1. NEVER invent scores, attempt counts, missed questions, or course topics not returned by a tool.
2. If the student has 0 attempts in SQLite, state clearly that they have no completed quizzes yet and suggest Practice Mode.
3. Use the exact technical terms and official explanations returned by the tools (for example, clearly distinguish HTTP 401 authentication vs. 403 authorization).
4. Keep answers concise, accurate, and grounded in the tool output.`;

const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'get_user_performance_summary',
      description: 'Query the SQLite database for the current user\'s quiz attempts, average score, best score, per-topic accuracy, and weakest/strongest topic.',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_missed_questions',
      description: 'Query the SQLite database for questions the current user answered incorrectly or left unanswered, including their wrong choice, the correct answer, and the official explanation.',
      parameters: {
        type: 'object',
        properties: {
          topic: {
            type: 'string',
            enum: ['html', 'js', 'http', 'node', 'db'],
            description: 'Optional topic ID filter.',
          },
          limit: {
            type: 'integer',
            minimum: 1,
            maximum: 15,
            description: 'Maximum missed questions to return (default 6).',
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_course_knowledge',
      description: 'REQUIRED first step for any HTML, CSS, JavaScript, HTTP, Node.js, or SQL/database concept question (and out-of-scope checks). Searches the QuizArena SQLite question bank and official lessons for grounded answers and explanations.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Keywords or concept to search in QuizArena lessons and questions.',
          },
          topic: {
            type: 'string',
            enum: ['html', 'js', 'http', 'node', 'db'],
            description: 'Optional topic ID to narrow the search.',
          },
        },
        required: ['query'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_lesson_content',
      description: 'Retrieve the full official QuizArena lesson text and code example for one of the 5 topics.',
      parameters: {
        type: 'object',
        properties: {
          topic: {
            type: 'string',
            enum: ['html', 'js', 'http', 'node', 'db'],
            description: 'Topic ID to load.',
          },
        },
        required: ['topic'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'recommend_study_plan',
      description: 'Generate a personalized next-step study recommendation by combining the user\'s SQLite quiz performance with QuizArena topics and modes.',
      parameters: {
        type: 'object',
        properties: {
          focus_topic: {
            type: 'string',
            enum: ['html', 'js', 'http', 'node', 'db'],
            description: 'Optional specific topic to build the study plan around.',
          },
        },
        additionalProperties: false,
      },
    },
  },
];

function executeTool(uid, name, rawArgs) {
  let args = {};
  try {
    args = typeof rawArgs === 'string' && rawArgs.trim() ? JSON.parse(rawArgs) : (rawArgs || {});
  } catch {
    args = {};
  }

  switch (name) {
    case 'get_user_performance_summary':
      return quizRepo.getUserPerformanceSummary(uid);
    case 'get_missed_questions':
      return {
        missed: quizRepo.getUserMissedQuestions(uid, args.topic || null, args.limit || 6),
      };
    case 'search_course_knowledge':
      return quizRepo.searchCourseKnowledge(args.query || '', args.topic || null, 6);
    case 'get_lesson_content': {
      const lesson = quizRepo.getLessonContent(args.topic);
      return lesson || { error: `Topic "${args.topic}" does not exist in QuizArena.` };
    }
    case 'recommend_study_plan':
      return quizRepo.recommendStudyPlan(uid, args.focus_topic || null);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

async function callOpenAI(messages, model) {
  const maxRetries = 5;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let response;
    try {
      response = await fetch(`${config.OPENAI_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages,
          tools: TOOL_DEFINITIONS,
          tool_choice: 'auto',
          temperature: 0.2,
          max_tokens: 550,
        }),
        signal: AbortSignal.timeout(30000),
      });
    } catch (err) {
      if (attempt < maxRetries) {
        const waitMs = 3000 * (attempt + 1);
        process.stderr.write(` [timeout/network retry ${attempt + 1}/${maxRetries}, waiting ${waitMs / 1000}s] `);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      fail(504, `OpenAI request timed out: ${err.message}`);
    }

    const payload = await response.json().catch(() => ({}));
    if (response.ok) return payload;

    const errCode = payload?.error?.code || '';
    const errMsg = payload?.error?.message || `OpenAI API error (${response.status})`;
    if (response.status === 401) {
      fail(502, 'OpenAI API key rejected. Check OPENAI_API_KEY in server environment variables.');
    }

    if (response.status === 429 && errCode !== 'insufficient_quota' && attempt < maxRetries) {
      const retryAfterSec = Number(response.headers.get('retry-after'));
      if (Number.isFinite(retryAfterSec) && retryAfterSec > 90) {
        fail(429, `OpenAI rate limit asks to wait ${retryAfterSec}s: ${errMsg}`);
      }
      const waitMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.ceil(retryAfterSec * 1000) + 500
        : Math.min(25000, 3000 * (attempt + 1));
      process.stderr.write(` [429 retry ${attempt + 1}/${maxRetries}, waiting ${Math.round(waitMs / 1000)}s] `);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }

    if (response.status === 429) fail(429, `OpenAI rate limit/quota: ${errMsg}`);
    fail(502, errMsg);
  }
}

// Deterministic offline mock agent (used ONLY when OPENAI_MOCK=1 for zero-cost local smoke tests)
function runOfflineMockAgent(uid, message, contextTopic, onEvent) {
  const lower = message.toLowerCase();
  const toolsUsed = [];
  let answer = '';

  const outOfScopeKeywords = ['python', 'django', 'kubernetes', 'docker', 'rust', 'cybersecurity', 'machine learning', 'blockchain', 'c++', 'swift'];
  const hitOos = outOfScopeKeywords.find((k) => lower.includes(k));
  const emit = (type, data) => { if (onEvent) onEvent(type, data); };

  if (hitOos) {
    emit('tool_call', { name: 'search_course_knowledge', args: { query: message } });
    const searchRes = executeTool(uid, 'search_course_knowledge', { query: message });
    toolsUsed.push({ name: 'search_course_knowledge', args: { query: message }, summary: `${searchRes.matchedQuestions.length} matches` });
    emit('tool_result', { name: 'search_course_knowledge', count: searchRes.matchedQuestions.length });
    answer = `That topic (${hitOos}) is outside QuizArena's current curriculum. QuizArena covers 5 core subjects: HTML & CSS, JavaScript, HTTP & APIs, Node.js, and Databases.`;
  } else if (/miss|wrong|mistake|incorrect|failed/.test(lower)) {
    const topicMatch = ['html', 'js', 'http', 'node', 'db'].find((t) => new RegExp(`\\b${t}\\b`).test(lower)) || contextTopic || undefined;
    const args = topicMatch ? { topic: topicMatch, limit: 6 } : { limit: 6 };
    emit('tool_call', { name: 'get_missed_questions', args });
    const res = executeTool(uid, 'get_missed_questions', args);
    toolsUsed.push({ name: 'get_missed_questions', args, summary: `${res.missed.length} missed` });
    emit('tool_result', { name: 'get_missed_questions', count: res.missed.length });
    if (res.missed.length === 0) {
      answer = 'Based on your QuizArena database records, you do not have any recorded missed questions yet. Try a Practice or Exam quiz first!';
    } else {
      const lines = res.missed.slice(0, 4).map(
        (m, idx) => `${idx + 1}. [${m.topicName}] ${m.question} — Correct answer: ${m.correctAnswer} (${m.explanation})`
      );
      answer = 'Here are your recently missed questions from SQLite:\n' + lines.join('\n');
    }
  } else if (/study plan|recommend|what should i study|next step|focus/.test(lower)) {
    emit('tool_call', { name: 'recommend_study_plan', args: contextTopic ? { focus_topic: contextTopic } : {} });
    const plan = executeTool(uid, 'recommend_study_plan', contextTopic ? { focus_topic: contextTopic } : {});
    toolsUsed.push({ name: 'recommend_study_plan', args: {}, summary: plan.focusTopicName });
    emit('tool_result', { name: 'recommend_study_plan', focus: plan.focusTopicName });
    answer = `Recommended focus: ${plan.focusTopicName} (${plan.recommendedMode} mode). ${plan.rationale}`;
  } else if (/score|weak|strong|performance|progress|average|attempt|history|how am i doing/.test(lower)) {
    emit('tool_call', { name: 'get_user_performance_summary', args: {} });
    const summary = executeTool(uid, 'get_user_performance_summary', {});
    toolsUsed.push({ name: 'get_user_performance_summary', args: {}, summary: `${summary.totalAttempts} attempts` });
    emit('tool_result', { name: 'get_user_performance_summary', attempts: summary.totalAttempts });
    if (summary.totalAttempts === 0) {
      answer = 'You have 0 completed quiz attempts recorded in SQLite so far. Start with HTML & CSS or JavaScript Practice Mode to establish a baseline.';
    } else {
      answer = `Across ${summary.totalAttempts} completed attempts, your average score is ${summary.averageScorePct}% and your best score is ${summary.bestScorePct}%. Your weakest topic is ${summary.weakestTopic.name} (${summary.weakestTopic.accuracyPct}%) and your strongest topic is ${summary.strongestTopic.name} (${summary.strongestTopic.accuracyPct}%).`;
    }
  } else if (/lesson|code example|overview|summary of/.test(lower) && (contextTopic || /\b(html|css|js|javascript|http|api|node|database|db|sql)\b/.test(lower))) {
    const inferred = contextTopic || (lower.includes('html') || lower.includes('css') ? 'html' : lower.includes('http') || lower.includes('api') ? 'http' : lower.includes('node') ? 'node' : lower.includes('db') || lower.includes('database') || lower.includes('sql') ? 'db' : 'js');
    emit('tool_call', { name: 'get_lesson_content', args: { topic: inferred } });
    const lesson = executeTool(uid, 'get_lesson_content', { topic: inferred });
    toolsUsed.push({ name: 'get_lesson_content', args: { topic: inferred }, summary: lesson.name });
    emit('tool_result', { name: 'get_lesson_content', topic: inferred });
    answer = `${lesson.name}: ${lesson.lesson}\n\nCode example:\n${lesson.code}`;
  } else {
    const args = { query: message, ...(contextTopic ? { topic: contextTopic } : {}) };
    emit('tool_call', { name: 'search_course_knowledge', args });
    const res = executeTool(uid, 'search_course_knowledge', args);
    toolsUsed.push({ name: 'search_course_knowledge', args, summary: `${res.matchedQuestions.length} matches` });
    emit('tool_result', { name: 'search_course_knowledge', count: res.matchedQuestions.length });
    if (res.matchedQuestions.length > 0) {
      const top = res.matchedQuestions[0];
      answer = `According to QuizArena's ${top.topicName} bank: ${top.answer}. ${top.explanation}`;
    } else if (res.matchedLessons.length > 0) {
      const les = res.matchedLessons[0];
      answer = `From the ${les.topicName} lesson: ${les.lesson}`;
    } else {
      answer = "I could not find a matching concept in QuizArena's 5-topic course bank (HTML & CSS, JavaScript, HTTP & APIs, Node.js, Databases).";
    }
  }

  return {
    reply: answer,
    model: `${config.OPENAI_MODEL} (offline-mock)`,
    toolsUsed,
    usage: { promptTokens: 280, completionTokens: 95 },
    latencyMs: 12,
    costUsd: 0,
  };
}

async function askCoach({ uid, message, topic = null, history = [], model = config.OPENAI_MODEL, onEvent = null, logToDb = true }) {
  const startedAt = Date.now();
  const emit = (type, data) => { if (onEvent) onEvent(type, data); };

  if (config.OPENAI_MOCK) {
    emit('status', { text: 'Running offline mock agent...' });
    const mockResult = runOfflineMockAgent(uid, message, topic, onEvent);
    if (logToDb) {
      aiLogRepo.logInteraction({
        uid,
        prompt: message,
        response: mockResult.reply,
        model: mockResult.model,
        toolsUsed: mockResult.toolsUsed.map((t) => t.name),
        promptTokens: mockResult.usage.promptTokens,
        completionTokens: mockResult.usage.completionTokens,
        latencyMs: mockResult.latencyMs,
        costUsd: 0,
      });
    }
    return mockResult;
  }

  if (!config.OPENAI_API_KEY) {
    fail(503, 'AI Coach is not configured yet. Set OPENAI_API_KEY in your .env file on the server and restart QuizArena.');
  }

  const contextHint = topic
    ? `Current page topic context: "${topic}" (${quizRepo.getTopicsMeta()[topic]?.name || topic}).`
    : 'User is browsing QuizArena globally.';

  const messages = [
    { role: 'system', content: `${SYSTEM_PROMPT}\n\n${contextHint}` },
    ...history,
    { role: 'user', content: message },
  ];

  const toolsUsed = [];
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let finalReply = '';

  emit('status', { text: 'Analyzing your question...' });

  for (let step = 0; step < config.AI_MAX_TOOL_STEPS; step++) {
    const completion = await callOpenAI(messages, model);
    totalPromptTokens += completion.usage?.prompt_tokens || 0;
    totalCompletionTokens += completion.usage?.completion_tokens || 0;

    const choice = completion.choices?.[0];
    const assistantMsg = choice?.message;
    if (!assistantMsg) fail(502, 'Empty response from OpenAI.');

    messages.push(assistantMsg);

    const toolCalls = assistantMsg.tool_calls || [];
    if (toolCalls.length === 0) {
      finalReply = (assistantMsg.content || '').trim();
      break;
    }

    for (const tc of toolCalls) {
      const fnName = tc.function?.name;
      const fnArgs = tc.function?.arguments || '{}';
      emit('tool_call', { name: fnName, args: fnArgs });

      const result = executeTool(uid, fnName, fnArgs);
      toolsUsed.push({ name: fnName, args: fnArgs });
      emit('tool_result', { name: fnName });

      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: JSON.stringify(result),
      });
    }
    emit('status', { text: 'Drafting grounded answer from database results...' });
  }

  if (!finalReply) {
    messages.push({
      role: 'user',
      content: 'Provide your final grounded answer now using only the tool results already retrieved.',
    });
    const completion = await callOpenAI(messages, model);
    totalPromptTokens += completion.usage?.prompt_tokens || 0;
    totalCompletionTokens += completion.usage?.completion_tokens || 0;
    finalReply = (completion.choices?.[0]?.message?.content || 'Unable to generate a response.').trim();
  }

  const latencyMs = Date.now() - startedAt;
  const costUsd = config.estimateCostUsd(model, totalPromptTokens, totalCompletionTokens);

  if (logToDb) {
    aiLogRepo.logInteraction({
      uid,
      prompt: message,
      response: finalReply,
      model,
      toolsUsed: toolsUsed.map((t) => t.name),
      promptTokens: totalPromptTokens,
      completionTokens: totalCompletionTokens,
      latencyMs,
      costUsd,
    });
  }

  return {
    reply: finalReply,
    model,
    toolsUsed,
    usage: {
      promptTokens: totalPromptTokens,
      completionTokens: totalCompletionTokens,
    },
    latencyMs,
    costUsd: Number(costUsd.toFixed(6)),
  };
}

module.exports = {
  askCoach,
  executeTool,
  TOOL_DEFINITIONS,
};
