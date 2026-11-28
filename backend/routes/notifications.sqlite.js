const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');

// @route   GET /api/notifications
router.get('/', async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const next3Days = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];

        const overdue = await db.all(
            `SELECT c.*, s.supplier_name, b.bank_name
            FROM Cheques c
            LEFT JOIN Suppliers s ON c.supplier_id = s.id
            LEFT JOIN Banks b ON c.bank_id = b.id
            WHERE c.status = 'Pending' AND c.deposit_date < ?
            ORDER BY c.deposit_date ASC`,
            [today]
        );

        const upcoming = await db.all(
            `SELECT c.*, s.supplier_name, b.bank_name
            FROM Cheques c
            LEFT JOIN Suppliers s ON c.supplier_id = s.id
            LEFT JOIN Banks b ON c.bank_id = b.id
            WHERE c.status = 'Pending'
              AND c.deposit_date >= ?
              AND c.deposit_date <= ?
            ORDER BY c.deposit_date ASC`,
            [today, next3Days]
        );

        res.json({
            overdue,
            upcoming
        });
    } catch (err) {
        console.error('Error fetching notifications:', err.message);
        res.status(500).json({ message: 'Server error fetching notifications' });
    }
});

module.exports = router;
