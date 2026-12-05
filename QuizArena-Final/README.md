# QuizArena

Full-stack version of the supplied original website. Original design, lesson content, question bank and 1-minute exam duration retained.

## Run on Windows

1. Install Node.js 22.13 or newer.
2. Extract this ZIP and open the QuizArena-Final folder in VS Code.
3. Run `npm.cmd start` in the terminal. No npm install required.
4. Open http://localhost:8000. Keep the terminal running.

## Architecture

- `public/`: browser pages, styles and application logic.
- `bank.cjs`: original question bank.
- `server.cjs`: Node HTTP server, REST API, server-side grading and SQLite persistence.
- `quiz.sqlite`: generated automatically at first launch.

Sign In and Register are available in the navigation on every page. Accounts use case-insensitive usernames and scrypt password hashes. Remember me keeps the session for 30 days; otherwise the cookie is session-only with a 24-hour server expiry. Sign Out revokes the session. Guests can still use quizzes; guest results are separate from registered accounts and are not migrated. Use fictional test credentials. Local demonstration only, not a production deployment.

API: GET /api/topics, POST /api/attempts, POST /api/attempts/:id, GET /api/results. Exam answers are withheld until grading. Practice answers are available immediately.

## Evaluation and documentation
See Documentation/Project-Report.pdf and Documentation/Testing-Report.pdf. Run `node tests/evaluate.cjs Documentation/test-results.json` to reproduce the automated tests using an isolated temporary database.
