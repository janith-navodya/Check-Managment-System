const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');



// Get all cheques with supplier and bank info
router.get('/', async (req, res) => {
    try {
        const result = await db.all(
            `SELECT 
                c.*, 
                s.supplier_name,
                b.bank_name
            FROM Cheques c
            LEFT JOIN Suppliers s ON c.supplier_id = s.id
            LEFT JOIN Banks b ON c.bank_id = b.id
            ORDER BY c.received_date DESC`
        );
        res.json(result);
    } catch (error) {
        console.error('Error fetching cheques:', error);
        res.status(500).json({ message: 'Server error fetching cheques' });
    }
});

// Create a new cheque
router.post('/', async (req, res) => {
    const { cheque_number, supplier_id, bank_id, amount, received_date, deposit_date, status, location, description, reason } = req.body;

    if (!cheque_number || !amount) {
        return res.status(400).json({ message: 'Cheque number and amount are required' });
    }

    try {
        const existing = await db.get(
            `SELECT id FROM Cheques 
             WHERE cheque_number = ? 
               AND (bank_id = ? OR (bank_id IS NULL AND ? IS NULL)) 
               AND amount = ? 
               AND (supplier_id = ? OR (supplier_id IS NULL AND ? IS NULL))`,
            [
                cheque_number, 
                bank_id || null, 
                bank_id || null, 
                amount, 
                supplier_id || null, 
                supplier_id || null
            ]
        );
        if (existing) {
            return res.status(400).json({ message: 'A cheque with the same number, bank, amount, and supplier already exists.' });
        }

        const result = await db.run(
            `INSERT INTO Cheques (cheque_number, supplier_id, bank_id, amount, received_date, deposit_date, status, location, description, reason)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [cheque_number, supplier_id || null, bank_id || null, amount, received_date || null, deposit_date || null, status || 'Pending', location || 'Office Safe', description || null, reason || null]
        );

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Added new cheque #${result.lastID} for amount ${amount}`]
            );
        }

        res.status(201).json({ id: result.lastID || result.lastInsertRowid, message: 'Cheque created successfully' });
    } catch (error) {
        console.error('Error creating cheque:', error);
        res.status(500).json({ message: 'Server error creating cheque' });
    }
});

// Update a cheque
router.put('/:id', async (req, res) => {
    const { cheque_number, supplier_id, bank_id, amount, received_date, deposit_date, status, location, description, reason } = req.body;

    try {
        const current = await db.get('SELECT * FROM Cheques WHERE id = ?', [req.params.id]);
        if (!current) {
            return res.status(404).json({ message: 'Cheque not found' });
        }

        const finalChequeNumber = cheque_number !== undefined ? cheque_number : current.cheque_number;
        const finalSupplierId = supplier_id !== undefined ? (supplier_id || null) : current.supplier_id;
        const finalBankId = bank_id !== undefined ? (bank_id || null) : current.bank_id;
        const finalAmount = amount !== undefined ? amount : current.amount;
        const finalReceivedDate = received_date !== undefined ? (received_date || null) : current.received_date;
        const finalDepositDate = deposit_date !== undefined ? (deposit_date || null) : current.deposit_date;
        const finalStatus = status !== undefined ? (status || 'Pending') : current.status;
        const finalLocation = location !== undefined ? (location || 'Office Safe') : current.location;
        const finalDescription = description !== undefined ? (description || null) : current.description;
        const finalReason = reason !== undefined ? (reason || null) : current.reason;

        const existing = await db.get(
            `SELECT id FROM Cheques 
             WHERE cheque_number = ? 
               AND (bank_id = ? OR (bank_id IS NULL AND ? IS NULL)) 
               AND amount = ? 
               AND (supplier_id = ? OR (supplier_id IS NULL AND ? IS NULL))
               AND id != ?`,
            [
                finalChequeNumber, 
                finalBankId, 
                finalBankId, 
                finalAmount, 
                finalSupplierId, 
                finalSupplierId,
                req.params.id
            ]
        );
        if (existing) {
            return res.status(400).json({ message: 'A cheque with the same number, bank, amount, and supplier already exists.' });
        }

        const result = await db.run(
            `UPDATE Cheques 
             SET cheque_number = ?, 
                 supplier_id = ?, 
                 bank_id = ?, 
                 amount = ?, 
                 received_date = ?, 
                 deposit_date = ?, 
                 status = ?, 
                 location = ?, 
                 description = ?, 
                 reason = ?
             WHERE id = ?`,
            [
                finalChequeNumber,
                finalSupplierId,
                finalBankId,
                finalAmount,
                finalReceivedDate,
                finalDepositDate,
                finalStatus,
                finalLocation,
                finalDescription,
                finalReason,
                req.params.id
            ]
        );

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Cheque not found' });
        }

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Updated cheque (ID: ${req.params.id}) details.`]
            );
        }

        res.json({ message: 'Cheque updated successfully' });
    } catch (error) {
        console.error('Error updating cheque:', error);
        res.status(500).json({ message: 'Server error updating cheque' });
    }
});

// Bulk update status of cheques
router.post('/bulk-status', async (req, res) => {
    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0 || !status) {
        return res.status(400).json({ message: 'Cheque IDs array and status are required' });
    }

    try {
        const placeholders = ids.map(() => '?').join(',');
        const result = await db.run(
            `UPDATE Cheques SET status = ? WHERE id IN (${placeholders})`,
            [status, ...ids]
        );

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Bulk updated status of ${ids.length} cheques to '${status}'`]
            );
        }

        res.json({ message: `Successfully updated status to '${status}' for ${result.changes} cheques` });
    } catch (error) {
        console.error('Error in bulk status update:', error);
        res.status(500).json({ message: 'Server error bulk updating status' });
    }
});

// Delete a cheque
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.run('DELETE FROM Cheques WHERE id = ?', [req.params.id]);

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Cheque not found' });
        }

        if (req.user && req.user.id) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Deleted cheque ID ${req.params.id}`]
            );
        }

        res.json({ message: 'Cheque deleted successfully' });
    } catch (error) {
        console.error('Error deleting cheque:', error);
        res.status(500).json({ message: 'Server error deleting cheque' });
    }
});

module.exports = router;
