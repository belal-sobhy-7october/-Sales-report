const db = require("../config/db");

/**
 * Sales Details CRUD Controller
 */

// GET /sales/add - Show add sales details form
exports.showAddSalesForm = async (req, res) => {
  try {
    // Get all invoices for dropdown
    const [invoices] = await db.execute(
      "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC"
    );

    // Get all items for dropdown
    const [items] = await db.execute(
      "SELECT item_code, item_name FROM items ORDER BY item_code ASC"
    );

    res.render("sales/add", {
      invoices: invoices || [],
      items: items || [],
      currentDate: new Date().toLocaleDateString("ar-EG"),
      formData: {},
      errors: []
    });
  } catch (err) {
    console.error("Show add sales form error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب البيانات",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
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
        "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC"
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC"
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors
      });
    }

    // Check if invoice exists
    const [invoiceCheck] = await db.execute(
      "SELECT id FROM invoices WHERE invoice_num = ?",
      [invoice_num.trim()]
    );

    if (!invoiceCheck || invoiceCheck.length === 0) {
      errors.push("رقم الفاتورة غير موجود");
      const [invoices] = await db.execute(
        "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC"
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC"
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors
      });
    }

    // Check if item exists
    const [itemCheck] = await db.execute(
      "SELECT id FROM items WHERE item_code = ?",
      [item_code.trim()]
    );

    if (!itemCheck || itemCheck.length === 0) {
      errors.push("رمز الصنف غير موجود");
      const [invoices] = await db.execute(
        "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC"
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC"
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors
      });
    }

    // Check if this item already exists in this invoice
    const [existing] = await db.execute(
      "SELECT id FROM sales_details WHERE invoice_num = ? AND item_code = ?",
      [invoice_num.trim(), item_code.trim()]
    );

    if (existing && existing.length > 0) {
      errors.push("هذا الصنف موجود بالفعل في هذه الفاتورة");
      const [invoices] = await db.execute(
        "SELECT invoice_num, customer_name FROM invoices ORDER BY invoice_num DESC"
      );
      const [items] = await db.execute(
        "SELECT item_code, item_name FROM items ORDER BY item_code ASC"
      );

      return res.render("sales/add", {
        invoices: invoices || [],
        items: items || [],
        currentDate: new Date().toLocaleDateString("ar-EG"),
        formData: { invoice_num, item_code, quantity, unit_price },
        errors: errors
      });
    }

    // Insert sales details
    await db.execute(
      "INSERT INTO sales_details (invoice_num, item_code, quantity, unit_price) VALUES (?, ?, ?, ?)",
      [invoice_num.trim(), item_code.trim(), parseInt(quantity), parseFloat(unit_price)]
    );

    // Update invoice total
    await db.execute(
      `UPDATE invoices i SET total_value = (
        SELECT COALESCE(SUM(sd.total_price), 0) 
        FROM sales_details sd 
        WHERE sd.invoice_num = i.invoice_num
      ) WHERE i.invoice_num = ?`,
      [invoice_num.trim()]
    );

    res.redirect(`/sales/invoice/${invoice_num.trim()}?success=تم إضافة الصنف للفاتورة بنجاح`);
  } catch (err) {
    console.error("Add sales details error:", err);
    res.status(500).render("error", {
      message: "خطأ في إضافة صنف للفاتورة",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// GET /sales/invoice/:num - Show invoice sales details
exports.getInvoiceSalesDetails = async (req, res) => {
  try {
    const { num } = req.params;

    // Get invoice info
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

    // Get sales details
    const [salesData] = await db.execute(
      `SELECT sd.*, i.item_name 
       FROM sales_details sd 
       JOIN items i ON sd.item_code = i.item_code 
       WHERE sd.invoice_num = ? 
       ORDER BY sd.item_code`,
      [num]
    );

    const invoice = invoiceData[0];
    const items = salesData || [];

    // Calculate total
    const total = items.reduce(
      (sum, item) => sum + (parseFloat(item.total_price) || 0),
      0
    );

    res.render("sales/invoice-details", {
      invoice: invoice,
      items: items,
      total: total,
      currentDate: new Date().toLocaleDateString("ar-EG")
    });
  } catch (err) {
    console.error("Get invoice sales details error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب تفاصيل الفاتورة",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};

// POST /sales/delete/:id - Delete sales detail
exports.deleteSalesDetail = async (req, res) => {
  try {
    const { id } = req.params;

    // Get invoice_num before deletion
    const [detailData] = await db.execute(
      "SELECT invoice_num FROM sales_details WHERE id = ?",
      [id]
    );

    if (!detailData || detailData.length === 0) {
      return res.redirect("/sales?error=تفاصيل البيع غير موجودة");
    }

    const invoice_num = detailData[0].invoice_num;

    // Delete sales detail
    const [result] = await db.execute(
      "DELETE FROM sales_details WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.redirect(`/sales/invoice/${invoice_num}?error=تفاصيل البيع غير موجودة`);
    }

    // Update invoice total
    await db.execute(
      `UPDATE invoices i SET total_value = (
        SELECT COALESCE(SUM(sd.total_price), 0) 
        FROM sales_details sd 
        WHERE sd.invoice_num = i.invoice_num
      ) WHERE i.invoice_num = ?`,
      [invoice_num]
    );

    res.redirect(`/sales/invoice/${invoice_num}?success=تم حذف الصنف من الفاتورة بنجاح`);
  } catch (err) {
    console.error("Delete sales detail error:", err);
    res.redirect("/sales?error=خطأ في حذف الصنف من الفاتورة");
  }
};

// GET /sales - Show all sales (latest)
exports.getAllSales = async (req, res) => {
  try {
    const [sales] = await db.execute(
      `SELECT sd.*, i.item_name, inv.customer_name 
       FROM sales_details sd 
       JOIN items i ON sd.item_code = i.item_code 
       JOIN invoices inv ON sd.invoice_num = inv.invoice_num 
       ORDER BY sd.created_at DESC 
       LIMIT 50`
    );
    
    res.render("sales/list", {
      sales: sales || [],
      currentDate: new Date().toLocaleDateString("ar-EG")
    });
  } catch (err) {
    console.error("Get sales error:", err);
    res.status(500).render("error", {
      message: "خطأ في جلب قائمة المبيعات",
      error: process.env.NODE_ENV === "development" ? err : {}
    });
  }
};
