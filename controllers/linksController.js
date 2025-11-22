const Pool = require("../db");

// Regular expression for validating custom codes
const CODE_RE = /^[A-Za-z0-9]{6,8}$/;

// Create Short Link
exports.createLink = async (req, res) => {
  try {
    const { target_url, custom_code } = req.body;

    // Validate URL ----------------------------------------------
    let urlObject;
    try {
      urlObject = new URL(target_url);
    } catch (err) {
      return res.status(400).json({ error: "Invalid URL format" });
    }

    // Determine final short code --------------------------------
    let code;
    if (custom_code) {
      if (!CODE_RE.test(custom_code)) {
        return res.status(400).json({
          error: "Custom code must match regex [A-Za-z0-9]{6,8}"
        });
      }
      code = custom_code;
    } else {
      // Auto-generate code
      code = Math.random().toString(36).substring(2, 8);
      if (!CODE_RE.test(code)) code = code.substring(0, 6);
    }

    // Try insert (catch duplicate code errors) -------------------
    const insertQuery = `
      INSERT INTO links (code, target_url)
      VALUES ($1, $2)
      RETURNING code, target_url, clicks, created_at, last_clicked
    `;

    let result;
    try {
      result = await Pool.query(insertQuery, [code, target_url]);
    } catch (err) {
      if (err.code === "23505") {
        // duplicate code
        return res.status(409).json({ error: "Short code already exists" });
      }
      console.error("DB Insert Error:", err);
      return res.status(500).json({ error: "Database insert failed" });
    }

    return res.status(201).json({
      message: "Short link created successfully",
      short_code: code,
      short_url: `${process.env.BASE_URL}/${code}`,
      target_url,
      clicks: result.rows[0].clicks,
      created_at: result.rows[0].created_at
    });

  } catch (err) {
    console.error("Create Link Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Get all links -------------------------------------------------
exports.listLinks = async (req, res) => {
  try {
    const result = await Pool.query(
      "SELECT code, target_url, clicks, last_clicked, created_at FROM links ORDER BY created_at DESC"
    );

    return res.status(200).json({ links: result.rows });
  } catch (err) {
    console.error("List Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Get stats for one code ----------------------------------------
exports.getLinkStats = async (req, res) => {
  try {
    const code = req.params.code;

    const result = await Pool.query(
      "SELECT code, target_url, clicks, last_clicked, created_at FROM links WHERE code = $1",
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Short code not found" });
    }

    return res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("Stats Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Delete link ---------------------------------------------------
exports.deleteLink = async (req, res) => {
  try {
    const code = req.params.code;

    const exists = await Pool.query("SELECT 1 FROM links WHERE code = $1", [code]);
    if (exists.rows.length === 0) {
      return res.status(404).json({ error: "Short code not found" });
    }

    await Pool.query("DELETE FROM links WHERE code = $1", [code]);

    return res.status(200).json({ message: "Link deleted successfully" });
  } catch (err) {
    console.error("Delete Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};
