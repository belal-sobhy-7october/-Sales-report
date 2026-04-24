-- Sales Reports Database Schema
-- Clean and create required tables for CRUD operations

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS sales_details;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS items;

-- Items table
CREATE TABLE items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_code VARCHAR(50) NOT NULL UNIQUE,
    item_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Invoices table
CREATE TABLE invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_num VARCHAR(50) NOT NULL UNIQUE,
    date DATE NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    total_value DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Sales Details table (Invoice Items)
CREATE TABLE sales_details (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_num VARCHAR(50) NOT NULL,
    item_code VARCHAR(50) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_price DECIMAL(10,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (invoice_num) REFERENCES invoices(invoice_num) ON DELETE CASCADE,
    FOREIGN KEY (item_code) REFERENCES items(item_code) ON DELETE RESTRICT
);

-- Create indexes for better performance
CREATE INDEX idx_invoices_date ON invoices(date);
CREATE INDEX idx_invoices_customer ON invoices(customer_name);
CREATE INDEX idx_sales_details_invoice ON sales_details(invoice_num);
CREATE INDEX idx_sales_details_item ON sales_details(item_code);

-- Insert sample data for testing
INSERT INTO items (item_code, item_name) VALUES 
('ITEM001', 'لابتوب ديل'),
('ITEM002', 'ماوس لوجيتك'),
('ITEM003', 'كيبورد ميكانيكي'),
('ITEM004', 'شاشة سامسونج 24 بوصة'),
('ITEM005', 'طابعة HP');

INSERT INTO invoices (invoice_num, date, customer_name, total_value) VALUES 
('INV001', '2024-01-15', 'شركة التقنية المتقدمة', 15000.00),
('INV002', '2024-01-20', 'مؤسسة الحلول الرقمية', 8500.00);

INSERT INTO sales_details (invoice_num, item_code, quantity, unit_price) VALUES 
('INV001', 'ITEM001', 5, 3000.00),
('INV001', 'ITEM002', 10, 150.00),
('INV002', 'ITEM003', 8, 500.00),
('INV002', 'ITEM004', 3, 1500.00);

-- Update invoice totals
UPDATE invoices i SET total_value = (
    SELECT COALESCE(SUM(sd.total_price), 0) 
    FROM sales_details sd 
    WHERE sd.invoice_num = i.invoice_num
);
