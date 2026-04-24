const express = require("express");
const router = express.Router();
const invoiceController = require("../../controllers/invoiceController");

/**
 * Invoices CRUD Routes
 */

// List all invoices
router.get("/", invoiceController.getAllInvoices);

// Show add invoice form
router.get("/add", invoiceController.showAddInvoiceForm);

// Add new invoice
router.post("/add", invoiceController.addInvoice);

// Show edit invoice form
router.get("/edit/:num", invoiceController.showEditInvoiceForm);

// Update invoice
router.post("/edit/:num", invoiceController.updateInvoice);

// Delete invoice
router.post("/delete/:num", invoiceController.deleteInvoice);

// View invoice details
router.get("/view/:num", invoiceController.viewInvoice);

module.exports = router;
