// PM2 Cluster Configuration
module.exports = {
  apps: [{
    name: 'evening-live-pro',
    script: 'dist/server.js',
    instances: 'max',          // Use all CPU cores
    exec_mode: 'cluster',
    env: { NODE_ENV: 'production', PORT: 5000 },
    max_memory_restart: '1G',
    error_file: 'logs/pm2-error.log',
    out_file: 'logs/pm2-out.log',
    log_file: 'logs/pm2-combined.log',
    time: true,
    watch: false,
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s',
  }],
};
