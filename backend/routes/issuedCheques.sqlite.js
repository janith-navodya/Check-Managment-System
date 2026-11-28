const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');

// GET all issued cheques with bank & supplier info
router.get('/', async (req, res) => {
    try {
        const result = await db.all(
            `SELECT 
                ic.*, 
                s.supplier_name,
                b.bank_name,
                b.branch_name
            FROM IssuedCheques ic
            LEFT JOIN Suppliers s ON ic.supplier_id = s.id
            LEFT JOIN Banks b ON ic.bank_id = b.id
            ORDER BY ic.due_date ASC, ic.issue_date DESC`
        );
        res.json(result);
    } catch (error) {
        console.error('Error fetching issued cheques:', error);
        res.status(500).json({ message: 'Server error fetching issued cheques' });
    }
});

// Create a new issued cheque
router.post('/', async (req, res) => {
    const { 
        cheque_number, 
        bank_id, 
        payee_name, 
        supplier_id, 
        amount, 
        issue_date, 
        due_date, 
        status, 
        account_number, 
        category, 
        description, 
        cleared_date 
    } = req.body;

    if (!cheque_number || !amount || !payee_name) {
        return res.status(400).json({ message: 'Cheque number, payee name, and amount are required' });
    }

    try {
        // Prevent duplicate cheque number from same bank account
        const existing = await db.get(
            `SELECT id FROM IssuedCheques 
             WHERE cheque_number = ? 
               AND (bank_id = ? OR (bank_id IS NULL AND ? IS NULL))`,
            [cheque_number, bank_id || null, bank_id || null]
        );
        if (existing) {
            return res.status(400).json({ message: 'An issued cheque with this cheque number and bank already exists.' });
        }

        const result = await db.run(
            `INSERT INTO IssuedCheques (
                cheque_number, bank_id, payee_name, supplier_id, amount, 
                issue_date, due_date, status, account_number, category, description, cleared_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                cheque_number, 
                bank_id || null, 
                payee_name, 
                supplier_id || null, 
                amount, 
                issue_date || null, 
                due_date || null, 
                status || 'Issued', 
                account_number || null, 
                category || 'General', 
                description || null, 
                cleared_date || null
            ]
        );

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Created issued cheque #${cheque_number} to ${payee_name} for amount LKR ${amount}`]
            );
        }

        res.status(201).json({ id: result.lastInsertRowid || result.lastID, message: 'Issued cheque created successfully' });
    } catch (error) {
        console.error('Error creating issued cheque:', error);
        res.status(500).json({ message: 'Server error creating issued cheque' });
    }
});

// Get a single issued cheque by id
router.get('/:id', async (req, res) => {
    try {
        const cheque = await db.get(
            `SELECT 
                ic.*, 
                s.supplier_name,
                b.bank_name,
                b.branch_name
            FROM IssuedCheques ic
            LEFT JOIN Suppliers s ON ic.supplier_id = s.id
            LEFT JOIN Banks b ON ic.bank_id = b.id
            WHERE ic.id = ?`,
            [req.params.id]
        );
        if (!cheque) {
            return res.status(404).json({ message: 'Issued cheque not found' });
        }
        res.json(cheque);
    } catch (error) {
        console.error('Error fetching issued cheque:', error);
        res.status(500).json({ message: 'Server error fetching issued cheque' });
    }
});

// Update an issued cheque
router.put('/:id', async (req, res) => {
    const { 
        cheque_number, 
        bank_id, 
        payee_name, 
        supplier_id, 
        amount, 
        issue_date, 
        due_date, 
        status, 
        account_number, 
        category, 
        description, 
        cleared_date 
    } = req.body;

    try {
        const current = await db.get('SELECT * FROM IssuedCheques WHERE id = ?', [req.params.id]);
        if (!current) {
            return res.status(404).json({ message: 'Issued cheque not found' });
        }

        const finalChequeNumber = cheque_number !== undefined ? cheque_number : current.cheque_number;
        const finalBankId = bank_id !== undefined ? (bank_id || null) : current.bank_id;
        const finalPayeeName = payee_name !== undefined ? payee_name : current.payee_name;
        const finalSupplierId = supplier_id !== undefined ? (supplier_id || null) : current.supplier_id;
        const finalAmount = amount !== undefined ? amount : current.amount;
        const finalIssueDate = issue_date !== undefined ? (issue_date || null) : current.issue_date;
        const finalDueDate = due_date !== undefined ? (due_date || null) : current.due_date;
        const finalStatus = status !== undefined ? (status || 'Issued') : current.status;
        const finalAccountNumber = account_number !== undefined ? (account_number || null) : current.account_number;
        const finalCategory = category !== undefined ? (category || 'General') : current.category;
        const finalDescription = description !== undefined ? (description || null) : current.description;

        let finalClearedDate = cleared_date !== undefined ? cleared_date : current.cleared_date;
        if (finalStatus === 'Cleared' && !finalClearedDate) {
            finalClearedDate = new Date().toISOString().split('T')[0];
        }

        const existing = await db.get(
            `SELECT id FROM IssuedCheques 
             WHERE cheque_number = ? 
               AND (bank_id = ? OR (bank_id IS NULL AND ? IS NULL))
               AND id != ?`,
            [finalChequeNumber, finalBankId, finalBankId, req.params.id]
        );
        if (existing) {
            return res.status(400).json({ message: 'Another issued cheque with this number and bank already exists.' });
        }

        const result = await db.run(
            `UPDATE IssuedCheques 
             SET cheque_number = ?, 
                 bank_id = ?, 
                 payee_name = ?, 
                 supplier_id = ?, 
                 amount = ?, 
                 issue_date = ?, 
                 due_date = ?, 
                 status = ?, 
                 account_number = ?, 
                 category = ?, 
                 description = ?, 
                 cleared_date = ?
             WHERE id = ?`,
            [
                finalChequeNumber,
                finalBankId,
                finalPayeeName,
                finalSupplierId,
                finalAmount,
                finalIssueDate,
                finalDueDate,
                finalStatus,
                finalAccountNumber,
                finalCategory,
                finalDescription,
                finalClearedDate || null,
                req.params.id
            ]
        );

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Issued cheque not found' });
        }

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Updated issued cheque #${cheque_number} (ID: ${req.params.id}) details.`]
            );
        }

        res.json({ message: 'Issued cheque updated successfully' });
    } catch (error) {
        console.error('Error updating issued cheque:', error);
        res.status(500).json({ message: 'Server error updating issued cheque' });
    }
});

// Mark an issued cheque as cleared
router.put('/:id/clear', async (req, res) => {
    const { cleared_date } = req.body;
    const finalClearedDate = cleared_date || new Date().toISOString().split('T')[0];

    try {
        const result = await db.run(
            `UPDATE IssuedCheques 
             SET status = 'Cleared', cleared_date = ? 
             WHERE id = ?`,
            [finalClearedDate, req.params.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Issued cheque not found' });
        }

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Marked issued cheque ID ${req.params.id} as Cleared (Date: ${finalClearedDate})`]
            );
        }

        res.json({ message: 'Issued cheque marked as cleared', cleared_date: finalClearedDate });
    } catch (error) {
        console.error('Error clearing issued cheque:', error);
        res.status(500).json({ message: 'Server error clearing issued cheque' });
    }
});

// Bulk status update
router.post('/bulk-status', async (req, res) => {
    const { ids, status, cleared_date } = req.body;

    if (!Array.isArray(ids) || ids.length === 0 || !status) {
        return res.status(400).json({ message: 'Cheque IDs array and status are required' });
    }

    try {
        const placeholders = ids.map(() => '?').join(',');
        let sql = `UPDATE IssuedCheques SET status = ?`;
        let params = [status];

        if (status === 'Cleared') {
            const today = cleared_date || new Date().toISOString().split('T')[0];
            sql += `, cleared_date = ?`;
            params.push(today);
        }

        sql += ` WHERE id IN (${placeholders})`;
        params.push(...ids);

        const result = await db.run(sql, params);

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Bulk updated status of ${ids.length} issued cheques to '${status}'`]
            );
        }

        res.json({ message: `Successfully updated status to '${status}' for ${result.changes} issued cheques` });
    } catch (error) {
        console.error('Error in bulk status update for issued cheques:', error);
        res.status(500).json({ message: 'Server error bulk updating status' });
    }
});

// Delete an issued cheque
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.run('DELETE FROM IssuedCheques WHERE id = ?', [req.params.id]);

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Issued cheque not found' });
        }

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Deleted issued cheque ID ${req.params.id}`]
            );
        }

        res.json({ message: 'Issued cheque deleted successfully' });
    } catch (error) {
        console.error('Error deleting issued cheque:', error);
        res.status(500).json({ message: 'Server error deleting issued cheque' });
    }
});

module.exports = router;
