const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../database/database");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// Get all users (admin only)
router.get(
  "/",
  authenticateToken,
  requireRole(["admin", "loan_officer"]),
  async (req, res) => {
    try {
      const { role, status, search } = req.query;
      let sql = `
      SELECT id, username, email, first_name, last_name, phone, role, status, created_at
      FROM users
      WHERE 1=1
    `;
      const params = [];

      if (role) {
        sql += " AND role = ?";
        params.push(role);
      }

      if (status) {
        sql += " AND status = ?";
        params.push(status);
      }

      if (search) {
        sql +=
          " AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR username LIKE ?)";
        params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
      }

      sql += " ORDER BY created_at DESC";

      const users = await db.all(sql, params);
      res.json({ users });
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get single user
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await db.get(
      `
      SELECT id, username, email, first_name, last_name, phone, id_number, 
             date_of_birth, gender, address, role, status, profile_image, created_at
      FROM users WHERE id = ?
    `,
      [id]
    );

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if user has access
    if (req.user.role === "member" && req.user.id !== parseInt(id)) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json({ user });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update user role (admin only)
router.put(
  "/:id/role",
  authenticateToken,
  requireRole(["admin"]),
  [
    body("role")
      .isIn(["member", "group_leader", "loan_officer", "admin"])
      .withMessage("Valid role is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { role } = req.body;

      await db.run(
        `
      UPDATE users 
      SET role = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [role, id]
      );

      const updatedUser = await db.get("SELECT * FROM users WHERE id = ?", [
        id,
      ]);

      res.json({
        message: "User role updated successfully",
        user: updatedUser,
      });
    } catch (error) {
      console.error("Update user role error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Update user status (admin only)
router.put(
  "/:id/status",
  authenticateToken,
  requireRole(["admin"]),
  [
    body("status")
      .isIn(["active", "inactive", "suspended"])
      .withMessage("Valid status is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { status } = req.body;

      await db.run(
        `
      UPDATE users 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [status, id]
      );

      const updatedUser = await db.get("SELECT * FROM users WHERE id = ?", [
        id,
      ]);

      res.json({
        message: "User status updated successfully",
        user: updatedUser,
      });
    } catch (error) {
      console.error("Update user status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get loan officers
router.get("/loan-officers", authenticateToken, async (req, res) => {
  try {
    const loanOfficers = await db.all(`
      SELECT id, first_name, last_name, email, phone, status
      FROM users 
      WHERE role = 'loan_officer' AND status = 'active'
      ORDER BY first_name, last_name
    `);

    res.json({ loanOfficers });
  } catch (error) {
    console.error("Get loan officers error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get group leaders
router.get("/group-leaders", authenticateToken, async (req, res) => {
  try {
    const groupLeaders = await db.all(`
      SELECT id, first_name, last_name, email, phone, status
      FROM users 
      WHERE role = 'group_leader' AND status = 'active'
      ORDER BY first_name, last_name
    `);

    res.json({ groupLeaders });
  } catch (error) {
    console.error("Get group leaders error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
