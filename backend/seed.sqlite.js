const bcrypt = require('bcryptjs');
const db = require('./db.sqlite');

async function seed() {
    console.log('Seeding SQLite database...');

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('Admin@123', salt);

    await db.run(
        'INSERT OR IGNORE INTO Users (username, password, role) VALUES (?, ?, ?)',
        ['admin', hashedPassword, 'superadmin']
    );
    console.log('Admin user seeded.');

    await db.run(
        'INSERT OR IGNORE INTO Suppliers (supplier_name, contact_number, address) VALUES (?, ?, ?)',
        ['Acme Corp', '123-456-7890', '123 Factory Lane']
    );

    await db.run(
        'INSERT OR IGNORE INTO Suppliers (supplier_name, contact_number, address) VALUES (?, ?, ?)',
        ['Global Supplies', '098-765-4321', '456 Industrial Blvd']
    );
    console.log('Suppliers seeded.');

    const supplier = await db.get('SELECT id FROM Suppliers LIMIT 1');
    if (supplier) {
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        await db.run(
            'INSERT INTO Cheques (cheque_number, supplier_id, amount, received_date, deposit_date, status, location, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['CHK-001', supplier.id, 150000.00, today, tomorrow, 'Pending', 'Office Safe', 'Payment for Q1 supplies']
        );

        await db.run(
            'INSERT INTO Cheques (cheque_number, supplier_id, amount, received_date, deposit_date, status, location, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            ['CHK-002', supplier.id, 25000.00, today, yesterday, 'Pending', 'Office Safe', 'Overdue test check']
        );

        console.log('Cheques seeded.');
    }

    console.log('Seeding complete!');
    process.exit(0);
}

seed().catch(err => {
    console.error('Error during seeding:', err);
    process.exit(1);
});