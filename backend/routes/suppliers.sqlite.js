const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');

// Get all suppliers with total amount of their cheques
router.get('/', async (req, res) => {
    try {
        const result = await db.all(
            `SELECT 
                s.id, s.supplier_name, s.contact_number, s.address,
                COALESCE(SUM(c.amount), 0) AS total_cheque_amount,
                COUNT(c.id) AS total_cheques
            FROM Suppliers s
            LEFT JOIN Cheques c ON s.id = c.supplier_id
            GROUP BY s.id, s.supplier_name, s.contact_number, s.address
            ORDER BY s.supplier_name ASC`
        );
        res.json(result);
    } catch (error) {
        console.error('Error fetching suppliers:', error);
        res.status(500).json({ message: 'Server error fetching suppliers' });
    }
});

// Create a new supplier
router.post('/', async (req, res) => {
    const { supplier_name, contact_number, address } = req.body;

    if (!supplier_name) {
        return res.status(400).json({ message: 'Supplier name is required' });
    }

    try {
        const result = await db.run(
            'INSERT INTO Suppliers (supplier_name, contact_number, address) VALUES (?, ?, ?)',
            [supplier_name, contact_number || null, address || null]
        );

        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Created supplier '${supplier_name}' (ID: ${result.lastID})`]
            );
        }

        res.status(201).json({ id: result.lastID, supplier_name, contact_number, address });
    } catch (error) {
        console.error('Error creating supplier:', error);
        res.status(500).json({ message: 'Server error creating supplier' });
    }
});

// Update a supplier
router.put('/:id', async (req, res) => {
    const { supplier_name, contact_number, address } = req.body;

    if (!supplier_name) {
        return res.status(400).json({ message: 'Supplier name is required' });
    }

    try {
        const result = await db.run(
            'UPDATE Suppliers SET supplier_name = ?, contact_number = ?, address = ? WHERE id = ?',
            [supplier_name, contact_number || null, address || null, req.params.id]
        );

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Supplier not found' });
        }

        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Updated supplier ID ${req.params.id}`]
            );
        }

        res.json({ id: req.params.id, supplier_name, contact_number, address });
    } catch (error) {
        console.error('Error updating supplier:', error);
        res.status(500).json({ message: 'Server error updating supplier' });
    }
});

// Delete a supplier
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.run('DELETE FROM Suppliers WHERE id = ?', [req.params.id]);

        if (result.changes === 0) {
            return res.status(404).json({ message: 'Supplier not found' });
        }

        if (req.user) {
            await db.run(
                'INSERT INTO AuditLogs (user_id, action) VALUES (?, ?)',
                [req.user.id, `Deleted supplier ID ${req.params.id}`]
            );
        }

        res.json({ message: 'Supplier deleted successfully' });
    } catch (error) {
        console.error('Error deleting supplier:', error);
        res.status(500).json({ message: 'Server error deleting supplier' });
    }
});

module.exports = router;
