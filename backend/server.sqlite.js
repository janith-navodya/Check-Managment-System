const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Ensure JWT_SECRET is available even without .env
if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'supersecretkey_scmts';
}

const app = express();
const logger = require('./logger');
app.use((req, res, next) => {
    logger.info(`${req.method}`);
    next();
});

app.use(cors());
app.use(express.json());

const authRouter = require('./routes/auth.sqlite');
const suppliersRouter = require('./routes/suppliers.sqlite');
const chequesRouter = require('./routes/cheques.sqlite');
const issuedChequesRouter = require('./routes/issuedCheques.sqlite');
const banksRouter = require('./routes/banks.sqlite');
const auditRouter = require('./routes/audit.sqlite');
const reportsRouter = require('./routes/reports.sqlite');
const notificationsRouter = require('./routes/notifications.sqlite');
const authMiddleware = require('./middleware/authMiddleware.sqlite');

const adminRouter = require('./routes/admin.sqlite');
app.use('/api/admin', adminRouter);

app.use('/api/auth', authRouter);
app.use('/api/suppliers', authMiddleware, suppliersRouter);
app.use('/api/cheques', authMiddleware, chequesRouter);
app.use('/api/issued-cheques', authMiddleware, issuedChequesRouter);
app.use('/api/banks', authMiddleware, banksRouter);
app.use('/api/audit', authMiddleware, auditRouter);
app.use('/api/reports', authMiddleware, reportsRouter);
app.use('/api/notifications', authMiddleware, notificationsRouter);

app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'SCMTS API is running (SQLite)' });
});

// --- Heartbeat & Session-Aware Auto-Shutdown Logic ---
let activeClients = {}; // clientId -> lastHeartbeatTimestamp
let receivedFirstHeartbeat = false;
let shutdownTimer = null;

// Periodically check and prune stale client sessions (no heartbeat for 10 minutes)
if (process.env.NODE_ENV !== 'test') {
    setInterval(() => {
        const now = Date.now();
        let hasActive = false;
        for (const clientId in activeClients) {
            if (now - activeClients[clientId] > 600000) { // 10 minutes stale timeout
                delete activeClients[clientId];
            } else {
                hasActive = true;
            }
        }

        // Auto-shutdown if we had started and now all client sessions are gone
        if (!hasActive && receivedFirstHeartbeat) {
            if (!shutdownTimer) {
                console.log('No active client sessions detected. Starting graceful shutdown timer (15 seconds)...');
                shutdownTimer = setTimeout(() => {
                    console.log('Graceful shutdown timer expired. Shutting down backend...');
                    process.exit(0);
                }, 15000);
            }
        }
    }, 10000);
}

app.get('/api/heartbeat', (req, res) => {
    const { clientId } = req.query;
    if (clientId) {
        activeClients[clientId] = Date.now();
        if (!receivedFirstHeartbeat) {
            receivedFirstHeartbeat = true;
            console.log(`Received initial heartbeat from client: ${clientId}. Monitoring active sessions...`);
        }
        if (shutdownTimer) {
            console.log('Active client session restored. Cancelling pending shutdown...');
            clearTimeout(shutdownTimer);
            shutdownTimer = null;
        }
    }
    res.sendStatus(200);
});

// Shutdown ping sent on page unload/beforeunload
app.post('/api/shutdown-ping', (req, res) => {
    const { clientId } = req.body;
    if (clientId) {
        console.log(`Client session disconnected: ${clientId}`);
        delete activeClients[clientId];
    }
    
    // Check if we have any active client sessions remaining
    const activeCount = Object.keys(activeClients).length;
    if (activeCount === 0 && receivedFirstHeartbeat) {
        if (!shutdownTimer) {
            console.log('Last active client disconnected. Starting graceful shutdown timer (5 seconds)...');
            shutdownTimer = setTimeout(() => {
                console.log('Graceful shutdown timer expired. Shutting down backend...');
                process.exit(0);
            }, 5000); // 5 seconds grace period for page reloads
        }
    }
    res.sendStatus(200);
});

// Auto-shutdown if no heartbeat is received at all within 30 seconds of starting
if (process.env.NODE_ENV !== 'test') {
    setTimeout(() => {
        if (!receivedFirstHeartbeat) {
            console.log('No initial heartbeat received within 30 seconds. Shutting down backend...');
            process.exit(0);
        }
    }, 30000);
}


// --- Serve frontend static files ---
// Determine the frontend dist directory:
// 1. In pkg-compiled exe: look in 'public' subfolder next to the exe
// 2. In development: look in ../frontend/dist
function findFrontendDist() {
    const candidates = [
        // When installed: public/ folder next to the exe
        path.join(path.dirname(process.execPath), 'public'),
        // When running from pkg snapshot: public/ inside snapshot
        path.join(__dirname, 'public'),
        // Development mode: sibling frontend/dist folder
        path.join(__dirname, '..', 'frontend', 'dist'),
    ];

    for (const dir of candidates) {
        if (fs.existsSync(path.join(dir, 'index.html'))) {
            return dir;
        }
    }
    return null;
}

const frontendDist = findFrontendDist();
if (frontendDist) {
    console.log(`Serving frontend from: ${frontendDist}`);
    app.use(express.static(frontendDist));

    // SPA catch-all: any non-API request gets index.html
    app.get('{*splat}', (req, res) => {
        res.sendFile(path.join(frontendDist, 'index.html'));
    });
} else {
    console.log('Frontend dist not found - API-only mode');
}

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

module.exports = { app, server };

