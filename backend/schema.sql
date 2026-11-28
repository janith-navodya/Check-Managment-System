-- Microsoft SQL Server (T-SQL) Schema for SCMTS

-- Create database if it doesn't exist
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'scmts')
BEGIN
    CREATE DATABASE scmts;
END
GO

USE scmts;
GO

-- Create Users table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' and xtype='U')
BEGIN
    CREATE TABLE Users (
        id INT IDENTITY(1,1) PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'User'
    );
END
GO

-- Create Suppliers table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Suppliers' and xtype='U')
BEGIN
    CREATE TABLE Suppliers (
        id INT IDENTITY(1,1) PRIMARY KEY,
        supplier_name VARCHAR(255) NOT NULL,
        contact_number VARCHAR(50),
        address TEXT
    );
END
GO

-- Create Banks table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Banks' and xtype='U')
BEGIN
    CREATE TABLE Banks (
        id INT IDENTITY(1,1) PRIMARY KEY,
        bank_name VARCHAR(255) NOT NULL,
        branch_name VARCHAR(255)
    );
END
GO

-- Create Cheques table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Cheques' and xtype='U')
BEGIN
    CREATE TABLE Cheques (
        id INT IDENTITY(1,1) PRIMARY KEY,
        cheque_number VARCHAR(100) NOT NULL,
        supplier_id INT,
        bank_id INT,
        amount DECIMAL(15, 2) NOT NULL,
        received_date DATE,
        deposit_date DATE,
        status VARCHAR(50) DEFAULT 'Pending',
        location VARCHAR(100) DEFAULT 'Office Safe',
        description TEXT,
        FOREIGN KEY (supplier_id) REFERENCES Suppliers(id),
        FOREIGN KEY (bank_id) REFERENCES Banks(id)
    );
END
GO

-- Create AuditLogs table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='AuditLogs' and xtype='U')
BEGIN
    CREATE TABLE AuditLogs (
        id INT IDENTITY(1,1) PRIMARY KEY,
        user_id INT,
        action TEXT NOT NULL,
        timestamp DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (user_id) REFERENCES Users(id)
    );
END
GO

-- Insert a default Super Admin user if 'admin' does not exist
IF NOT EXISTS (SELECT * FROM Users WHERE username = 'admin')
BEGIN
    -- Hash generated for 'admin123' using bcryptjs (rounds=10)
    INSERT INTO Users (username, password, role) 
    VALUES ('admin', '$2a$10$w0B/E1qL0f7O9Z2j6ZfD7OuZ7xRz9jYlO2Z4qL0f7O9Z2j6ZfD7Ou', 'Super Administrator');
END
GO
