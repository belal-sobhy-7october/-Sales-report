const express = require("express");
const router = express.Router();
const simpleController = require("../../controllers/simpleController");

/**
 * Simple Data Entry Routes - 3 Forms Only
 */

// Add Item
router.get("/add-item", simpleController.showAddItemForm);
router.post("/add-item", simpleController.addItem);

// Add Invoice
router.get("/add-invoice", simpleController.showAddInvoiceForm);
router.post("/add-invoice", simpleController.addInvoice);

// Customer Lookup API
router.get("/customers/search", async (req, res) => {
  const invoiceService = require("../../services/invoiceService");
  const customers = await invoiceService.searchCustomers(req.query.q || "");
  res.json(customers);
});
// Add Invoice Details
router.get("/add-invoice-details", simpleController.showAddInvoiceDetailsForm);
router.post("/add-invoice-details", simpleController.addInvoiceDetails);

// List Items (for completeness)
router.get("/items", async (req, res) => {
  try {
    const db = require("../../config/db");
    const [items] = await db.execute(
      "SELECT * FROM items ORDER BY item_code ASC",
    );

    res.render("items/list", {
      items: items || [],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      currentPage: "items",
    });
  } catch (err) {
    console.error("Get items error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب قائمة الأصناف",
      error: process.env.NODE_ENV === "development" ? err : {},
    });
  }
});

// List Invoices (for completeness)
router.get("/invoices", async (req, res) => {
  try {
    const db = require("../../config/db");
    const [invoices] = await db.execute(
      "SELECT * FROM invoices ORDER BY invoice_date DESC, invoice_number DESC",
    );

    res.render("invoices/list", {
      invoices: invoices || [],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      currentPage: "invoices",
    });
  } catch (err) {
    console.error("Get invoices error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب قائمة الفواتير",
      error: process.env.NODE_ENV === "development" ? err : {},
    });
  }
});

module.exports = router;
