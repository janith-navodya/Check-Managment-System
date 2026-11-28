const { createLogger, format, transports } = require('winston');
const { combine, timestamp, printf, colorize } = format;
const path = require('path');
const os = require('os');
const fs = require('fs');

const logFormat = printf(({ level, message, timestamp }) => {
  return `${timestamp} [${level}]: ${message}`;
});

// Compute writable log paths
let logDir;
if (process.env.SQLITE_DB_PATH) {
  logDir = path.join(path.dirname(process.env.SQLITE_DB_PATH), 'logs');
} else {
  logDir = path.join(__dirname, 'logs');
}

try {
  fs.mkdirSync(logDir, { recursive: true });
} catch (e) {
  logDir = path.join(os.tmpdir(), 'SCMTS POS System', 'logs');
  try {
    fs.mkdirSync(logDir, { recursive: true });
  } catch (err) {}
}

const logger = createLogger({
  level: 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    colorize(),
    logFormat
  ),
  transports: [
    new transports.Console(),
    new transports.File({ filename: path.join(logDir, 'error.log'), level: 'error' }),
    new transports.File({ filename: path.join(logDir, 'combined.log') })
  ]
});

module.exports = logger;
