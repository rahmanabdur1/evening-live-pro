#!/bin/bash
# Evening Live Pro — Ubuntu 22.04 Server Setup Script
set -e
echo "🚀 Setting up Evening Live Pro server..."
apt-get update && apt-get upgrade -y
apt-get install -y curl git build-essential ffmpeg
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
npm install -g pm2
pm2 startup systemd -u ubuntu --hp /home/ubuntu
# MongoDB
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg
echo "deb [ arch=amd64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-7.0.list
apt-get update && apt-get install -y mongodb-org
systemctl start mongod && systemctl enable mongod
# Redis
apt-get install -y redis-server
systemctl enable redis-server && systemctl start redis-server
# Nginx + RTMP
apt-get install -y libnginx-mod-rtmp nginx
mkdir -p /tmp/hls
echo "✅ Server setup complete! Copy .env file and run: npm run build && pm2 start"
