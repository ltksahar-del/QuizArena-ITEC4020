# QuizArena

ITEC 4020 – Internet Client-Server Systems
York University – Fall 2026

## Live Website

[Open QuizArena](http://98.93.55.183)

## Project Overview

QuizArena is an AI-enhanced online quiz platform
that helps students practice course material,
take timed exams, receive feedback, and track
their learning progress.

## Key Features

- Practice and Exam modes
- 100 questions across five topics
- 60-second exam timer
- User registration and authentication
- Automatic server-side grading
- Personalized quiz history
- AI Study Coach
- Real-time AI communication using SSE
- AI Evaluation Dashboard
- AWS EC2 deployment

## Team Members and Contributions

- Sahar Latifkar: Lead Developer, System Design,
  Core Application Development, Authentication,
  and System Integration.

- Danny Lin: Frontend Support, AI Coach Integration,
  Express Backend Enhancements, and AWS Deployment.

- Shahan Ahmed: Backend Testing, Automated Test
  Review, and Manual API Testing using Postman.

## Technologies

- HTML, CSS, JavaScript
- Node.js and Express
- SQLite
- REST API
- OpenAI API
- Server-Sent Events (SSE)
- AWS EC2 and Nginx

## How to Run Locally

1. Download or clone this repository.
2. Open the QuizArena-Final folder in VS Code.
3. Install Node.js 22.13 or newer.
4. Run npm install.
5. Configure the .env file using .env.example.
   An OpenAI API key is required for the live AI Coach.
6. Run npm start.
7. Open http://localhost:8000.

## Testing and Evaluation

- Automated quiz grading and API testing
- Manual API testing using Postman
- AI evaluation using 36 labelled questions
- AI accuracy and performance evaluation

## Documentation

- [Project Report](QuizArena-Final/Documentation/Project%20Report.pdf)
- [Testing Report](QuizArena-Final/Documentation/Testing-Report.pdf)
- [AI Evaluation Results](QuizArena-Final/Documentation/ai-eval-results.json)
- [PowerPoint Presentation](QuizArena-Final/QuizArena-Presentation.pptx)

## Project Files

All source code, technical documentation,
testing files, and deployment instructions
are available inside the QuizArena-Final folder.
