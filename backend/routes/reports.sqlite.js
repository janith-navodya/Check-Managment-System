const express = require('express');
const router = express.Router();
const db = require('../db.sqlite');

// @route   GET /api/reports/dashboard
router.get('/dashboard', async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

        const summary = await db.get('SELECT COUNT(*) as total_cheques, COALESCE(SUM(amount), 0) as total_amount FROM Cheques');

        const overdue = await db.get(
            'SELECT COUNT(*) as overdue_count, COALESCE(SUM(amount), 0) as overdue_amount FROM Cheques WHERE status = ? AND deposit_date < ?',
            ['Pending', today]
        );

        const upcoming = await db.get(
            'SELECT COUNT(*) as upcoming_count, COALESCE(SUM(amount), 0) as upcoming_amount FROM Cheques WHERE status = ? AND deposit_date >= ? AND deposit_date <= ?',
            ['Pending', today, nextWeek]
        );

        const byStatus = await db.all('SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) as total_amount FROM Cheques GROUP BY status');

        const topSuppliers = await db.all(
            `SELECT s.supplier_name, COALESCE(SUM(c.amount), 0) as total_amount
            FROM Suppliers s
            LEFT JOIN Cheques c ON s.id = c.supplier_id
            GROUP BY s.id, s.supplier_name
            ORDER BY total_amount DESC
            LIMIT 5`
        );

        // Monthly received cheques for the current year (SQLite strftime format)
        const currentYear = new Date().getFullYear().toString();
        const monthly = await db.all(
            `SELECT 
                CAST(strftime('%m', received_date) AS INTEGER) as month,
                COUNT(*) as count,
                COALESCE(SUM(amount), 0) as total_amount
            FROM Cheques
            WHERE strftime('%Y', received_date) = ?
            GROUP BY month
            ORDER BY month ASC`,
            [currentYear]
        );

        res.json({
            summary,
            overdue,
            upcoming,
            byStatus,
            topSuppliers,
            monthly
        });
    } catch (err) {
        console.error('Error fetching dashboard reports:', err.message);
        res.status(500).json({ message: 'Server error fetching reports' });
    }
});

// @route   GET /api/reports/supplier-analysis
router.get('/supplier-analysis', async (req, res) => {
    try {
        const { supplier_id } = req.query;

        if (supplier_id && supplier_id !== 'all') {
            // Fetch stats for specific supplier
            const supplier = await db.get('SELECT * FROM Suppliers WHERE id = ?', [supplier_id]);
            if (!supplier) {
                return res.status(404).json({ message: 'Supplier not found' });
            }

            const summary = await db.get(
                'SELECT COUNT(*) as total_cheques, COALESCE(SUM(amount), 0) as total_amount FROM Cheques WHERE supplier_id = ?',
                [supplier_id]
            );

            const byStatus = await db.all(
                'SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) as total_amount FROM Cheques WHERE supplier_id = ? GROUP BY status',
                [supplier_id]
            );

            const currentYear = new Date().getFullYear().toString();
            const monthly = await db.all(
                `SELECT 
                    CAST(strftime('%m', received_date) AS INTEGER) as month,
                    COUNT(*) as count,
                    COALESCE(SUM(amount), 0) as total_amount
                FROM Cheques
                WHERE supplier_id = ? AND strftime('%Y', received_date) = ?
                GROUP BY month
                ORDER BY month ASC`,
                [supplier_id, currentYear]
            );

            const recentCheques = await db.all(
                `SELECT c.*, b.bank_name 
                FROM Cheques c
                LEFT JOIN Banks b ON c.bank_id = b.id
                WHERE c.supplier_id = ?
                ORDER BY c.received_date DESC
                LIMIT 10`,
                [supplier_id]
            );

            res.json({
                mode: 'single',
                supplier,
                summary,
                byStatus,
                monthly,
                recentCheques
            });
        } else {
            // Fetch overview for all suppliers
            const suppliersOverview = await db.all(
                `SELECT 
                    s.id, 
                    s.supplier_name, 
                    COUNT(c.id) as total_cheques, 
                    COALESCE(SUM(c.amount), 0) as total_amount
                FROM Suppliers s
                LEFT JOIN Cheques c ON s.id = c.supplier_id
                GROUP BY s.id, s.supplier_name
                ORDER BY total_amount DESC`
            );

            const bySupplierStatus = await db.all(
                `SELECT 
                    supplier_id,
                    status,
                    COUNT(*) as count,
                    COALESCE(SUM(amount), 0) as total_amount
                FROM Cheques
                WHERE supplier_id IS NOT NULL
                GROUP BY supplier_id, status`
            );

            res.json({
                mode: 'all',
                suppliersOverview,
                bySupplierStatus
            });
        }
    } catch (err) {
        console.error('Error fetching supplier analysis reports:', err.message);
        res.status(500).json({ message: 'Server error fetching supplier reports' });
    }
});

module.exports = router;

