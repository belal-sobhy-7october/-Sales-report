const db = require("../config/db");
const ErrorHandler = require("../utils/errorHandler");

class InvoiceService {
  // Generate next sequential invoice number
  async getNextInvoiceNumber() {
    try {
      const [result] = await db.execute(
        "SELECT MAX(id) as lastId FROM invoices",
      );
      const nextId = (result[0].lastId || 0) + 1;
      return `INV-${String(nextId).padStart(3, "0")}`;
    } catch (err) {
      ErrorHandler.logError(err, "invoice-service-get-next-number");
      throw new Error(
        "لا يمكن إنشاء رقم فاتورة جديد. يرجى التحقق من قاعدة البيانات.",
      );
    }
  }

  // Search existing customers for lookup
  async searchCustomers(query) {
    try {
      const [rows] = await db.execute(
        "SELECT DISTINCT customer_name FROM invoices WHERE customer_name LIKE ? LIMIT 10",
        [`%${query}%`],
      );
      return rows.map((r) => r.customer_name);
    } catch (err) {
      ErrorHandler.logError(err, "invoice-service-search-customers");
      throw new Error(
        "لا يمكن البحث عن العملاء. يرجى التحقق من قاعدة البيانات.",
      );
    }
  }

  async createInvoice(data) {
    const { invoice_number, invoice_date, customer_name, total_amount } = data;

    try {
      // Use Prepared Statements (execute)
      const [result] = await db.execute(
        "INSERT INTO invoices (invoice_number, invoice_date, customer_name, total_amount) VALUES (?, ?, ?, ?)",
        [invoice_number, invoice_date, customer_name, total_amount],
      );
      return result.insertId;
    } catch (err) {
      ErrorHandler.logError(err, "invoice-service-create");
      throw new Error(
        "لا يمكن إنشاء الفاتورة. يرجى التحقق من البيانات والمحاولة مرة أخرى.",
      );
    }
  }
}

module.exports = new InvoiceService();
