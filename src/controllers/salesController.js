const db = require("../config/db");
const ErrorHandler = require("../utils/errorHandler");

/**
 * Sales Details CRUD Controller
 */

// GET /sales/add - Show add sales details form
exports.showAddSalesForm = async (req, res) => {
  try {
    // Get all invoices for dropdown
    const [invoices] = await db.execute(
      "SELECT invoice_number as invoice_num, customer_name FROM invoices ORDER BY invoice_number DESC",
    );

    // Get all items for dropdown
    const [items] = await db.execute(
      "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
    );

    res.render("sales/add", {
      invoices: invoices || [],
      items: items || [],
      formData: {},
      errors: [],
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "sales-add-form");
  }
};

// POST /sales/add - Add sales details
exports.addSalesDetails = async (req, res) => {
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
        "SELECT invoice_number as invoice_num, customer_name FROM invoices ORDER BY invoice_number DESC",
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors,
      });
    }

    // Check if invoice exists
    const [invoiceCheck] = await db.execute(
      "SELECT id FROM invoices WHERE invoice_number = ?",
      [invoice_num.trim()],
    );

    if (!invoiceCheck || invoiceCheck.length === 0) {
      errors.push("رقم الفاتورة غير موجود");
      const [invoices] = await db.execute(
        "SELECT invoice_number as invoice_num, customer_name FROM invoices ORDER BY invoice_number DESC",
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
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
        "SELECT invoice_number as invoice_num, customer_name FROM invoices ORDER BY invoice_number DESC",
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors,
      });
    }

    // Check if this item already exists in this invoice
    const [existing] = await db.execute(
      "SELECT id FROM invoice_details ii JOIN items it ON ii.item_id = it.id WHERE ii.invoice_id = (SELECT id FROM invoices WHERE invoice_number = ?) AND it.item_code = ?",
      [invoice_num.trim(), item_code.trim()],
    );

    if (existing && existing.length > 0) {
      errors.push("هذا الصنف موجود بالفعل في هذه الفاتورة");
      const [invoices] = await db.execute(
        "SELECT invoice_number as invoice_num, customer_name FROM invoices ORDER BY invoice_number DESC",
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC",
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors,
      });
    }

    // Insert sales details
    await db.execute(
      "INSERT INTO invoice_details (invoice_id, item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
      [
        invoiceCheck[0].id,
        itemCheck[0].id,
        parseInt(quantity),
        parseFloat(unit_price),
      ],
    );

    // Update invoice total
    await db.execute(
      `UPDATE invoices SET total_amount = (
        SELECT COALESCE(SUM(ii.quantity * ii.unit_price), 0) 
        FROM invoice_details ii 
        WHERE ii.invoice_id = invoices.id
      ) WHERE invoice_number = ?`,
      [invoice_num.trim()],
    );

    res.redirect(
      `/sales/invoice/${invoice_num.trim()}?success=تم إضافة الصنف للفاتورة بنجاح`,
    );
  } catch (err) {
    ErrorHandler.handleError(res, err, "sales-add");
  }
};

// GET /sales/invoice/:num - Show invoice sales details
exports.getInvoiceSalesDetails = async (req, res) => {
  try {
    const { num } = req.params;

    // Get invoice info
    const [invoiceData] = await db.execute(
      "SELECT * FROM invoices WHERE invoice_number = ?",
      [num],
    );

    if (!invoiceData || invoiceData.length === 0) {
      return res.status(404).render("error", {
        message: "الفاتورة غير موجودة",
        error: {},
      });
    }

    // Get sales details
    const [salesData] = await db.execute(
      `SELECT it.item_code, it.item_name, ii.quantity, ii.unit_price, (ii.quantity * ii.unit_price) as total_price
       FROM invoice_details ii 
       JOIN items it ON ii.item_id = it.id 
       WHERE ii.invoice_id = (SELECT id FROM invoices WHERE invoice_number = ?) 
       ORDER BY it.item_code`,
      [num],
    );

    const invoice = invoiceData[0];
    const items = salesData || [];

    // Calculate total
    const total = items.reduce(
      (sum, item) => sum + (parseFloat(item.quantity * item.unit_price) || 0),
      0,
    );

    res.render("sales/invoice-details", {
      invoice: invoice,
      items: items,
      total: total,
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "sales-details");
  }
};

// POST /sales/delete/:id - Delete sales detail
exports.deleteSalesDetail = async (req, res) => {
  try {
    const { id } = req.params;

    // Get invoice_number before deletion
    const [detailData] = await db.execute(
      `SELECT i.invoice_number 
       FROM invoice_details id 
       JOIN invoices i ON id.invoice_id = i.id 
       WHERE id.id = ?`,
      [id],
    );

    if (!detailData || detailData.length === 0) {
      return res.redirect("/sales?error=تفاصيل البيع غير موجودة");
    }

    const invoice_number = detailData[0].invoice_number;

    // Delete sales detail
    const [result] = await db.execute(
      "DELETE FROM invoice_details WHERE id = ?",
      [id],
    );

    if (result.affectedRows === 0) {
      return res.redirect(
        `/sales/invoice/${invoice_num}?error=تفاصيل البيع غير موجودة`,
      );
    }

    // Update invoice total
    await db.execute(
      `UPDATE invoices SET total_amount = (
        SELECT COALESCE(SUM(ii.quantity * ii.unit_price), 0) 
        FROM invoice_details ii 
        WHERE ii.invoice_id = invoices.id
      ) WHERE invoice_number = ?`,
      [invoice_number],
    );

    res.redirect(
      `/sales/invoice/${invoice_number}?success=تم حذف الصنف من الفاتورة بنجاح`,
    );
  } catch (err) {
    ErrorHandler.logError(err, "sales-delete");
    res.redirect(
      "/sales?error=" +
        encodeURIComponent(ErrorHandler.getErrorMessage(err, "sales-delete")),
    );
  }
};

// GET /sales - Show all sales (latest)
exports.getAllSales = async (req, res) => {
  try {
    const [sales] = await db.execute(
      `SELECT it.item_code, it.item_name, ii.quantity, ii.unit_price, (ii.quantity * ii.unit_price) as total_price, i.customer_name, i.invoice_number
       FROM invoice_details ii 
       JOIN items it ON ii.item_id = it.id 
       JOIN invoices i ON ii.invoice_id = i.id 
       ORDER BY i.invoice_date DESC 
       LIMIT 50`,
    );

    res.render("sales/list", {
      sales: sales || [],
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "sales-list");
  }
};
