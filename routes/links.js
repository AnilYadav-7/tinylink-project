const express = require("express");
const router = express.Router();

const {
  createLink,
  listLinks,
  getLinkStats,
  deleteLink,
} = require("../controllers/linksController");

// Create a new short link
router.post("/", createLink);

// List all links
router.get("/", listLinks);

// Get stats for a single code
router.get("/:code", getLinkStats);

// Delete a link
router.delete("/:code", deleteLink);

module.exports = router;
