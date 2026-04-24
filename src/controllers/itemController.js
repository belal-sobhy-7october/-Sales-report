const db = require("../config/db");

/**
 * Items CRUD Controller
 */

// GET /items - Show all items
exports.getAllItems = async (req, res) => {
  try {
    const [items] = await db.execute(
      "SELECT * FROM items ORDER BY item_code ASC"
    );
    
    res.render("items/list", {
      items: items || [],
      currentDate: new Date().toLocaleDateString("ar-EG")
    });
  } catch (err) {
    console.error("Get items error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب قائمة الأصناف",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// GET /items/add - Show add item form
exports.showAddItemForm = (req, res) => {
  res.render("items/add", {
    currentDate: new Date().toLocaleDateString("ar-EG"),
    formData: {},
    errors: []
  });
};

// POST /items/add - Add new item
exports.addItem = async (req, res) => {
  try {
    const { item_code, item_name } = req.body;
    const errors = [];

    // Validation
    if (!item_code || item_code.trim() === "") {
      errors.push("رمز الصنف مطلوب");
    }
    if (!item_name || item_name.trim() === "") {
      errors.push("اسم الصنف مطلوب");
    }

    if (errors.length > 0) {
      return res.render("items/add", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { item_code, item_name },
        errors: errors
      });
    }

    // Check if item code already exists
    const [existing] = await db.execute(
      "SELECT id FROM items WHERE item_code = ?",
      [item_code.trim()]
    );

    if (existing && existing.length > 0) {
      errors.push("رمز الصنف موجود بالفعل");
      return res.render("items/add", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { item_code, item_name },
        errors: errors
      });
    }

    // Insert item
    await db.execute(
      "INSERT INTO items (item_code, item_name) VALUES (?, ?)",
      [item_code.trim(), item_name.trim()]
    );

    res.redirect("/items?success=تم إضافة الصنف بنجاح");
  } catch (err) {
    console.error("Add item error:", err);
    res.status(500).render("error", {
      message: "خطأ في إضافة الصنف",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// GET /items/edit/:code - Show edit item form
exports.showEditItemForm = async (req, res) => {
  try {
    const { code } = req.params;

    const [items] = await db.execute(
      "SELECT * FROM items WHERE item_code = ?",
      [code]
    );

    if (!items || items.length === 0) {
      return res.status(404).render("error", {
        message: "الصنف غير موجود",
        error: {}
      });
    }

    res.render("items/edit", {
      item: items[0],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      errors: []
    });
  } catch (err) {
    console.error("Show edit item error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب بيانات الصنف",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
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
        [code]
      );
      return res.render("items/edit", {
        item: items[0],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        errors: errors
      });
    }

    // Update item
    const [result] = await db.execute(
      "UPDATE items SET item_name = ? WHERE item_code = ?",
      [item_name.trim(), code]
    );

    if (result.affectedRows === 0) {
      return res.status(404).render("error", {
        message: "الصنف غير موجود",
        error: {}
      });
    }

    res.redirect("/items?success=تم تحديث الصنف بنجاح");
  } catch (err) {
    console.error("Update item error:", err);
    res.status(500).render("error", {
      message: "خطأ في تحديث الصنف",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// POST /items/delete/:code - Delete item
exports.deleteItem = async (req, res) => {
  try {
    const { code } = req.params;

    // Check if item is used in sales details
    const [sales] = await db.execute(
      "SELECT COUNT(*) as count FROM sales_details WHERE item_code = ?",
      [code]
    );

    if (sales[0].count > 0) {
      return res.redirect("/items?error=لا يمكن حذف الصنف لأنه مستخدم في فواتير");
    }

    // Delete item
    const [result] = await db.execute(
      "DELETE FROM items WHERE item_code = ?",
      [code]
    );

    if (result.affectedRows === 0) {
      return res.redirect("/items?error=الصنف غير موجود");
    }

    res.redirect("/items?success=تم حذف الصنف بنجاح");
  } catch (err) {
    console.error("Delete item error:", err);
    res.redirect("/items?error=خطأ في حذف الصنف");
  }
};
