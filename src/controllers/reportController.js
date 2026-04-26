const db = require("../config/db");
const ErrorHandler = require("../utils/errorHandler");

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
    const { from, to, customer_name, min_amount, max_amount } = req.query;
    let invoices = [];
    let totalValue = 0;
    let message = null;

    // Show last 5 sales reports by default on initial load
    if (!from || !to) {
      const defaultQuery = `
        SELECT i.invoice_number as invoice_num, DATE(i.invoice_date) as date, i.customer_name, i.total_amount as total_amount
        FROM invoices i
        ORDER BY i.invoice_date DESC, i.invoice_number DESC
        LIMIT 5
      `;

      const [defaultRows] = await db.execute(defaultQuery);

      // Calculate total for default results
      let defaultTotalValue = 0;
      if (defaultRows && defaultRows.length > 0) {
        defaultTotalValue = defaultRows.reduce(
          (sum, inv) => sum + (parseFloat(inv.total_amount) || 0),
          0,
        );
      }

      return res.render("sales-period", {
        invoices: defaultRows || [],
        totalValue: defaultTotalValue,
        filters: {
          from: "",
          to: "",
          customer_name: "",
          min_amount: "",
          max_amount: "",
        },
        currentDate: new Date().toLocaleDateString("ar-EG"),
        message: defaultRows.length === 0 ? "لا توجد فواتير حالياً" : null,
      });
    }

    // Validate dates
    if (!isValidDate(from) || !isValidDate(to)) {
      return res.render("sales-period", {
        invoices: [],
        totalValue: 0,
        filters: { from, to, customer_name, min_amount, max_amount },
        currentDate: new Date().toLocaleDateString("ar-EG"),
        message: "صيغة التاريخ غير صحيحة. يرجى استخدام صيغة YYYY-MM-DD",
      });
    }

    // Validate date range
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (fromDate > toDate) {
      return res.render("sales-period", {
        invoices: [],
        totalValue: 0,
        filters: { from, to, customer_name, min_amount, max_amount },
        currentDate: new Date().toLocaleDateString("ar-EG"),
        message: "تاريخ البداية يجب أن يكون أقل من تاريخ النهاية",
      });
    }

    // Dynamic SQL Query construction
    let query = `
      SELECT i.invoice_number as invoice_num, DATE(i.invoice_date) as date, i.customer_name, i.total_amount as total_amount
      FROM invoices i
      WHERE DATE(i.invoice_date) BETWEEN ? AND ?
    `;
    let params = [from, to];

    if (customer_name && customer_name.trim() !== "") {
      query += " AND i.customer_name LIKE ?";
      params.push(`%${customer_name.trim()}%`);
    }

    if (min_amount && min_amount !== "") {
      query += " AND i.total_amount >= ?";
      params.push(parseFloat(min_amount));
    }

    if (max_amount && max_amount !== "") {
      query += " AND i.total_amount <= ?";
      params.push(parseFloat(max_amount));
    }

    query += " ORDER BY i.invoice_date DESC, i.invoice_number DESC";

    const [rows] = await db.execute(query, params);

    // Calculate total
    if (rows && rows.length > 0) {
      totalValue = rows.reduce(
        (sum, inv) => sum + (parseFloat(inv.total_amount) || 0),
        0,
      );
    }

    res.render("sales-period", {
      invoices: rows || [],
      totalValue: totalValue,
      filters: { from, to, customer_name, min_amount, max_amount },
      currentDate: new Date().toLocaleDateString("ar-EG"),
      message: rows.length === 0 ? "لا توجد فواتير لهذه الفترة" : null,
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "report-sales-period");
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
        SUM(ii.quantity * ii.unit_price) AS total_amount
      FROM invoice_details ii
      JOIN items it ON ii.item_id = it.id
      GROUP BY it.item_code, it.item_name
      ORDER BY total_amount DESC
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
        (sum, item) => sum + (parseFloat(item.total_amount) || 0),
        0,
      );
    }

    res.render("items-summary", {
      items: rows || [],
      totalQty: totalQty,
      totalValue: totalValue,
      currentDate: new Date().toLocaleDateString("ar-EG"),
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "report-items-summary");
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
      `SELECT i.invoice_number as invoice_num, i.invoice_date as date, i.customer_name, i.total_amount as total_amount
       FROM invoices i 
       WHERE i.invoice_number = ?`,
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
      `SELECT it.item_code, it.item_name, ii.quantity, ii.unit_price, (ii.quantity * ii.unit_price) as total_price 
       FROM invoice_details ii 
       JOIN items it ON ii.item_id = it.id 
       WHERE ii.invoice_id = (SELECT id FROM invoices WHERE invoice_number = ?) 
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
      currentDate: new Date().toLocaleDateString("ar-EG"),
      printDate: new Date().toLocaleString("ar-EG"),
    });
  } catch (err) {
    ErrorHandler.handleError(res, err, "report-invoice-details");
  }
};
