const express = require("express");
const router = express.Router();
const salesController = require("../../controllers/salesController");

/**
 * Sales Details CRUD Routes
 */

// List all sales (latest)
router.get("/", salesController.getAllSales);

// Show add sales details form
router.get("/add", salesController.showAddSalesForm);

// Add sales details
router.post("/add", salesController.addSalesDetails);

// Show invoice sales details
router.get("/invoice/:num", salesController.getInvoiceSalesDetails);

// Delete sales detail
router.post("/delete/:id", salesController.deleteSalesDetail);

module.exports = router;
