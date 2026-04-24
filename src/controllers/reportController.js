const db = require("../config/db");

/**
 * Validation function for date format
 */
const isValidDate = (dateString) => {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateString)) return false;
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
};

/**
 * Sales Invoices Report By Period
 * GET /reports/sales-period
 */
exports.getSalesReportByPeriod = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    let invoices = [];
    let totalValue = 0;
    let message = null;

    // Show form on initial load
    if (!from || !to) {
      return res.render("sales-period", {
        invoices: [],
        totalValue: 0,
        filters: { from: "", to: "" },
        message: null,
        currentDate: new Date().toLocaleDateString("en-GB"),
      });
    }

    // Validate dates
    if (!isValidDate(from) || !isValidDate(to)) {
      return res.render("sales-period", {
        invoices: [],
        totalValue: 0,
        filters: { from, to },
        message: "صيغة التاريخ غير صحيحة. يرجى استخدام صيغة YYYY-MM-DD",
        currentDate: new Date().toLocaleDateString("en-GB"),
      });
    }

    // Validate date range
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (fromDate > toDate) {
      return res.render("sales-period", {
        invoices: [],
        totalValue: 0,
        filters: { from, to },
        message: "تاريخ البداية يجب أن يكون أقل من تاريخ النهاية",
        currentDate: new Date().toLocaleDateString("en-GB"),
      });
    }

    // Fetch invoices with ORDER BY for newest first
    const [rows] = await db.execute(
      `SELECT i.invoice_num, i.date, c.customer_name, i.total_value
       FROM invoices i
       LEFT JOIN customers c ON i.customer_id = c.id
       WHERE DATE(i.date) BETWEEN ? AND ?
       ORDER BY i.date DESC`,
      [from, to],
    );

    // Calculate total
    if (rows && rows.length > 0) {
      totalValue = rows.reduce(
        (sum, inv) => sum + (parseFloat(inv.total_value) || 0),
        0,
      );
    }

    res.render("sales-period", {
      invoices: rows || [],
      totalValue: totalValue,
      filters: { from, to },
      message: rows.length === 0 ? "لا توجد فواتير لهذه الفترة" : null,
      currentDate: new Date().toLocaleDateString("en-GB"),
    });
  } catch (err) {
    console.error("Sales Period Report Error:", err);
    return res.status(500).render("error", {
      message: "خطأ في جلب تقرير المبيعات بالفترة",
      error: process.env.NODE_ENV === "development" ? err : {},
    });
  }
};

/**
 * Items Sales Summary Report
 * GET /reports/items-summary
 */
exports.getItemsSummary = async (req, res, next) => {
  try {
    const query = `
      SELECT
        it.item_code,
        it.item_name,
        SUM(ii.quantity) AS total_qty,
        SUM(ii.total_price) AS total_value
      FROM invoice_items ii
      JOIN items it ON ii.item_id = it.id
      GROUP BY it.item_code, it.item_name
      ORDER BY total_value DESC
    `;

    const [rows] = await db.execute(query);

    let totalQty = 0;
    let totalValue = 0;

    if (rows && rows.length > 0) {
      totalQty = rows.reduce(
        (sum, item) => sum + (parseInt(item.total_qty) || 0),
        0,
      );
      totalValue = rows.reduce(
        (sum, item) => sum + (parseFloat(item.total_value) || 0),
        0,
      );
    }

    res.render("items-summary", {
      items: rows || [],
      totalQty: totalQty,
      totalValue: totalValue,
      currentDate: new Date().toLocaleDateString("en-GB"),
    });
  } catch (err) {
    console.error("Items Summary Report Error:", err);
    return res.status(500).render("error", {
      message: "خطأ في جلب تقرير إجماليات الأصناف",
      error: process.env.NODE_ENV === "development" ? err : {},
    });
  }
};

/**
 * Single Invoice Details Report
 * GET /reports/invoice/:id
 */
exports.getInvoiceDetails = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate invoice ID exists
    if (!id || id.trim() === "") {
      return res.status(400).render("error", {
        message: "رقم الفاتورة غير صحيح",
        error: {},
      });
    }

    // Fetch invoice header
    const [invoiceData] = await db.execute(
      `SELECT i.*, c.customer_name 
       FROM invoices i 
       LEFT JOIN customers c ON i.customer_id = c.id 
       WHERE i.invoice_num = ?`,
      [id],
    );

    if (!invoiceData || invoiceData.length === 0) {
      return res.status(404).render("error", {
        message: `الفاتورة برقم ${id} غير موجودة`,
        error: {},
      });
    }

    const invoiceHeader = invoiceData[0];

    // Fetch invoice items
    const [itemsData] = await db.execute(
      `SELECT it.item_code, it.item_name, ii.quantity, ii.unit_price, ii.total_price 
       FROM invoice_items ii 
       JOIN items it ON ii.item_id = it.id 
       WHERE ii.invoice_id = (SELECT id FROM invoices WHERE invoice_num = ?) 
       ORDER BY it.item_code`,
      [id],
    );

    const items = itemsData || [];

    // Calculate totals
    const grandTotal = items.reduce(
      (sum, item) => sum + (parseFloat(item.total_price) || 0),
      0,
    );

    res.render("invoice-details", {
      invoice: invoiceHeader,
      items: items,
      grandTotal: grandTotal,
      currentDate: new Date().toLocaleDateString("en-GB"),
      printDate: new Date().toLocaleString("ar-EG"),
    });
  } catch (err) {
    console.error("Invoice Details Error:", err);
    return res.status(500).render("error", {
      message: "خطأ في جلب تفاصيل الفاتورة",
      error: process.env.NODE_ENV === "development" ? err : {},
    });
  }
};
