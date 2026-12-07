# Deploying QuizArena on AWS EC2 (Free Tier)

Follow these steps to deploy QuizArena securely on an AWS EC2 instance for **AP/ITEC 4020 (Fall 2026)**.

---

## Step 1: Set a Day-1 Billing Alarm (Required)
1. Open the **AWS Billing & Cost Management** console -> **Budgets** -> **Create budget**.
2. Choose **Zero spend budget** (or a **Monthly cost budget** of **$1–$5 USD**) and enter your email address for alerts.
3. Also enable **Receive CloudWatch Billing Alerts** under *Billing preferences*.

---

## Step 2: Launch an EC2 Free Tier Instance
1. Open **EC2** -> **Launch instance**:
   - **Name:** `quizarena-itec4020`
   - **AMI:** Ubuntu Server 24.04 LTS (64-bit x86)
   - **Instance type:** `t2.micro` or `t3.micro` (Free Tier eligible)
   - **Key pair:** Create/download a `.pem` key pair (**never commit `.pem` files to GitHub**).
   - **Security Group inbound rules:**
     - `SSH (22)` -> **My IP**
     - `HTTP (80)` -> **0.0.0.0/0**
     - `HTTPS (443)` -> **0.0.0.0/0** (optional, if you add a domain + Certbot TLS)
2. Launch the instance and note its **Public IPv4 address**.

---

## Step 3: SSH In and Install QuizArena
```bash
chmod 400 quizarena-key.pem
ssh -i quizarena-key.pem ubuntu@<YOUR-EC2-PUBLIC-IP>

git clone <YOUR-GITHUB-REPO-URL>
cd <YOUR-REPO>/QuizArena-Final

chmod +x deploy/ec2-setup.sh
./deploy/ec2-setup.sh
```

---

## Step 4: Configure Secrets in `.env` (Never Commit to Git!)
Edit `.env` directly on the EC2 server:
```bash
nano .env
```
Set your values:
```env
PORT=8000
HOST=127.0.0.1
NODE_ENV=production
SECURE_COOKIE=0
QUIZ_DB=./quiz.sqlite
OPENAI_API_KEY=sk-...your-real-key...
OPENAI_MODEL=gpt-4o-mini
```
*(If you add HTTPS with Let's Encrypt / Certbot later, set `SECURE_COOKIE=1`.)*

---

## Step 5: Run Evaluation & Start Server with PM2
```bash
# 1. Verify automated core + AI API checks
npm test

# 2. Run the 36-question labelled AI evaluation against OpenAI (populates evaluation.html!)
npm run eval:ai

# 3. Launch QuizArena in the background with PM2
pm2 start server.cjs --name quizarena
pm2 save
pm2 startup
```

---

## Step 6: Verify Live Deployment
1. Open `http://<YOUR-EC2-PUBLIC-IP>/api/health` -> should return `{"ok":true,"aiConfigured":true,...}`.
2. Open `http://<YOUR-EC2-PUBLIC-IP>/` in a **private browser window** (self-check from the rubric):
   - Register an account, take a Practice/Exam quiz, open **✦ AI Coach** to verify live SSE tool-calling, and open **Evaluation** (`evaluation.html`) to verify the metrics table and SVG charts.
