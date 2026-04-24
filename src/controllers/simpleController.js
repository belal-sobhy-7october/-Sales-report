const db = require("../config/db");

/**
 * Simple Data Entry Controller - 3 Forms Only
 */

// GET /add-item - Show add item form
exports.showAddItemForm = (req, res) => {
  res.render("simple/add-item", {
    currentDate: new Date().toLocaleDateString("ar-EG"),
    formData: {},
    errors: [],
    success: req.query.success || null,
  });
};

// POST /add-item - Add new item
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
      return res.render("simple/add-item", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { item_code, item_name },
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
      return res.render("simple/add-item", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { item_code, item_name },
        errors: errors,
      });
    }

    // Insert item
    await db.execute("INSERT INTO items (item_code, item_name) VALUES (?, ?)", [
      item_code.trim(),
      item_name.trim(),
    ]);

    res.redirect("/data/add-item?success=تم إضافة الصنف بنجاح");
  } catch (err) {
    console.error("Add item error:", err);
    res.render("simple/add-item", {
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: req.body,
      errors: ["خطأ في إضافة الصنف"],
    });
  }
};

// GET /add-invoice - Show add invoice form
exports.showAddInvoiceForm = (req, res) => {
  res.render("simple/add-invoice", {
    currentDate: new Date().toLocaleDateString("ar-EG"),
    formData: {},
    errors: [],
    success: req.query.success || null,
  });
};

// POST /add-invoice - Add new invoice
exports.addInvoice = async (req, res) => {
  try {
    const { invoice_num, date, customer_name } = req.body;
    const errors = [];

    // Validation
    if (!invoice_num || invoice_num.trim() === "") {
      errors.push("رقم الفاتورة مطلوب");
    }
    if (!date || date.trim() === "") {
      errors.push("التاريخ مطلوب");
    }
    if (!customer_name || customer_name.trim() === "") {
      errors.push("اسم العميل مطلوب");
    }

    if (errors.length > 0) {
      return res.render("simple/add-invoice", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, date, customer_name },
        errors: errors,
      });
    }

    // Check if invoice number already exists
    const [existing] = await db.execute(
      "SELECT id FROM invoices WHERE invoice_num = ?",
      [invoice_num.trim()],
    );

    if (existing && existing.length > 0) {
      errors.push("رقم الفاتورة موجود بالفعل");
      return res.render("simple/add-invoice", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, date, customer_name },
        errors: errors,
      });
    }

    // Insert invoice
    await db.execute(
      "INSERT INTO invoices (invoice_num, date, customer_name) VALUES (?, ?, ?)",
      [invoice_num.trim(), date, customer_name.trim()],
    );

    res.redirect("/data/add-invoice?success=تم إضافة الفاتورة بنجاح");
  } catch (err) {
    console.error("Add invoice error:", err);
    res.render("simple/add-invoice", {
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: req.body,
      errors: ["خطأ في إضافة الفاتورة"],
    });
  }
};

// GET /add-invoice-details - Show add invoice details form
exports.showAddInvoiceDetailsForm = async (req, res) => {
  try {
    // Get all invoices for dropdown
    const [invoices] = await db.execute(
      "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC",
    );

    // Get all items for dropdown
    const [items] = await db.execute(
      "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
    );

    res.render("simple/add-invoice-details", {
      invoices: invoices || [],
      items: items || [],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: {},
      errors: [],
      success: req.query.success || null,
    });
  } catch (err) {
    console.error("Show add invoice details form error:", err);
    res.render("simple/add-invoice-details", {
      invoices: [],
      items: [],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: {},
      errors: ["خطأ في جلب البيانات"],
    });
  }
};

// POST /add-invoice-details - Add invoice details
exports.addInvoiceDetails = async (req, res) => {
  try {
    const { invoice_num, item_code, quantity, unit_price } = req.body;
    const errors = [];

    // Validation
    if (!invoice_num || invoice_num.trim() === "") {
      errors.push("رقم الفاتورة مطلوب");
    }
    if (!item_code || item_code.trim() === "") {
      errors.push("رمز الصنف مطلوب");
    }
    if (!quantity || quantity <= 0) {
      errors.push("الكمية مطلوبة ويجب أن تكون أكبر من صفر");
    }
    if (!unit_price || unit_price <= 0) {
      errors.push("السعر مطلوب ويجب أن يكون أكبر من صفر");
    }

    if (errors.length > 0) {
      // Get dropdown data again
      const [invoices] = await db.execute(
        "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC",
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
      );

      return res.render("simple/add-invoice-details", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors,
      });
    }

    // Check if invoice exists
    const [invoiceCheck] = await db.execute(
      "SELECT id FROM invoices WHERE invoice_num = ?",
      [invoice_num.trim()],
    );

    if (!invoiceCheck || invoiceCheck.length === 0) {
      errors.push("رقم الفاتورة غير موجود");
      const [invoices] = await db.execute(
        "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC",
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
      );

      return res.render("simple/add-invoice-details", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors,
      });
    }

    // Check if item exists
    const [itemCheck] = await db.execute(
      "SELECT id FROM items WHERE item_code = ?",
      [item_code.trim()],
    );

    if (!itemCheck || itemCheck.length === 0) {
      errors.push("رمز الصنف غير موجود");
      const [invoices] = await db.execute(
        "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC",
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
      );

      return res.render("simple/add-invoice-details", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors,
      });
    }

    // Insert sales details
    await db.execute(
      "INSERT INTO sales_details (invoice_num, item_code, quantity, unit_price) VALUES (?, ?, ?, ?)",
      [
        invoice_num.trim(),
        item_code.trim(),
        parseInt(quantity),
        parseFloat(unit_price),
      ],
    );

    // Update invoice total
    await db.execute(
      `UPDATE invoices i SET total_value = (
        SELECT COALESCE(SUM(sd.total_price), 0) 
        FROM sales_details sd 
        WHERE sd.invoice_num = i.invoice_num
      ) WHERE i.invoice_num = ?`,
      [invoice_num.trim()],
    );

    res.redirect(
      "/data/add-invoice-details?success=تم إضافة الصنف للفاتورة بنجاح",
    );
  } catch (err) {
    console.error("Add invoice details error:", err);
    res.render("simple/add-invoice-details", {
      invoices: [],
      items: [],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: req.body,
      errors: ["خطأ في إضافة الصنف للفاتورة"],
    });
  }
};
