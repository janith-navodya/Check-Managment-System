const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const os = require('os');

// In a pkg-compiled exe, __dirname is inside the read-only snapshot.
// We must use process.execPath to find the real folder on disk.
const exeDir = process.pkg
    ? path.dirname(process.execPath)   // running as compiled exe
    : __dirname;                        // running as normal node

const docDir = path.join(os.homedir(), 'Documents', 'SCMTS_POS');
const DB_PATH = process.env.SQLITE_DB_PATH || path.join(docDir, 'scmts.db');

// Programmatically ensure that the parent folder exists
try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
} catch (e) { }

// Migration: If there is an old database file in the exe folder, and not yet in Documents, copy it over
const oldDbPath = path.join(exeDir, 'scmts.db');
if (path.resolve(oldDbPath) !== path.resolve(DB_PATH) && fs.existsSync(oldDbPath) && !fs.existsSync(DB_PATH)) {
    try {
        fs.copyFileSync(oldDbPath, DB_PATH);
        // Also copy WAL/SHM files if they exist
        if (fs.existsSync(oldDbPath + '-wal')) {
            fs.copyFileSync(oldDbPath + '-wal', DB_PATH + '-wal');
        }
        if (fs.existsSync(oldDbPath + '-shm')) {
            fs.copyFileSync(oldDbPath + '-shm', DB_PATH + '-shm');
        }
        console.log('Successfully migrated database from exe folder to Documents.');
    } catch (migrateErr) {
        // Silently skip if Documents path is restricted in testing environment
    }
}

const db = new sqlite3.Database(DB_PATH);

db.serialize(() => {
    db.run('PRAGMA journal_mode = WAL');
    db.exec(
        `CREATE TABLE IF NOT EXISTS Users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'User'
        );
        CREATE TABLE IF NOT EXISTS Suppliers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            supplier_name TEXT NOT NULL,
            contact_number TEXT,
            address TEXT
        );
        CREATE TABLE IF NOT EXISTS Banks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            bank_name TEXT NOT NULL,
            branch_name TEXT
        );
        CREATE TABLE IF NOT EXISTS Cheques (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cheque_number TEXT NOT NULL,
            supplier_id INTEGER,
            bank_id INTEGER,
            amount REAL NOT NULL,
            received_date TEXT,
            deposit_date TEXT,
            status TEXT DEFAULT 'Pending',
            location TEXT DEFAULT 'Office Safe',
            description TEXT,
            reason TEXT,
            FOREIGN KEY (supplier_id) REFERENCES Suppliers(id),
            FOREIGN KEY (bank_id) REFERENCES Banks(id)
        );
        CREATE TABLE IF NOT EXISTS IssuedCheques (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cheque_number TEXT NOT NULL,
            bank_id INTEGER,
            payee_name TEXT NOT NULL,
            supplier_id INTEGER,
            amount REAL NOT NULL,
            issue_date TEXT,
            due_date TEXT,
            status TEXT DEFAULT 'Issued',
            account_number TEXT,
            category TEXT DEFAULT 'General',
            description TEXT,
            cleared_date TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (bank_id) REFERENCES Banks(id),
            FOREIGN KEY (supplier_id) REFERENCES Suppliers(id)
        );
        CREATE TABLE IF NOT EXISTS AuditLogs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            action TEXT NOT NULL,
            timestamp TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES Users(id)
        );`
    );

    // Auto-seed admin user if the Users table is empty
    db.get('SELECT COUNT(*) as count FROM Users', [], (err, row) => {
        if (!err && row && row.count === 0) {
            console.log('No users found in database. Auto-seeding default admin...');
            const bcrypt = require('bcryptjs');
            bcrypt.genSalt(10, (saltErr, salt) => {
                if (saltErr) return;
                bcrypt.hash('Admin@123', salt, (hashErr, hashedPassword) => {
                    if (hashErr) return;
                    db.run(
                        'INSERT INTO Users (username, password, role) VALUES (?, ?, ?)',
                        ['admin', hashedPassword, 'superadmin'],
                        (insertErr) => {
                            if (insertErr) {
                                console.error('Failed to auto-seed admin:', insertErr);
                            } else {
                                console.log('Default admin user auto-seeded successfully.');
                            }
                        }
                    );
                });
            });
        }
    });

    // Auto-seed standard Sri Lankan banks if the Banks table is empty
    db.get('SELECT COUNT(*) as count FROM Banks', [], (err, row) => {
        if (!err && row && row.count === 0) {
            console.log('No banks found in database. Auto-seeding standard banks...');
            const defaultBanks = [
                'Bank of Ceylon (BOC)',
                'People\'s Bank',
                'Commercial Bank of Ceylon',
                'Hatton National Bank (HNB)',
                'Sampath Bank',
                'Seylan Bank',
                'Nations Trust Bank (NTB)',
                'DFCC Bank',
                'National Savings Bank (NSB)',
                'Pan Asia Bank'
            ];
            db.serialize(() => {
                const stmt = db.prepare('INSERT INTO Banks (bank_name) VALUES (?)');
                defaultBanks.forEach(bank => {
                    stmt.run([bank], (insertErr) => {
                        if (insertErr) {
                            console.error(`Failed to seed bank ${bank}:`, insertErr);
                        }
                    });
                });
                stmt.finalize(() => {
                    console.log('Banks auto-seeded successfully.');
                });
            });
        }
    });
});

function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (error) {
            if (error) {
                reject(error);
                return;
            }

            resolve({
                changes: this.changes,
                lastID: this.lastID,
                lastInsertRowid: this.lastID
            });
        });
    });
}

function get(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (error, row) => {
            if (error) {
                reject(error);
                return;
            }

            resolve(row);
        });
    });
}

function all(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (error, rows) => {
            if (error) {
                reject(error);
                return;
            }

            resolve(rows);
        });
    });
}

function close() {
    return new Promise((resolve, reject) => {
        db.close((error) => {
            if (error) {
                reject(error);
                return;
            }

            resolve();
        });
    });
}

module.exports = {
    db,
    run,
    get,
    all,
    close
};
