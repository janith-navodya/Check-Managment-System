const bcrypt = require('bcryptjs');
const { sql, poolPromise } = require('./db');

async function seedUser() {
  try {
    const pool = await poolPromise;
    console.log('Connected to DB...');

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('Admin@123', salt);

    // 1. Super Admin
    const superAdminRes = await pool.request()
      .input('username', sql.VarChar, 'admin')
      .query('SELECT * FROM Users WHERE username = @username');

    if (superAdminRes.recordset.length === 0) {
      await pool.request()
        .input('username', sql.VarChar, 'admin')
        .input('password', sql.VarChar, hashedPassword)
        .input('role', sql.VarChar, 'superadmin')
        .query(`
          INSERT INTO Users (username, password, role) 
          VALUES (@username, @password, @role)
        `);
      console.log('Superadmin (admin) user seeded.');
    } else {
        await pool.request()
        .input('username', sql.VarChar, 'admin')
        .input('password', sql.VarChar, hashedPassword)
        .input('role', sql.VarChar, 'superadmin')
        .query(`UPDATE Users SET password = @password, role = @role WHERE username = @username`);
      console.log('Superadmin (admin) password and role updated.');
    }

    // 2. Regular Admin
    const adminRes = await pool.request()
      .input('username', sql.VarChar, 'admin_user')
      .query('SELECT * FROM Users WHERE username = @username');

    if (adminRes.recordset.length === 0) {
      await pool.request()
        .input('username', sql.VarChar, 'admin_user')
        .input('password', sql.VarChar, hashedPassword)
        .input('role', sql.VarChar, 'admin')
        .query(`
          INSERT INTO Users (username, password, role) 
          VALUES (@username, @password, @role)
        `);
      console.log('Admin (admin_user) user seeded.');
    } else {
        await pool.request()
        .input('username', sql.VarChar, 'admin_user')
        .input('password', sql.VarChar, hashedPassword)
        .input('role', sql.VarChar, 'admin')
        .query(`UPDATE Users SET password = @password, role = @role WHERE username = @username`);
      console.log('Admin (admin_user) password and role updated.');
    }

    // Alter Cheques Table to add 'reason' if it doesn't exist
    try {
        await pool.request().query(`
            IF NOT EXISTS(SELECT * FROM sys.columns WHERE Name = N'reason' AND Object_ID = Object_ID(N'Cheques'))
            BEGIN
                ALTER TABLE Cheques ADD reason NVARCHAR(500) NULL;
                PRINT 'Added reason column to Cheques';
            END
        `);
    } catch(e) {
        console.log('Reason column might already exist or error:', e.message);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

seedUser();
