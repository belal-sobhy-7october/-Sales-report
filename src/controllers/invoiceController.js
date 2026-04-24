const db = require("../config/db");

/**
 * Invoices CRUD Controller
 */

// GET /invoices - Show all invoices
exports.getAllInvoices = async (req, res) => {
  try {
    const [invoices] = await db.execute(
      "SELECT * FROM invoices ORDER BY date DESC, invoice_num DESC"
    );
    
    res.render("invoices/list", {
      invoices: invoices || [],
      currentDate: new Date().toLocaleDateString("ar-EG")
    });
  } catch (err) {
    console.error("Get invoices error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب قائمة الفواتير",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// GET /invoices/add - Show add invoice form
exports.showAddInvoiceForm = (req, res) => {
  res.render("invoices/add", {
    currentDate: new Date().toLocaleDateString("ar-EG"),
    formData: {},
    errors: []
  });
};

// POST /invoices/add - Add new invoice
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
      return res.render("invoices/add", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, date, customer_name },
        errors: errors
      });
    }

    // Check if invoice number already exists
    const [existing] = await db.execute(
      "SELECT id FROM invoices WHERE invoice_num = ?",
      [invoice_num.trim()]
    );

    if (existing && existing.length > 0) {
      errors.push("رقم الفاتورة موجود بالفعل");
      return res.render("invoices/add", {
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, date, customer_name },
        errors: errors
      });
    }

    // Insert invoice
    await db.execute(
      "INSERT INTO invoices (invoice_num, date, customer_name) VALUES (?, ?, ?)",
      [invoice_num.trim(), date, customer_name.trim()]
    );

    res.redirect("/invoices?success=تم إضافة الفاتورة بنجاح");
  } catch (err) {
    console.error("Add invoice error:", err);
    res.status(500).render("error", {
      message: "خطأ في إضافة الفاتورة",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// GET /invoices/edit/:num - Show edit invoice form
exports.showEditInvoiceForm = async (req, res) => {
  try {
    const { num } = req.params;

    const [invoices] = await db.execute(
      "SELECT * FROM invoices WHERE invoice_num = ?",
      [num]
    );

    if (!invoices || invoices.length === 0) {
      return res.status(404).render("error", {
        message: "الفاتورة غير موجودة",
        error: {}
      });
    }

    res.render("invoices/edit", {
      invoice: invoices[0],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      errors: []
    });
  } catch (err) {
    console.error("Show edit invoice error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب بيانات الفاتورة",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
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
        "SELECT * FROM invoices WHERE invoice_num = ?",
        [num]
      );
      return res.render("invoices/edit", {
        invoice: invoices[0],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        errors: errors
      });
    }

    // Update invoice
    const [result] = await db.execute(
      "UPDATE invoices SET date = ?, customer_name = ? WHERE invoice_num = ?",
      [date, customer_name.trim(), num]
    );

    if (result.affectedRows === 0) {
      return res.status(404).render("error", {
        message: "الفاتورة غير موجودة",
        error: {}
      });
    }

    res.redirect("/invoices?success=تم تحديث الفاتورة بنجاح");
  } catch (err) {
    console.error("Update invoice error:", err);
    res.status(500).render("error", {
      message: "خطأ في تحديث الفاتورة",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// POST /invoices/delete/:num - Delete invoice
exports.deleteInvoice = async (req, res) => {
  try {
    const { num } = req.params;

    // Delete invoice (cascade will delete sales details)
    const [result] = await db.execute(
      "DELETE FROM invoices WHERE invoice_num = ?",
      [num]
    );

    if (result.affectedRows === 0) {
      return res.redirect("/invoices?error=الفاتورة غير موجودة");
    }

    res.redirect("/invoices?success=تم حذف الفاتورة بنجاح");
  } catch (err) {
    console.error("Delete invoice error:", err);
    res.redirect("/invoices?error=خطأ في حذف الفاتورة");
  }
};

// GET /invoices/view/:num - View invoice details
exports.viewInvoice = async (req, res) => {
  try {
    const { num } = req.params;

    // Get invoice header
    const [invoiceData] = await db.execute(
      "SELECT * FROM invoices WHERE invoice_num = ?",
      [num]
    );

    if (!invoiceData || invoiceData.length === 0) {
      return res.status(404).render("error", {
        message: "الفاتورة غير موجودة",
        error: {}
      });
    }

    // Get invoice items
    const [itemsData] = await db.execute(
      `SELECT sd.*, i.item_name 
       FROM sales_details sd 
       JOIN items i ON sd.item_code = i.item_code 
       WHERE sd.invoice_num = ? 
       ORDER BY sd.item_code`,
      [num]
    );

    const invoice = invoiceData[0];
    const items = itemsData || [];

    // Calculate total
    const total = items.reduce(
      (sum, item) => sum + (parseFloat(item.total_price) || 0),
      0
    );

    res.render("invoices/view", {
      invoice: invoice,
      items: items,
      total: total,
      currentDate: new Date().toLocaleDateString("ar-EG")
    });
  } catch (err) {
    console.error("View invoice error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب تفاصيل الفاتورة",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};
