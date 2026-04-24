const express = require("express");
const router = express.Router();
const reportController = require("../../controllers/reportController");

/**
 * Report Routes
 */

// 1. Sales Invoices Report By Period
router.get("/sales-period", reportController.getSalesReportByPeriod);

// 2. Items Sales Summary Report
router.get("/items-summary", reportController.getItemsSummary);

// 3. Single Invoice Details Report
router.get("/invoice/:id", reportController.getInvoiceDetails);

module.exports = router;
