const express = require("express");
const path = require("path");
require("dotenv").config();

const app = express();

// View Engine Setup
app.set("view engine", "ejs");
app.set("views", "./views");

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Middleware لتوحيد البيانات العامة في جميع القوالب
app.use((req, res, next) => {
  res.locals.currentDate = new Date().toLocaleDateString("ar-EG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  res.locals.dir = "rtl";
  res.locals.lang = "ar";
  next();
});

// Database
const db = require("./src/config/db");

// Routes
const reportRoutes = require("./src/config/routes/reportRoutes");
const simpleRoutes = require("./src/config/routes/simpleRoutes");
const invoiceRoutes = require("./src/config/routes/invoiceRoutes");
const itemRoutes = require("./src/config/routes/itemRoutes");
const salesRoutes = require("./src/config/routes/salesRoutes");

app.use("/reports", reportRoutes);
app.use("/data", simpleRoutes);
app.use("/invoices", invoiceRoutes);
app.use("/items", itemRoutes);
app.use("/sales", salesRoutes);

// Home page
app.get("/", async (req, res) => {
  try {
    // Get stats
    let stats = {
      totalInvoices: 0,
      totalRevenue: 0,
      totalItems: 0,
    };

    // جلب رقم آخر فاتورة لاقتراحها في البحث
    const [lastInvoice] = await db.execute(
      "SELECT invoice_number FROM invoices ORDER BY id DESC LIMIT 1",
    );
    const suggestion =
      lastInvoice.length > 0 ? lastInvoice[0].invoice_number : null;

    try {
      const [invoiceResult] = await db.execute(
        "SELECT COUNT(*) as count, SUM(total_amount) as total FROM invoices",
      );
      if (invoiceResult && invoiceResult.length > 0) {
        stats.totalInvoices = invoiceResult[0].count || 0;
        stats.totalRevenue = parseFloat(invoiceResult[0].total) || 0;
      }

      const [itemsResult] = await db.execute(
        "SELECT COUNT(DISTINCT item_code) as count FROM items",
      );
      if (itemsResult && itemsResult.length > 0) {
        stats.totalItems = itemsResult[0].count || 0;
      }
    } catch (err) {
      console.log("Stats fetch error (non-critical):", err.message);
    }

    res.render("index", {
      stats: stats,
      lastInvoiceSuggestion: suggestion,
    });
  } catch (err) {
    console.error("Home page error:", err);
    res.render("index", {
      currentDate: new Date().toLocaleString("ar-EG"),
      stats: { totalInvoices: 0, totalRevenue: 0, totalItems: 0 },
    });
  }
});

// Invoice search endpoint
app.get("/search-invoice", async (req, res) => {
  try {
    const { query } = req.query;

    if (!query || query.trim() === "") {
      return res.redirect("/");
    }

    const [result] = await db.execute(
      "SELECT invoice_number FROM invoices WHERE invoice_number LIKE ? LIMIT 1",
      [`%${query}%`],
    );

    if (result && result.length > 0) {
      return res.redirect(`/reports/invoice/${result[0].invoice_number}`);
    }

    res.render("invoice-not-found", {
      searchQuery: query,
    });
  } catch (err) {
    console.error("Search error:", err);
    res.render("invoice-not-found", {
      searchQuery: req.query.query || "",
    });
  }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  let userMessage = "خطأ في الخادم - حدثت مشكلة غير متوقعة";

  if (
    err.code === "ECONNREFUSED" ||
    err.code === "PROTOCOL_CONNECTION_LOST" ||
    err.code === "ENOTFOUND"
  ) {
    userMessage =
      "فشل الاتصال بقاعدة البيانات. يرجى التأكد من تشغيل خادم MySQL وصحة بيانات الاتصال في ملف .env.";
  } else if (err.name === "ValidationError") {
    userMessage =
      "البيانات المدخلة غير صحيحة أو ناقصة. يرجى مراجعة الحقول المطلوبة.";
  } else if (err.code === "ER_DUP_ENTRY") {
    userMessage = "هذا السجل موجود بالفعل في النظام (قيمة مكررة).";
  } else if (err.code === "ER_BAD_NULL_ERROR") {
    userMessage = `حدث خطأ: حقل إجباري مفقود في قاعدة البيانات. (تفاصيل: ${err.sqlMessage})`;
  } else if (err.code === "ER_ROW_IS_REFERENCED_2") {
    userMessage = "لا يمكن حذف هذا السجل لارتباطه ببيانات أخرى في النظام.";
  } else if (err.code === "ER_BAD_FIELD_ERROR") {
    userMessage = `خطأ في قواعد البيانات: أحد الحقول المطلوبة غير موجود في الجدول. (تفاصيل: ${err.sqlMessage})`;
  } else if (err.code === "ER_NO_SUCH_TABLE") {
    userMessage =
      "خطأ: الجدول الذي تحاول الوصول إليه غير موجود في قاعدة البيانات.";
  } else if (err.code === "ER_TRUNCATED_WRONG_VALUE") {
    userMessage = "خطأ في صيغة البيانات: يرجى التأكد من صحة التاريخ المدخل.";
  } else if (err.sqlMessage) {
    userMessage = `خطأ في قاعدة البيانات: ${err.sqlMessage}`;
  }

  // سيتم عرض زر "العودة للوحة التحكم" في قالب error.ejs باستخدام الرابط /

  res.status(500).render("error", {
    message: userMessage,
    error: process.env.NODE_ENV === "development" ? err : {},
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).render("404", { path: req.path });
});

// Start Server
const PORT = process.env.PORT || 1500;
app.listen(PORT, () => {
  console.log(`✓ Server running on port ${PORT}`);
});
