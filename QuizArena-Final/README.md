# QuizArena (AI-Enhanced Client-Server Application)

QuizArena is created for **AP/ITEC 4020 – Internet Client-Server Systems (Fall 2026)** with an Express REST backend, a dedicated SQLite repository data layer, an **Agentic OpenAI Study Coach** with real-time SSE tool-calling, a 36-question labelled evaluation suite with an in-app **Evaluation Dashboard** (tables + charts), and AWS EC2 deployment configuration. Full-stack version of the supplied original website. Original design, lesson content, question bank and 1-minute exam duration.

## Quick Start (Local)

1. Install **Node.js 22.13+** (required for built-in `node:sqlite`).
2. Inside `QuizArena-Final/`, install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and add your OpenAI API key:
   ```bash
   cp .env.example .env
   # Edit .env -> set OPENAI_API_KEY=sk-...
   ```
4. Start the server:
   ```bash
   npm start
   ```
5. Open `http://localhost:8000` in your browser.

## Architecture

- `server.cjs` — Express entry point, security headers, JSON validation, static serving, and router mounting.
- `src/config.cjs` — Environment variable loader (`dotenv`) and OpenAI model pricing table.
- `src/data/` — **Separate Data Layer (Repository Pattern):**
  - `db.cjs` — SQLite schema (`users`, `sessions`, `questions`, `attempts`, `ai_logs`, `eval_runs`) and question-bank seeding.
  - `userRepository.cjs` — Account registration, scrypt password verification, and hashed session tokens.
  - `quizRepository.cjs` — Topic metadata, shuffled attempts, server-side grading, weak-topic analytics, missed-question queries, and grounded course search.
  - `aiLogRepository.cjs` — Live AI latency/token/cost telemetry and stored evaluation runs.
- `src/middleware/` — Input validation (`validate.cjs`), cookie/guest auth (`auth.cjs`), and centralized HTTP status error handling (`errors.cjs`).
- `src/services/aiCoachService.cjs` — **Agentic AI Quiz Coach** using OpenAI tool-calling with 5 server-side tools wired to SQLite & `bank.cjs`:
  1. `get_user_performance_summary`
  2. `get_missed_questions`
  3. `search_course_knowledge`
  4. `get_lesson_content`
  5. `recommend_study_plan`
- `src/routes/` — Modular REST API routers (`authRoutes`, `quizRoutes`, `aiRoutes`, `evalRoutes`).
- `public/` — QuizArena UI with `coach.js` (slide-over SSE AI Coach drawer, automatically paused during timed exams) and `evaluation.html` + `evaluation.js` (metrics dashboard with interactive tables and SVG charts).
- `data/ai-eval-dataset.json` — 36 labelled test questions (18 Curriculum Q&A, 12 Personal SQLite DB Agent queries, 6 Out-of-Scope Guardrail traps).
- `deploy/` — AWS EC2 Ubuntu setup script, SSE-compatible Nginx config, and deployment guide (`deploy/AWS-EC2-DEPLOYMENT.md`).

## Testing & AI Evaluation

- **Automated API & Grading Tests (20 grading runs + 14 API/auth/AI checks):**
  ```bash
  npm test
  ```
- **Live OpenAI Evaluation (36 labelled questions -> updates `Documentation/ai-eval-results.json` & SQLite):**
  ```bash
  npm run eval:ai
  ```
- **Offline Evaluation Pipeline Smoke Test (no API credits spent):**
  ```bash
  npm run eval:ai:offline
  ```
  
## AWS EC2 Deployment
See `deploy/AWS-EC2-DEPLOYMENT.md` for full step-by-step instructions.

## API Reference

All `POST` routes under `/api/*` require `Content-Type: application/json` (otherwise `415 Unsupported Media Type`) and enforce a 64 KB payload limit (`413 Payload Too Large`). Validation errors return `400 Bad Request` with `{ "error": "..." }`.

### System & Topics
| Method & Route | Description | Auth / Body | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Service health check, version, AI configuration status, and active model. | Public | `200` |
| `GET /api/topics` | Returns metadata for all 5 topics (`html`, `js`, `http`, `node`, `db`). | Public | `200` |
| `GET /api/topics/:topic` | Returns official lesson notes and code example for a single topic. | Public | `200`, `404` |
| `GET /data.js` | Serves topic metadata as `const TOPICS = ...;` for the frontend. | Public | `200` |

### Authentication
| Method & Route | Description | Auth / Body | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/me` | Returns the currently signed-in user, or `{ "user": null }` for guests. | Session cookie | `200` |
| `POST /api/register` | Creates a new user account and sets an `HttpOnly` session cookie. | `{ username, password, remember? }` | `200`, `400`, `409` |
| `POST /api/login` | Verifies credentials (`scrypt`) and issues a new session cookie. | `{ username, password, remember? }` | `200`, `400`, `401` |
| `POST /api/logout` | Revokes the active session in SQLite and clears the session cookie. | Session cookie | `200` |

### Quizzes, Results & Analytics
| Method & Route | Description | Auth / Body | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `POST /api/attempts` | Starts a shuffled 10-question `practice` or `exam` attempt (exam hides answers/explanations). | User or auto-guest; `{ topic, mode }` | `200`, `400` |
| `POST /api/attempts/:id` | Grades submitted answers server-side, enforces the 60s exam timer, and saves the result. | User or guest; `{ answers }` | `200`, `400`, `404`, `409` |
| `GET /api/results` | Returns all completed quiz attempts for the current user or guest. | User or auto-guest | `200` |
| `GET /api/analytics` | Returns performance summary, recent missed questions, and a personalized study plan. | User or auto-guest | `200` |

### Agentic AI Study Coach
| Method & Route | Description | Auth / Body | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `POST /api/ai/chat` | Sends a prompt to the OpenAI tool-calling Study Coach and returns the grounded reply, tools called, latency, and token/cost metadata. | User or auto-guest; `{ message, topic?, history? }` | `200`, `400`, `429`, `502`, `503` |
| `POST /api/ai/chat/stream` | Server-Sent Events (SSE) endpoint streaming live tool-call progress (`status`, `tool_start`, `tool_result`, `done`, `error`). | User or auto-guest; `{ message, topic?, history? }` | `200` (`text/event-stream`), `400` |
| `GET /api/ai/stats` | Returns aggregate live AI usage telemetry from `ai_logs` (total calls, avg latency, tokens, cost). | Public | `200` |

### Evaluation & Metrics
| Method & Route | Description | Auth / Body | Key Status Codes |
| :--- | :--- | :--- | :--- |
| `GET /api/evaluation` | Returns the latest evaluation run (metrics summary, per-question results, baseline comparison, case studies) and live `ai_logs` telemetry. | Public | `200` |
| `GET /api/evaluation/dataset` | Returns the 36-question labelled evaluation dataset and category breakdown. | Public | `200`, `404` |

## Documentation
See Documentation/Project-Report.pdf and Documentation/Testing-Report.pdf. Run `node tests/evaluate.cjs Documentation/test-results.json` to reproduce the automated tests using an isolated temporary database.
