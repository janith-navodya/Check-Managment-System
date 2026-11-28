const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');
const bcrypt = require('bcryptjs');

// @route   GET /api/admin/users
router.get('/users', async (req, res) => {
    try {
        const users = await db.all('SELECT id, username, role FROM Users');
        res.json(users);
    } catch (err) {
        console.error('Error fetching users:', err.message);
        res.status(500).json({ message: 'Server error fetching users' });
    }
});

// @route   POST /api/admin/users
router.post('/users', async (req, res) => {
    const { username, password, role } = req.body;
    if (!username || !password || !role) {
        return res.status(400).json({ message: 'Missing required fields' });
    }
    try {
        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(password, salt);
        await db.run('INSERT INTO Users (username, password, role) VALUES (?, ?, ?)', [username, hashed, role]);
        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Created user '${username}' with role '${role}'`]
            );
        }
        res.json({ message: 'User created' });
    } catch (err) {
        console.error('Error creating user:', err.message);
        res.status(500).json({ message: 'Server error creating user' });
    }
});

// @route   PUT /api/admin/users/:id
router.put('/users/:id', async (req, res) => {
    const { id } = req.params;
    const { password, role } = req.body;
    try {
        if (password) {
            const salt = await bcrypt.genSalt(10);
            const hashed = await bcrypt.hash(password, salt);
            await db.run('UPDATE Users SET password = ? WHERE id = ?', [hashed, id]);
        }
        if (role) {
            await db.run('UPDATE Users SET role = ? WHERE id = ?', [role, id]);
        }
        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Updated user ID ${id}`]
            );
        }
        res.json({ message: 'User updated' });
    } catch (err) {
        console.error('Error updating user:', err.message);
        res.status(500).json({ message: 'Server error updating user' });
    }
});

// @route   DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.run('DELETE FROM Users WHERE id = ?', [id]);
        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Deleted user ID ${id}`]
            );
        }
        res.json({ message: 'User deleted' });
    } catch (err) {
        console.error('Error deleting user:', err.message);
        res.status(500).json({ message: 'Server error deleting user' });
    }
});

module.exports = router;
