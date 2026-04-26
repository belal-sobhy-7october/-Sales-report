-- ==========================================
-- FIXED SALES DATABASE SCHEMA (CLEAN)
-- ==========================================

DROP DATABASE IF EXISTS sales_db;
CREATE DATABASE sales_db;
USE sales_db;

-- ==========================================
-- 1. ITEMS
-- ==========================================
CREATE TABLE items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_code VARCHAR(50) UNIQUE NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    base_price DECIMAL(10,2) DEFAULT 0.00,
    stock_qty INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ==========================================
-- 2. INVOICES
-- ==========================================
CREATE TABLE invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    invoice_date DATE NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    notes TEXT,
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ==========================================
-- 3. INVOICE DETAILS
-- ==========================================
CREATE TABLE invoice_details (
    id INT AUTO_INCREMENT PRIMARY KEY,

    invoice_id INT NOT NULL,
    item_id INT NOT NULL,

    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL,

    total_price DECIMAL(10,2)
    GENERATED ALWAYS AS (quantity * unit_price) STORED,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE RESTRICT
);

-- ==========================================
-- INDEXES
-- ==========================================
CREATE INDEX idx_invoice_date ON invoices(invoice_date);
CREATE INDEX idx_customer_name ON invoices(customer_name);
CREATE INDEX idx_invoice_details_invoice ON invoice_details(invoice_id);
CREATE INDEX idx_invoice_details_item ON invoice_details(item_id);

-- ==========================================
-- SAMPLE DATA
-- ==========================================
INSERT INTO items (item_code, item_name, category, base_price, stock_qty)
VALUES
('ITEM001', 'Laptop Dell', 'Electronics', 30000, 10),
('ITEM002', 'Mouse Logitech', 'Accessories', 500, 50),
('ITEM003', 'Keyboard Mechanical', 'Accessories', 1500, 25),
('ITEM004', 'Samsung Monitor 24"', 'Electronics', 7000, 15),
('ITEM005', 'HP Printer', 'Office', 5500, 8);

INSERT INTO invoices (invoice_number, invoice_date, customer_name, notes)
VALUES
('INV001', '2026-04-01', 'Ahmed Ali', 'First Order'),
('INV002', '2026-04-05', 'Mohamed Salah', 'Cash Payment');

INSERT INTO invoice_details (invoice_id, item_id, quantity, unit_price)
VALUES
(1, 1, 1, 30000),
(1, 2, 2, 500),
(2, 3, 1, 1500),
(2, 4, 1, 7000);

-- ==========================================
-- FIX TOTALS (IMPORTANT FIX)
-- ==========================================
UPDATE invoices i
SET total_amount = (
    SELECT COALESCE(SUM(d.total_price), 0)
    FROM invoice_details d
    WHERE d.invoice_id = i.id
);

-- ==========================================
-- TEST QUERIES
-- ==========================================

SELECT * FROM invoices;

SELECT
    i.invoice_number,
    i.customer_name,
    it.item_name,
    d.quantity,
    d.unit_price,
    d.total_price
FROM invoice_details d
JOIN invoices i ON d.invoice_id = i.id
JOIN items it ON d.item_id = it.id;

SELECT
    MONTH(invoice_date) AS month_num,
    SUM(total_amount) AS total_sales
FROM invoices
GROUP BY MONTH(invoice_date);

SELECT
    it.item_name,
    SUM(d.quantity) AS total_qty
FROM invoice_details d
JOIN items it ON d.item_id = it.id
GROUP BY it.item_name
ORDER BY total_qty DESC;