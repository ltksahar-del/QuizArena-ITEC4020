#!/usr/bin/env bash
# QuizArena AWS EC2 Setup Script (Ubuntu 24.04 LTS Free Tier)
set -euo pipefail

echo "=== 1. Updating packages & installing Node.js 22 LTS + Nginx ==="
sudo apt-get update -y
sudo apt-get install -y curl git nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v
npm -v

echo "=== 2. Installing PM2 process manager ==="
sudo npm install -g pm2

echo "=== 3. Installing QuizArena dependencies ==="
npm ci --omit=dev || npm install --omit=dev

if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "IMPORTANT: Edit .env now and add your real OPENAI_API_KEY before starting PM2:"
  echo "  nano .env"
fi

echo "=== 4. Configuring Nginx reverse proxy (port 80 -> 8000) ==="
sudo cp deploy/nginx-quizarena.conf /etc/nginx/sites-available/quizarena
sudo ln -sf /etc/nginx/sites-available/quizarena /etc/nginx/sites-enabled/quizarena
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx

echo "=== 5. Next commands to launch QuizArena ==="
echo "  nano .env                         # set OPENAI_API_KEY and HOST=127.0.0.1 (behind Nginx)"
echo "  pm2 start server.cjs --name quizarena"
echo "  pm2 save"
echo "  pm2 startup"
