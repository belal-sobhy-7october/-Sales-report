const express = require("express");
require("dotenv").config();

const app = express();

// View Engine Setup
app.set("view engine", "ejs");
app.set("views", "./views");

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));

// Database
const db = require("./src/config/db");

// Routes
const reportRoutes = require("./src/config/routes/reportRoutes");
const simpleRoutes = require("./src/config/routes/simpleRoutes");

app.use("/reports", reportRoutes);
app.use("/data", simpleRoutes);

// Home page
app.get("/", async (req, res) => {
  try {
    const currentDate = new Date().toLocaleDateString("ar-EG", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    // Get stats
    let stats = {
      totalInvoices: 0,
      totalRevenue: 0,
      totalItems: 0,
    };

    try {
      const [invoiceResult] = await db.execute(
        "SELECT COUNT(*) as count, SUM(total_value) as total FROM invoices",
      );
      if (invoiceResult && invoiceResult.length > 0) {
        stats.totalInvoices = invoiceResult[0].count || 0;
        stats.totalRevenue = parseFloat(invoiceResult[0].total) || 0;
      }

      const [itemsResult] = await db.execute(
        "SELECT COUNT(DISTINCT item_code) as count FROM sales_details",
      );
      if (itemsResult && itemsResult.length > 0) {
        stats.totalItems = itemsResult[0].count || 0;
      }
    } catch (err) {
      console.log("Stats fetch error (non-critical):", err.message);
    }

    res.render("index", {
      currentDate: currentDate,
      stats: stats,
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
      "SELECT invoice_num FROM invoices WHERE invoice_num LIKE ? LIMIT 1",
      [`%${query}%`],
    );

    if (result && result.length > 0) {
      return res.redirect(`/reports/invoice/${result[0].invoice_num}`);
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
  res.status(500).render("error", {
    message: "خطأ في الخادم - حدثت مشكلة غير متوقعة",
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
