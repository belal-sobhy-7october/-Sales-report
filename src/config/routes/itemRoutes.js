const express = require("express");
const router = express.Router();
const itemController = require("../../controllers/itemController");

/**
 * Items CRUD Routes
 */

// List all items
router.get("/", itemController.getAllItems);

// Show add item form
router.get("/add", itemController.showAddItemForm);

// Add new item
router.post("/add", itemController.addItem);

// Show edit item form
router.get("/edit/:code", itemController.showEditItemForm);

// Update item
router.post("/edit/:code", itemController.updateItem);

// Delete item
router.post("/delete/:code", itemController.deleteItem);

module.exports = router;
