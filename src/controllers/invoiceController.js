const db = require("../config/db");
const invoiceService = require("../services/invoiceService");
const { isTripleName } = require("../../validators");
const ErrorHandler = require("../utils/errorHandler");

/**
 * Invoices CRUD Controller
 */

// GET /invoices - Show all invoices
exports.getAllInvoices = async (req, res) => {
  try {
    const [invoices] = await db.execute(
      "SELECT id, invoice_number as invoice_num, invoice_date as date, customer_name, total_amount FROM invoices ORDER BY invoice_date DESC, invoice_number DESC",
    );

    res.render("invoices/list", {
      invoices: invoices || [],
      success: req.query.success || null,
      error: req.query.error || null,
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "invoices-get");
  }
};

// GET /invoices/add - Show add invoice form
exports.showAddInvoiceForm = async (req, res) => {
  const nextNumber = await invoiceService.getNextInvoiceNumber();

  // Get items for dropdown
  const [items] = await db.execute(
    "SELECT * FROM items ORDER BY item_code ASC",
  );

  res.render("invoices/add", {
    formData: {
      invoice_number: nextNumber,
      invoice_date: new Date().toISOString().split("T")[0],
    },
    lastSuggestion: nextNumber,
    errors: [],
    items: items || [],
  });
};

// POST /invoices/add - Add new invoice
exports.addInvoice = async (req, res) => {
  try {
    const { invoice_date, customer_name } = req.body;
    // Extract items array from request body
    let items = req.body.items;

    console.log("Request body:", req.body);
    console.log("Items extracted:", items);

    // Handle case where items might be an object instead of array
    if (items && !Array.isArray(items)) {
      items = Object.values(items).filter((item) => item && item.item_id);
    }

    console.log("Items after processing:", items);

    // Calculate total from items
    let calculated_total = 0;
    if (items && Array.isArray(items)) {
      calculated_total = items.reduce((sum, item) => {
        const quantity = parseFloat(item.quantity) || 0;
        const unit_price = parseFloat(item.unit_price) || 0;
        return sum + quantity * unit_price;
      }, 0);
    }

    // توليد رقم الفاتورة تلقائياً لضمان عدم التكرار
    const invoice_number = await invoiceService.getNextInvoiceNumber();
    const errors = [];

    // Validation
    if (!invoice_date || invoice_date.trim() === "") {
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
      const [itemsList] = await db.execute(
        "SELECT id, item_code, item_name, base_price FROM items ORDER BY item_name",
      );
      return res.render("invoices/add", {
        formData: {
          invoice_number,
          invoice_date,
          customer_name,
          calculated_total,
        },
        items: itemsList || [],
        lastSuggestion: nextNumber,
        errors: errors,
      });
    }

    // تنسيق التاريخ بصيغة YYYY-MM-DD
    const formattedDate = new Date(invoice_date).toISOString().split("T")[0];

    try {
      // Create invoice header
      const invoiceId = await invoiceService.createInvoice({
        invoice_number: invoice_number,
        invoice_date: formattedDate,
        customer_name: customer_name.trim(),
        total_amount: parseFloat(calculated_total),
      });

      // Add invoice details
      if (items && Array.isArray(items)) {
        for (const item of items) {
          if (item.item_id && item.quantity && item.unit_price) {
            await db.execute(
              "INSERT INTO invoice_details (invoice_id, item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
              [invoiceId, item.item_id, item.quantity, item.unit_price],
            );
          }
        }
      }

      return res.redirect("/invoices?success=تم إضافة الفاتورة بنجاح");
    } catch (dbErr) {
      if (dbErr.code === "ER_DUP_ENTRY") {
        errors.push("خطأ: رقم الفاتورة هذا مكرر في النظام");
        const nextNumber = await invoiceService.getNextInvoiceNumber();
        const [itemsList] = await db.execute(
          "SELECT id, item_code, item_name, base_price FROM items ORDER BY item_name",
        );
        return res.render("invoices/add", {
          formData: {
            invoice_number: nextNumber,
            invoice_date,
            customer_name,
            total_amount: calculated_total,
          },
          items: itemsList || [],
          lastSuggestion: nextNumber,
          errors: errors,
        });
      }
      throw dbErr; // Let global handler catch it
    }
  } catch (err) {
    ErrorHandler.logError(err, "invoice-add");
    const [itemsList] = await db.execute(
      "SELECT id, item_code, item_name, base_price FROM items ORDER BY item_name",
    );
    return res.render("invoices/add", {
      formData: {
        ...req.body,
        invoice_number: await invoiceService.getNextInvoiceNumber(),
      },
      items: itemsList || [],
      lastSuggestion: await invoiceService.getNextInvoiceNumber(),
      errors: [ErrorHandler.getErrorMessage(err, "invoice-add")],
    });
  }
};

// GET /invoices/edit/:num - Show edit invoice form
exports.showEditInvoiceForm = async (req, res) => {
  try {
    const { num } = req.params;

    const [invoices] = await db.execute(
      "SELECT * FROM invoices ORDER BY invoice_date DESC, invoice_number DESC",
    );

    if (!invoices || invoices.length === 0) {
      return res.status(404).render("error", {
        message: "الفاتورة غير موجودة",
        error: {},
      });
    }

    res.render("invoices/edit", {
      invoice: invoices[0],
      errors: [],
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "invoice-edit-form");
  }
};

// POST /invoices/edit/:num - Update invoice
exports.updateInvoice = async (req, res) => {
  try {
    const { num } = req.params;
    const { date, customer_name } = req.body;
    const errors = [];

    // Validation
    if (!date || date.trim() === "") {
      errors.push("التاريخ مطلوب");
    }
    if (!customer_name || customer_name.trim() === "") {
      errors.push("اسم العميل مطلوب");
    }

    if (errors.length > 0) {
      const [invoices] = await db.execute(
        "SELECT * FROM invoices WHERE invoice_number = ?",
        [num],
      );
      return res.render("invoices/edit", {
        invoice: invoices[0],
        errors: errors,
      });
    }

    // Update invoice
    const [result] = await db.execute(
      "UPDATE invoices SET invoice_date = ?, customer_name = ? WHERE invoice_number = ?",
      [date, customer_name.trim(), num],
    );

    if (result.affectedRows === 0) {
      return res.status(404).render("error", {
        message: "الفاتورة غير موجودة",
        error: {},
      });
    }

    res.redirect("/invoices?success=تم تحديث الفاتورة بنجاح");
  } catch (err) {
    ErrorHandler.handleError(res, err, "invoice-update");
  }
};

// POST /invoices/delete/:num - Delete invoice
exports.deleteInvoice = async (req, res) => {
  try {
    const { num } = req.params;

    // Delete invoice (cascade will delete invoice details)
    const [result] = await db.execute(
      "DELETE FROM invoices WHERE invoice_number = ?",
      [num],
    );

    if (result.affectedRows === 0) {
      return res.redirect("/invoices?error=الفاتورة غير موجودة");
    }

    res.redirect("/invoices?success=تم حذف الفاتورة بنجاح");
  } catch (err) {
    ErrorHandler.logError(err, "invoice-delete");
    res.redirect(
      "/invoices?error=" +
        encodeURIComponent(ErrorHandler.getErrorMessage(err, "invoice-delete")),
    );
  }
};

// GET /invoices/view/:num - View invoice details
exports.viewInvoice = async (req, res) => {
  try {
    const { num } = req.params;

    // Check if invoice number already exists
    const [existing] = await db.execute(
      "SELECT id FROM invoices WHERE invoice_number = ?",
      [num],
    );

    if (!existing || existing.length === 0) {
      return res.status(404).render("error", {
        message: "الفاتورة غير موجودة",
        error: {},
      });
    }

    // Get invoice info
    const [invoiceData] = await db.execute(
      "SELECT * FROM invoices WHERE invoice_number = ?",
      [num],
    );

    // Get invoice items
    const [itemsData] = await db.execute(
      `SELECT it.item_code, it.item_name, ii.quantity, ii.unit_price, (ii.quantity * ii.unit_price) as total_price
       FROM invoice_details ii 
       JOIN items it ON ii.item_id = it.id 
       WHERE ii.invoice_id = (SELECT id FROM invoices WHERE invoice_number = ?) 
       ORDER BY it.item_code`,
      [num],
    );

    const invoice = invoiceData[0];
    const items = itemsData || [];

    // Calculate total
    const total = items.reduce(
      (sum, item) => sum + (parseFloat(item.total_price) || 0),
      0,
    );

    res.render("invoices/view", {
      invoice: invoice,
      items: items,
      total: total,
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "invoice-view");
  }
};
