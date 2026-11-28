const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');

// Get all audit logs
router.get('/', async (req, res) => {
    try {
        const result = await db.all(
            `SELECT 
                a.*, 
                u.username 
            FROM AuditLogs a
            LEFT JOIN Users u ON a.user_id = u.id
            ORDER BY a.timestamp DESC
            LIMIT 100`
        );
        res.json(result);
    } catch (error) {
        console.error('Error fetching audit logs:', error);
        res.status(500).json({ message: 'Server error fetching audit logs' });
    }
});

module.exports = router;
