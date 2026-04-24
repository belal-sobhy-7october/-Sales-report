# Sales Reports CRUD System

## Overview
Complete CRUD system for Sales Reports with data entry capabilities. Transforms the system from "report viewer" to a "working business system".

## Database Schema

### Tables Created
1. **items** - Master items table
   - id (PK, Auto Increment)
   - item_code (UNIQUE)
   - item_name
   - created_at, updated_at

2. **invoices** - Invoice headers
   - id (PK, Auto Increment)
   - invoice_num (UNIQUE)
   - date
   - customer_name
   - total_value (Calculated)
   - created_at, updated_at

3. **sales_details** - Invoice line items
   - id (PK, Auto Increment)
   - invoice_num (FK to invoices)
   - item_code (FK to items)
   - quantity
   - unit_price
   - total_price (Generated: quantity * unit_price)
   - created_at, updated_at

## Setup Instructions

### 1. Database Setup
```bash
# Import the database schema
mysql -u username -p database_name < database/schema.sql
```

### 2. Start the Application
```bash
npm install
npm start
# or for development
npm run dev
```

## Features Implemented

### Items Management (/items)
- ✅ List all items
- ✅ Add new item
- ✅ Edit existing item
- ✅ Delete item (with validation)
- ✅ Unique item code validation

### Invoices Management (/invoices)
- ✅ List all invoices
- ✅ Add new invoice
- ✅ Edit existing invoice
- ✅ Delete invoice (cascade delete)
- ✅ View invoice details
- ✅ Unique invoice number validation

### Sales Details Management (/sales)
- ✅ Add items to invoices
- ✅ View invoice items
- ✅ Delete items from invoices
- ✅ Automatic total calculation
- ✅ Validation for duplicate items in invoice

### Navigation
- ✅ Updated navbar with dropdown menus
- ✅ Data Entry section
- ✅ Reports section
- ✅ RTL Arabic support

## Routes Structure

### Items Routes
- GET /items - List items
- GET /items/add - Add item form
- POST /items/add - Save item
- GET /items/edit/:code - Edit item form
- POST /items/edit/:code - Update item
- POST /items/delete/:code - Delete item

### Invoice Routes
- GET /invoices - List invoices
- GET /invoices/add - Add invoice form
- POST /invoices/add - Save invoice
- GET /invoices/edit/:num - Edit invoice form
- POST /invoices/edit/:num - Update invoice
- POST /invoices/delete/:num - Delete invoice
- GET /invoices/view/:num - View invoice details

### Sales Routes
- GET /sales - List recent sales
- GET /sales/add - Add sales form
- POST /sales/add - Save sales details
- GET /sales/invoice/:num - View invoice items
- POST /sales/delete/:id - Delete sales detail

## Security Features
- ✅ Parameterized queries (SQL injection protection)
- ✅ Input validation
- ✅ Foreign key constraints
- ✅ Data integrity checks
- ✅ Confirmation dialogs for delete operations

## UI Features
- ✅ Bootstrap 5 responsive design
- ✅ RTL Arabic support
- ✅ Clean, professional forms
- ✅ Success/error messages
- ✅ Interactive calculations
- ✅ Data tables with sorting

## Integration with Existing Reports
- ✅ Updated report controllers to use new schema
- ✅ Maintained existing report functionality
- ✅ Seamless integration with reporting system

## Sample Data
The schema includes sample data for testing:
- 5 sample items
- 2 sample invoices
- Sample sales details

## Production Ready
- ✅ Error handling
- ✅ Input validation
- ✅ Security measures
- ✅ Clean code structure
- ✅ Proper MVC architecture
- ✅ Responsive design
- ✅ User-friendly interface
