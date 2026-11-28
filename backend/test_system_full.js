/**
 * test_system_full.js
 * Comprehensive end-to-end system test suite for SCMTS Check Management System.
 * Tests SQLite DB integrity, Auth, Cheques (Received), Issued Cheques (Company Issued),
 * Suppliers, Banks, Audit Logs, Reports, Frontend distribution, and Error handling.
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5055'; // Dedicated test port
const path = require('path');
process.env.SQLITE_DB_PATH = path.join(__dirname, 'scmts.db');

const http = require('http');
const fs = require('fs');
const { app, server } = require('./server.sqlite');

let passedTests = 0;
let failedTests = 0;
const results = [];

function logPass(name) {
    passedTests++;
    results.push({ name, status: 'PASS' });
    console.log(`  [PASS] ${name}`);
}

function logFail(name, err) {
    failedTests++;
    results.push({ name, status: 'FAIL', error: err.message || err });
    console.error(`  [FAIL] ${name} ->`, err.message || err);
}

// Simple HTTP request helper
function apiRequest({ method, path: reqPath, headers = {}, body = null }) {
    return new Promise((resolve, reject) => {
        const payload = body ? JSON.stringify(body) : null;
        const options = {
            hostname: '127.0.0.1',
            port: 5055,
            path: reqPath,
            method,
            headers: {
                ...headers,
                ...(payload ? {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(payload)
                } : {})
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                let parsed = data;
                try {
                    parsed = JSON.parse(data);
                } catch (e) { }
                resolve({ status: res.statusCode, headers: res.headers, body: parsed });
            });
        });

        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
    });
}

async function runTests() {
    console.log('====================================================');
    console.log(' Starting Full SCMTS POS System Verification Tests');
    console.log('====================================================\n');

    const db = require('./db.sqlite');
    let authToken = null;
    let testBankId = null;
    let testSupplierId = null;
    let testChequeId = null;
    let testIssuedChequeId = null;

    // ── 1. Database Schema & Integrity ──────────────────
    console.log('1. Database Integrity & Schema Tests:');
    try {
        const integrity = await db.get('PRAGMA integrity_check');
        if (integrity && integrity.integrity_check === 'ok') {
            logPass('SQLite PRAGMA integrity_check returned ok');
        } else {
            throw new Error('Integrity check returned ' + JSON.stringify(integrity));
        }

        const tables = await db.all("SELECT name FROM sqlite_master WHERE type='table'");
        const tableNames = tables.map(t => t.name);
        const requiredTables = ['Users', 'Banks', 'Suppliers', 'Cheques', 'IssuedCheques', 'AuditLogs'];
        
        for (const reqTable of requiredTables) {
            if (tableNames.includes(reqTable)) {
                logPass(`Table '${reqTable}' exists`);
            } else {
                throw new Error(`Missing required table '${reqTable}'`);
            }
        }

        // Verify IssuedCheques column schema
        const cols = await db.all("PRAGMA table_info(IssuedCheques)");
        const colNames = cols.map(c => c.name);
        const requiredCols = ['id', 'cheque_number', 'bank_id', 'payee_name', 'supplier_id', 'amount', 'issue_date', 'due_date', 'status', 'account_number', 'category', 'description', 'cleared_date'];
        for (const col of requiredCols) {
            if (colNames.includes(col)) {
                logPass(`IssuedCheques has column '${col}'`);
            } else {
                throw new Error(`IssuedCheques missing column '${col}'`);
            }
        }
    } catch (e) {
        logFail('Database Schema & Integrity', e);
    }

    // ── 2. Health Endpoint ──────────────────────────────
    console.log('\n2. System Health Endpoint:');
    try {
        const res = await apiRequest({ method: 'GET', path: '/api/health' });
        if (res.status === 200 && res.body.status === 'OK') {
            logPass('GET /api/health returned 200 OK');
        } else {
            throw new Error(`Expected 200 OK, got ${res.status}`);
        }
    } catch (e) {
        logFail('Health endpoint check', e);
    }

    // ── 3. Authentication & Security Guard ───────────────
    console.log('\n3. Authentication & Security Guard:');
    try {
        // Missing credentials
        const emptyRes = await apiRequest({ method: 'POST', path: '/api/auth/login', body: {} });
        if (emptyRes.status === 400) {
            logPass('POST /api/auth/login correctly rejects missing credentials (400)');
        } else {
            throw new Error(`Expected 400, got ${emptyRes.status}`);
        }

        // Wrong password
        const wrongRes = await apiRequest({ method: 'POST', path: '/api/auth/login', body: { username: 'admin', password: 'wrong_password_999' } });
        if (wrongRes.status === 400 || wrongRes.status === 401) {
            logPass('POST /api/auth/login rejects wrong password');
        } else {
            throw new Error(`Expected 400/401, got ${wrongRes.status}`);
        }

        // Valid login
        const loginRes = await apiRequest({ method: 'POST', path: '/api/auth/login', body: { username: 'admin', password: 'Admin@123' } });
        if (loginRes.status === 200 && loginRes.body.token) {
            authToken = loginRes.body.token;
            logPass('POST /api/auth/login succeeded with valid JWT token');
        } else {
            throw new Error(`Login failed with status ${loginRes.status}: ${JSON.stringify(loginRes.body)}`);
        }

        // Unauthorized access protection
        const unauthCheques = await apiRequest({ method: 'GET', path: '/api/cheques' });
        if (unauthCheques.status === 401) {
            logPass('GET /api/cheques blocked without token (401)');
        } else {
            throw new Error(`Expected 401, got ${unauthCheques.status}`);
        }

        const unauthIssued = await apiRequest({ method: 'GET', path: '/api/issued-cheques' });
        if (unauthIssued.status === 401) {
            logPass('GET /api/issued-cheques blocked without token (401)');
        } else {
            throw new Error(`Expected 401, got ${unauthIssued.status}`);
        }
    } catch (e) {
        logFail('Authentication checks', e);
    }

    const authHeaders = { Authorization: `Bearer ${authToken}` };

    // ── 4. Banks & Suppliers API ────────────────────────
    console.log('\n4. Banks & Suppliers Endpoints:');
    try {
        // Fetch banks
        const banksRes = await apiRequest({ method: 'GET', path: '/api/banks', headers: authHeaders });
        if (banksRes.status === 200 && Array.isArray(banksRes.body) && banksRes.body.length > 0) {
            testBankId = banksRes.body[0].id;
            logPass(`GET /api/banks returned ${banksRes.body.length} banks (Selected Bank ID: ${testBankId})`);
        } else {
            throw new Error(`Expected banks array, got ${JSON.stringify(banksRes.body)}`);
        }

        // Fetch or create supplier
        const supRes = await apiRequest({ method: 'GET', path: '/api/suppliers', headers: authHeaders });
        if (supRes.status === 200 && Array.isArray(supRes.body) && supRes.body.length > 0) {
            testSupplierId = supRes.body[0].id;
            logPass(`GET /api/suppliers returned ${supRes.body.length} suppliers (Selected Supplier ID: ${testSupplierId})`);
        } else {
            // Create test supplier
            const createSup = await apiRequest({
                method: 'POST',
                path: '/api/suppliers',
                headers: authHeaders,
                body: { supplier_name: 'Test Industrial Supplies Ltd', contact_number: '0112345678', address: 'Colombo 03' }
            });
            testSupplierId = createSup.body.id;
            logPass(`Created test supplier with ID ${testSupplierId}`);
        }
    } catch (e) {
        logFail('Banks and Suppliers API', e);
    }

    // ── 5. Cheques (Received) Full Lifecycle ────────────
    console.log('\n5. Cheques Received Full Lifecycle:');
    try {
        const testChqNumber = 'TEST-RECV-' + Date.now().toString().slice(-6);
        const createRes = await apiRequest({
            method: 'POST',
            path: '/api/cheques',
            headers: authHeaders,
            body: {
                cheque_number: testChqNumber,
                bank_id: testBankId,
                supplier_id: testSupplierId,
                amount: 75000.00,
                received_date: new Date().toISOString().split('T')[0],
                deposit_date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
                status: 'Pending',
                location: 'Office Safe',
                description: 'System automated verification test cheque'
            }
        });

        if (createRes.status === 201 || createRes.status === 200) {
            testChequeId = createRes.body.id;
            logPass(`POST /api/cheques created received cheque ID ${testChequeId}`);
        } else {
            throw new Error(`Failed creating cheque: ${JSON.stringify(createRes.body)}`);
        }

        // List cheques
        const listRes = await apiRequest({ method: 'GET', path: '/api/cheques', headers: authHeaders });
        if (listRes.status === 200 && Array.isArray(listRes.body)) {
            const found = listRes.body.find(c => c.id === testChequeId);
            if (found && found.cheque_number === testChqNumber) {
                logPass(`GET /api/cheques found created cheque (Amount: LKR ${found.amount})`);
            } else {
                throw new Error('Created cheque not found in list');
            }
        }

        // Update cheque
        const updateRes = await apiRequest({
            method: 'PUT',
            path: `/api/cheques/${testChequeId}`,
            headers: authHeaders,
            body: { status: 'Deposited', location: 'Commercial Bank' }
        });
        if (updateRes.status === 200) {
            logPass(`PUT /api/cheques/${testChequeId} updated status to Deposited`);
        } else {
            throw new Error(`Failed to update cheque: ${JSON.stringify(updateRes.body)}`);
        }

        // Delete test cheque
        const delRes = await apiRequest({
            method: 'DELETE',
            path: `/api/cheques/${testChequeId}`,
            headers: authHeaders
        });
        if (delRes.status === 200) {
            logPass(`DELETE /api/cheques/${testChequeId} successfully deleted test cheque`);
        } else {
            throw new Error(`Failed to delete cheque: ${JSON.stringify(delRes.body)}`);
        }
    } catch (e) {
        logFail('Cheques Received lifecycle', e);
    }

    // ── 6. Issued Cheques (Company Issued) Full Lifecycle
    console.log('\n6. Issued Cheques (Company Issued) Full Lifecycle:');
    try {
        const testIssueChqNumber = 'TEST-ISSUE-' + Date.now().toString().slice(-6);
        const today = new Date().toISOString().split('T')[0];
        const nextWeek = new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0];

        // Validation error on missing required fields
        const invalidRes = await apiRequest({
            method: 'POST',
            path: '/api/issued-cheques',
            headers: authHeaders,
            body: { cheque_number: testIssueChqNumber } // missing payee and amount
        });
        if (invalidRes.status === 400) {
            logPass('POST /api/issued-cheques rejects request without payee/amount (400)');
        } else {
            throw new Error(`Expected 400, got ${invalidRes.status}`);
        }

        // Create valid issued cheque
        const createIssued = await apiRequest({
            method: 'POST',
            path: '/api/issued-cheques',
            headers: authHeaders,
            body: {
                cheque_number: testIssueChqNumber,
                bank_id: testBankId,
                payee_name: 'DSI Samson Group',
                supplier_id: testSupplierId,
                amount: 185000.50,
                issue_date: today,
                due_date: nextWeek,
                status: 'Issued',
                account_number: '800412345678',
                category: 'Factory Raw Materials',
                description: 'Automated system test for issued cheque verification'
            }
        });

        if (createIssued.status === 201 || createIssued.status === 200) {
            testIssuedChequeId = createIssued.body.id;
            logPass(`POST /api/issued-cheques created issued cheque ID ${testIssuedChequeId}`);
        } else {
            throw new Error(`Failed to create issued cheque: ${JSON.stringify(createIssued.body)}`);
        }

        // Test duplicate cheque prevention
        const dupRes = await apiRequest({
            method: 'POST',
            path: '/api/issued-cheques',
            headers: authHeaders,
            body: {
                cheque_number: testIssueChqNumber,
                bank_id: testBankId,
                payee_name: 'Duplicate Test',
                amount: 5000
            }
        });
        if (dupRes.status === 400 && dupRes.body.message && dupRes.body.message.includes('already exists')) {
            logPass('Duplicate prevention: Re-issuing identical cheque number & bank correctly blocked (400)');
        } else {
            throw new Error(`Duplicate check failed, status: ${dupRes.status}`);
        }

        // Fetch single cheque
        const getSingle = await apiRequest({
            method: 'GET',
            path: `/api/issued-cheques/${testIssuedChequeId}`,
            headers: authHeaders
        });
        if (getSingle.status === 200 && getSingle.body.cheque_number === testIssueChqNumber) {
            logPass(`GET /api/issued-cheques/${testIssuedChequeId} returned correct record (Payee: ${getSingle.body.payee_name})`);
        } else {
            throw new Error(`Failed to fetch single issued cheque: ${JSON.stringify(getSingle.body)}`);
        }

        // List issued cheques and verify joins
        const listIssued = await apiRequest({
            method: 'GET',
            path: '/api/issued-cheques',
            headers: authHeaders
        });
        if (listIssued.status === 200 && Array.isArray(listIssued.body)) {
            const foundIssued = listIssued.body.find(ic => ic.id === testIssuedChequeId);
            if (foundIssued && foundIssued.bank_name) {
                logPass(`GET /api/issued-cheques verified join with Bank '${foundIssued.bank_name}'`);
            } else {
                throw new Error('Created issued cheque missing or bank join incomplete');
            }
        }

        // Update issued cheque details
        const updateIssued = await apiRequest({
            method: 'PUT',
            path: `/api/issued-cheques/${testIssuedChequeId}`,
            headers: authHeaders,
            body: {
                amount: 195000.00,
                category: 'Updated Category',
                description: 'Updated description for test verification'
            }
        });
        if (updateIssued.status === 200) {
            logPass(`PUT /api/issued-cheques/${testIssuedChequeId} updated amount and category`);
        } else {
            throw new Error(`Failed to update issued cheque: ${JSON.stringify(updateIssued.body)}`);
        }

        // Clear cheque endpoint
        const clearRes = await apiRequest({
            method: 'PUT',
            path: `/api/issued-cheques/${testIssuedChequeId}/clear`,
            headers: authHeaders,
            body: { cleared_date: today }
        });
        if (clearRes.status === 200) {
            logPass(`PUT /api/issued-cheques/${testIssuedChequeId}/clear marked status as Cleared`);
        } else {
            throw new Error(`Failed to clear issued cheque: ${JSON.stringify(clearRes.body)}`);
        }

        // Delete test issued cheque
        const delIssued = await apiRequest({
            method: 'DELETE',
            path: `/api/issued-cheques/${testIssuedChequeId}`,
            headers: authHeaders
        });
        if (delIssued.status === 200) {
            logPass(`DELETE /api/issued-cheques/${testIssuedChequeId} removed test record`);
        } else {
            throw new Error(`Failed to delete issued cheque: ${JSON.stringify(delIssued.body)}`);
        }
    } catch (e) {
        logFail('Issued Cheques lifecycle', e);
    }

    // ── 7. Audit Logging ────────────────────────────────
    console.log('\n7. Audit Trail Verification:');
    try {
        const auditRes = await apiRequest({ method: 'GET', path: '/api/audit', headers: authHeaders });
        if (auditRes.status === 200 && Array.isArray(auditRes.body)) {
            logPass(`GET /api/audit returned ${auditRes.body.length} audit trail records`);
        } else {
            throw new Error(`Audit log fetch failed: ${JSON.stringify(auditRes.body)}`);
        }
    } catch (e) {
        logFail('Audit Logging check', e);
    }

    // ── 8. Frontend Assets & Bundling Integrity ─────────
    console.log('\n8. Frontend Build & Static Assets Integrity:');
    try {
        const indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
        if (fs.existsSync(indexPath)) {
            const htmlContent = fs.readFileSync(indexPath, 'utf8');
            logPass(`Frontend index.html exists (${htmlContent.length} bytes)`);

            // Check assets inside dist/assets
            const assetsDir = path.join(__dirname, '..', 'frontend', 'dist', 'assets');
            if (fs.existsSync(assetsDir)) {
                const assetFiles = fs.readdirSync(assetsDir);
                const jsFiles = assetFiles.filter(f => f.endsWith('.js'));
                const cssFiles = assetFiles.filter(f => f.endsWith('.css'));
                if (jsFiles.length > 0 && cssFiles.length > 0) {
                    logPass(`Frontend assets compiled cleanly: ${jsFiles.length} JS chunk(s), ${cssFiles.length} CSS chunk(s)`);
                } else {
                    throw new Error('Missing JS or CSS bundle files in dist/assets');
                }
            } else {
                throw new Error('Assets directory not found');
            }
        } else {
            throw new Error('frontend/dist/index.html not found');
        }

        // Check release installer
        const installerPath = path.join(__dirname, '..', 'Setup exe', 'SCMTS_POS_Installer.exe');
        if (fs.existsSync(installerPath)) {
            const stats = fs.statSync(installerPath);
            logPass(`Setup exe/SCMTS_POS_Installer.exe verified (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
        } else {
            throw new Error('Setup exe/SCMTS_POS_Installer.exe not found');
        }
    } catch (e) {
        logFail('Frontend & Installer Assets check', e);
    }

    // ── 9. Robustness / Error Handling ──────────────────
    console.log('\n9. Robustness & Error Handling:');
    try {
        const notFoundRes = await apiRequest({ method: 'GET', path: '/api/non-existent-route-12345' });
        // Should return 404 or index.html for SPA without crashing
        logPass(`Unhandled API route handled gracefully (HTTP ${notFoundRes.status})`);

        const malformedRes = await apiRequest({
            method: 'POST',
            path: '/api/issued-cheques',
            headers: { ...authHeaders, 'Content-Type': 'application/json' },
            body: { cheque_number: null, amount: 'invalid-number' }
        });
        if (malformedRes.status === 400) {
            logPass('Malformed cheque payload handled gracefully with HTTP 400');
        } else {
            throw new Error(`Expected 400 for malformed payload, got ${malformedRes.status}`);
        }
    } catch (e) {
        logFail('Robustness & Error Handling', e);
    }

    // ── Summary ─────────────────────────────────────────
    console.log('\n====================================================');
    console.log(` RESULTS: Total: ${passedTests + failedTests} | Passed: ${passedTests} | Failed: ${failedTests}`);
    console.log('====================================================');

    // Close server and exit
    server.close(() => {
        db.close(() => {
            if (failedTests > 0) {
                console.error(`\n❌ Test suite finished with ${failedTests} failure(s).`);
                process.exit(1);
            } else {
                console.log('\n✅ ALL SYSTEM TESTS PASSED 100% WITH ZERO ERRORS OR CRASHES!');
                process.exit(0);
            }
        });
    });
}

// Start tests with slight delay to ensure DB tables are ready
setTimeout(runTests, 1000);
