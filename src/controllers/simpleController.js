const db = require("../config/db");
const invoiceService = require("../services/invoiceService");
const { isTripleName } = require("../../validators");
const ErrorHandler = require("../utils/errorHandler");

/**
 * Simple Data Entry Controller - 3 Forms Only
 */

// GET /add-item - Show add item form
exports.showAddItemForm = (req, res) => {
  res.render("simple/add-item", {
    currentDate: new Date().toLocaleDateString("ar-EG"),
    formData: { item_date: new Date().toISOString().split("T")[0] },
    errors: [],
    success: req.query.success || null,
  });
};

// POST /add-item - Add new item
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
      return res.render("simple/add-item", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { item_code, item_name, item_date },
        errors: errors,
        success: null,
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
        formData: { item_code, item_name, item_date },
        errors: errors,
        success: null,
      });
    }

    // Insert item
    await db.execute(
      "INSERT INTO items (item_code, item_name, created_at) VALUES (?, ?, ?)",
      [item_code.trim(), item_name.trim(), item_date],
    );

    res.redirect("/data/add-item?success=تم إضافة الصنف بنجاح");
  } catch (err) {
    ErrorHandler.logError(err, "simple-item-add");
    res.render("simple/add-item", {
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: { item_date: new Date().toISOString().split("T")[0] },
      errors: [ErrorHandler.getErrorMessage(err, "simple-item-add")],
      success: null,
    });
  }
};

// GET /add-invoice - Show add invoice form
exports.showAddInvoiceForm = async (req, res) => {
  try {
    const nextNumber = await invoiceService.getNextInvoiceNumber();
    res.render("simple/add-invoice", {
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: {
        invoice_num: nextNumber,
        date: new Date().toISOString().split("T")[0],
      },
      errors: [],
      lastSuggestion: nextNumber,
      success: req.query.success || null,
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "simple-invoice-form");
  }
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
    } else if (!isTripleName(customer_name)) {
      errors.push(
        "عفواً، يجب إدخال اسم العميل ثلاثياً على الأقل لضمان دقة البيانات",
      );
    }

    if (errors.length > 0) {
      const nextNumber = await invoiceService.getNextInvoiceNumber();
      return res.render("simple/add-invoice", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, date, customer_name },
        lastSuggestion: nextNumber,
        errors: errors,
        success: null,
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
        formData: {
          invoice_num,
          date,
          customer_name,
          lastSuggestion: null,
        },
        errors: errors,
        success: null,
      });
    }

    // Insert invoice directly
    await db.execute(
      "INSERT INTO invoices (invoice_num, date, customer_name, total_amount) VALUES (?, ?, ?, 0)",
      [invoice_num.trim(), date, customer_name.trim()],
    );

    res.redirect("/data/add-invoice?success=تم إضافة الفاتورة بنجاح");
  } catch (err) {
    ErrorHandler.logError(err, "simple-invoice-add");
    res.render("simple/add-invoice", {
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: req.body,
      lastSuggestion: await invoiceService.getNextInvoiceNumber(),
      errors: [ErrorHandler.getErrorMessage(err, "simple-invoice-add")],
      success: null,
    });
  }
};

// GET /add-invoice-details - Show add invoice details form
exports.showAddInvoiceDetailsForm = async (req, res) => {
  try {
    // Get all invoices for dropdown
    const [invoices] = await db.execute(
      "SELECT id, invoice_number as invoice_num, customer_name FROM invoices ORDER BY invoice_number DESC",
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
    ErrorHandler.handleError(res, err, "simple-invoice-details-form");
  }
};

// POST /add-invoice-details - Add invoice details
exports.addInvoiceDetails = async (req, res) => {
  try {
    const { invoice_id, item_code, quantity, unit_price } = req.body;
    const errors = [];

    // Validation
    if (!invoice_id) {
      errors.push("يرجى اختيار الفاتورة");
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

    // Get dropdown data for re-rendering if needed
    const [invoices] = await db.execute(
      "SELECT id, invoice_number as invoice_num, customer_name FROM invoices ORDER BY invoice_number DESC",
    );
    const [items] = await db.execute(
      "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
    );

    if (errors.length > 0) {
      return res.render("simple/add-invoice-details", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_id, item_code, quantity, unit_price },
        errors: errors,
        success: null,
      });
    }

    // Check if invoice exists
    const [invoiceCheck] = await db.execute(
      "SELECT id FROM invoices WHERE id = ?",
      [invoice_id],
    );

    if (!invoiceCheck || invoiceCheck.length === 0) {
      errors.push("الفاتورة المختارة غير موجودة");
      return res.render("simple/add-invoice-details", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_id, item_code, quantity, unit_price },
        errors: errors,
        success: null,
      });
    }

    // Check if item exists
    const [itemCheck] = await db.execute(
      "SELECT id FROM items WHERE item_code = ?",
      [item_code.trim()],
    );

    if (!itemCheck || itemCheck.length === 0) {
      errors.push("رمز الصنف غير موجود");
      return res.render("simple/add-invoice-details", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_id, item_code, quantity, unit_price },
        errors: errors,
        success: null,
      });
    }

    // Insert invoice details
    await db.execute(
      "INSERT INTO invoice_details (invoice_id, item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
      [invoice_id, itemCheck[0].id, parseInt(quantity), parseFloat(unit_price)],
    );

    // Update invoice total
    await db.execute(
      `UPDATE invoices SET total_amount = (
        SELECT COALESCE(SUM(ii.quantity * ii.unit_price), 0) 
        FROM invoice_details ii 
        WHERE ii.invoice_id = invoices.id
      ) WHERE id = ?`,
      [invoice_id],
    );

    res.redirect(
      "/data/add-invoice-details?success=تم إضافة الصنف للفاتورة بنجاح",
    );
  } catch (err) {
    ErrorHandler.logError(err, "simple-invoice-details-add");
    // Re-fetch data even on database crash
    const [invoices] = await db.execute(
      "SELECT invoice_number FROM invoices ORDER BY invoice_date DESC",
    );
    const [items] = await db.execute(
      "SELECT item_code, item_name FROM items ORDER BY item_code",
    );

    res.render("simple/add-invoice-details", {
      invoices: invoices || [],
      items: items || [],
      formData: {},
      errors: [ErrorHandler.getErrorMessage(err, "simple-invoice-details-add")],
      success: null,
    });
  }
};
