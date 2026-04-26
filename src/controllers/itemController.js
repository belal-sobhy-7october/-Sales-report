const db = require("../config/db");
const ErrorHandler = require("../utils/errorHandler");

/**
 * Items CRUD Controller
 */

// GET /items - Show all items
exports.getAllItems = async (req, res) => {
  try {
    const [items] = await db.execute(
      "SELECT * FROM items ORDER BY item_code ASC",
    );

    res.render("items/list", {
      items: items || [],
      success: req.query.success || null,
      error: req.query.error || null,
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "items-get");
  }
};

// GET /items/add - Show add item form
exports.showAddItemForm = (req, res) => {
  res.render("items/add", {
    formData: { date: new Date().toISOString().split("T")[0] },
    success: req.query.success || null,
    error: req.query.error || null,
    errors: [],
  });
};

// POST /items/add - Add new item
exports.addItem = async (req, res) => {
  try {
    const { item_code, item_name, item_date } = req.body;
    const errors = [];

    // Validation
    if (!item_code || item_code.trim() === "") {
      errors.push("رمز الصنف مطلوب");
    }
    if (!item_name || item_name.trim() === "") {
      errors.push("اسم الصنف مطلوب");
    }
    if (!item_date || item_date.trim() === "") {
      errors.push("التاريخ مطلوب");
    }

    if (errors.length > 0) {
      return res.render("items/add", {
        formData: { item_code, item_name, item_date },
        success: null,
        error: null,
        errors: errors,
      });
    }

    // Check if item code already exists
    const [existing] = await db.execute(
      "SELECT id FROM items WHERE item_code = ?",
      [item_code.trim()],
    );

    if (existing && existing.length > 0) {
      errors.push("رمز الصنف موجود بالفعل");
      return res.render("items/add", {
        formData: { item_code, item_name, item_date },
        success: null,
        error: null,
        errors: errors,
      });
    }

    // Insert item
    await db.execute(
      "INSERT INTO items (item_code, item_name, created_at) VALUES (?, ?, ?)",
      [item_code.trim(), item_name.trim(), item_date],
    );

    res.redirect("/items?success=تم إضافة الصنف بنجاح");
  } catch (err) {
    ErrorHandler.handleError(res, err, "item-add");
  }
};

// GET /items/edit/:code - Show edit item form
exports.showEditItemForm = async (req, res) => {
  try {
    const { code } = req.params;

    const [items] = await db.execute(
      "SELECT * FROM items WHERE item_code = ?",
      [code],
    );

    if (!items || items.length === 0) {
      return res.status(404).render("error", {
        message: "الصنف غير موجود",
        error: {},
      });
    }

    res.render("items/edit", {
      item: items[0],
      errors: [],
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "item-edit-form");
  }
};

// POST /items/edit/:code - Update item
exports.updateItem = async (req, res) => {
  try {
    const { code } = req.params;
    const { item_name } = req.body;
    const errors = [];

    // Validation
    if (!item_name || item_name.trim() === "") {
      errors.push("اسم الصنف مطلوب");
    }

    if (errors.length > 0) {
      const [items] = await db.execute(
        "SELECT * FROM items WHERE item_code = ?",
        [code],
      );
      return res.render("items/edit", {
        item: items[0],
        errors: errors,
      });
    }

    // Update item
    const [result] = await db.execute(
      "UPDATE items SET item_name = ? WHERE item_code = ?",
      [item_name.trim(), code],
    );

    if (result.affectedRows === 0) {
      return res.status(404).render("error", {
        message: "الصنف غير موجود",
        error: {},
      });
    }

    res.redirect("/items?success=تم تحديث الصنف بنجاح");
  } catch (err) {
    ErrorHandler.handleError(res, err, "item-update");
  }
};

// POST /items/delete/:code - Delete item
exports.deleteItem = async (req, res) => {
  try {
    const { code } = req.params;

    // Check if item is used in invoice details
    const [sales] = await db.execute(
      "SELECT COUNT(*) as count FROM invoice_details ii JOIN items it ON ii.item_id = it.id WHERE it.item_code = ?",
      [code],
    );

    if (sales[0].count > 0) {
      return res.redirect(
        "/items?error=لا يمكن حذف الصنف لأنه مستخدم في فواتير",
      );
    }

    // Delete item
    const [result] = await db.execute("DELETE FROM items WHERE item_code = ?", [
      code,
    ]);

    if (result.affectedRows === 0) {
      return res.redirect("/items?error=الصنف غير موجود");
    }

    res.redirect("/items?success=تم حذف الصنف بنجاح");
  } catch (err) {
    ErrorHandler.logError(err, "item-delete");
    res.redirect(
      "/items?error=" +
        encodeURIComponent(ErrorHandler.getErrorMessage(err, "item-delete")),
    );
  }
};
