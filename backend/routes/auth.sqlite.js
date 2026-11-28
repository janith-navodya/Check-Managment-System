const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db = require('../db.sqlite');
const { add: blacklistAdd } = require('../middleware/tokenBlacklist');
const authMiddleware = require('../middleware/authMiddleware.sqlite');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: { message: 'Too many login attempts, please try again later.' }
});

// @route   POST api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await db.get('SELECT * FROM Users WHERE username = ?', [username]);

        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const payload = {
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '12h' },
            (err, token) => {
                if (err) throw err;
                res.json({ token, user: payload.user });
            }
        );
    } catch (err) {
        console.error('Error during login:', err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   POST api/auth/logout
router.post('/logout', authMiddleware, (req, res) => {
    const token = req.header('Authorization')?.split(' ')[1];
    if (token) {
        blacklistAdd(token);
    }
    res.json({ message: 'Logged out successfully' });
});

// @route   PUT api/auth/change-password
router.put('/change-password', authMiddleware, async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    try {
        const user = await db.get('SELECT * FROM Users WHERE id = ?', [req.user.id]);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Incorrect current password' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        await db.run('UPDATE Users SET password = ? WHERE id = ?', [hashedPassword, req.user.id]);

        await db.run(
            'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
            [req.user.id, 'User changed their password']
        );

        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        console.error('Error changing password:', err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
