const express = require("express");
const cors = require("cors");
require("dotenv").config();
const path = require("path");

const pool = require("./db");
const linkRoutes = require("./routes/links");

const app = express();
app.use(cors());
app.use(express.json());

// === Serve Frontend ===
app.use(express.static(path.join(__dirname, "frontend")));

// === Health Check ===
app.get("/healthz", (req, res) => {
  res.status(200).json({ ok: true, version: "1.0" });
});

// === API Routes ===
app.use("/api/links", linkRoutes);

// === Stats Page Route ===
// /code/:code → serves stats.html
app.get("/code/:code", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "stats.html"));
});

// === Redirect Route ===
// Visiting /:code → redirect to original URL
app.get("/:code", async (req, res) => {
  try {
    const { code } = req.params;

    const result = await pool.query(
      "SELECT target_url FROM links WHERE code = $1",
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).send("Short code not found");
    }

    const url = result.rows[0].target_url;

    // Increment clicks + update last_clicked
    await pool.query(
      "UPDATE links SET clicks = clicks + 1, last_clicked = NOW() WHERE code = $1",
      [code]
    );

    return res.redirect(302, url);
  } catch (err) {
    console.error("Redirect Error:", err);
    return res.status(500).send("Internal server error");
  }
});

// === Start Server ===
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
