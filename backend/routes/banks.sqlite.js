const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');

// Get all banks
router.get('/', async (req, res) => {
    try {
        const result = await db.all('SELECT * FROM Banks ORDER BY bank_name ASC');
        res.json(result);
    } catch (error) {
        console.error('Error fetching banks:', error);
        res.status(500).json({ message: 'Server error fetching banks' });
    }
});

// Create a new bank
router.post('/', async (req, res) => {
    const { bank_name, branch_name } = req.body;

    if (!bank_name) {
        return res.status(400).json({ message: 'Bank name is required' });
    }

    try {
        const result = await db.run(
            'INSERT INTO Banks (bank_name, branch_name) VALUES (?, ?)',
            [bank_name, branch_name || null]
        );

        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Created bank '${bank_name}' (ID: ${result.lastID})`]
            );
        }

        res.status(201).json({ id: result.lastID, bank_name, branch_name });
    } catch (error) {
        console.error('Error creating bank:', error);
        res.status(500).json({ message: 'Server error creating bank' });
    }
});

// Update a bank
router.put('/:id', async (req, res) => {
    const { bank_name, branch_name } = req.body;

    if (!bank_name) {
        return res.status(400).json({ message: 'Bank name is required' });
    }

    try {
        const result = await db.run(
            'UPDATE Banks SET bank_name = ?, branch_name = ? WHERE id = ?',
            [bank_name, branch_name || null, req.params.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Bank not found' });
        }

        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Updated bank ID ${req.params.id}`]
            );
        }

        res.json({ id: req.params.id, bank_name, branch_name });
    } catch (error) {
        console.error('Error updating bank:', error);
        res.status(500).json({ message: 'Server error updating bank' });
    }
});

// Delete a bank
router.delete('/:id', async (req, res) => {
    try {
        // Check if there are cheques associated with this bank
        const chequeCheck = await db.get('SELECT COUNT(*) as count FROM Cheques WHERE bank_id = ?', [req.params.id]);
        if (chequeCheck && chequeCheck.count > 0) {
            return res.status(400).json({ message: 'Cannot delete bank: it has associated cheques' });
        }

        const result = await db.run('DELETE FROM Banks WHERE id = ?', [req.params.id]);

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Bank not found' });
        }

        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Deleted bank ID ${req.params.id}`]
            );
        }

        res.json({ message: 'Bank deleted successfully' });
    } catch (error) {
        console.error('Error deleting bank:', error);
        res.status(500).json({ message: 'Server error deleting bank' });
    }
});

module.exports = router;
