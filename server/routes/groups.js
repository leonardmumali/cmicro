const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../database/database");
const {
  authenticateToken,
  requireRole,
  requireGroupLeader,
  requireLoanOfficer,
} = require("../middleware/auth");
const { v4: uuidv4 } = require("uuid");

const router = express.Router();

// Get all groups (with filters)
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { type, status, search } = req.query;
    let sql = `
      SELECT g.*, 
             u1.first_name as leader_first_name, u1.last_name as leader_last_name,
             u2.first_name as officer_first_name, u2.last_name as officer_last_name
      FROM groups g
      LEFT JOIN users u1 ON g.leader_id = u1.id
      LEFT JOIN users u2 ON g.loan_officer_id = u2.id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      sql += " AND g.type = ?";
      params.push(type);
    }

    if (status) {
      sql += " AND g.status = ?";
      params.push(status);
    }

    if (search) {
      sql += " AND (g.name LIKE ? OR g.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += " ORDER BY g.created_at DESC";

    const groups = await db.all(sql, params);
    res.json({ groups });
  } catch (error) {
    console.error("Get groups error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get user's groups
router.get("/my-groups", authenticateToken, async (req, res) => {
  try {
    const sql = `
      SELECT g.*, gm.join_date, gm.savings_balance, gm.loan_balance,
             u1.first_name as leader_first_name, u1.last_name as leader_last_name,
             u2.first_name as officer_first_name, u2.last_name as officer_last_name
      FROM groups g
      INNER JOIN group_members gm ON g.id = gm.group_id
      LEFT JOIN users u1 ON g.leader_id = u1.id
      LEFT JOIN users u2 ON g.loan_officer_id = u2.id
      WHERE gm.user_id = ? AND gm.status = 'active'
      ORDER BY g.created_at DESC
    `;

    const groups = await db.all(sql, [req.user.id]);
    res.json({ groups });
  } catch (error) {
    console.error("Get my groups error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single group with details
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Get group details
    const group = await db.get(
      `
      SELECT g.*, 
             u1.first_name as leader_first_name, u1.last_name as leader_last_name,
             u2.first_name as officer_first_name, u2.last_name as officer_last_name
      FROM groups g
      LEFT JOIN users u1 ON g.leader_id = u1.id
      LEFT JOIN users u2 ON g.loan_officer_id = u2.id
      WHERE g.id = ?
    `,
      [id]
    );

    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Get group members
    const members = await db.all(
      `
      SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.profile_image,
             gm.join_date, gm.savings_balance, gm.loan_balance, gm.status as member_status
      FROM group_members gm
      INNER JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = ?
      ORDER BY gm.join_date ASC
    `,
      [id]
    );

    // Get recent meetings
    const meetings = await db.all(
      `
      SELECT * FROM meetings 
      WHERE group_id = ? 
      ORDER BY meeting_date DESC 
      LIMIT 5
    `,
      [id]
    );

    // Get group statistics
    const stats = await db.get(
      `
      SELECT 
        COUNT(*) as total_members,
        SUM(gm.savings_balance) as total_savings,
        SUM(gm.loan_balance) as total_loans
      FROM group_members gm
      WHERE gm.group_id = ? AND gm.status = 'active'
    `,
      [id]
    );

    res.json({
      group,
      members,
      meetings,
      statistics: stats,
    });
  } catch (error) {
    console.error("Get group error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create new group
router.post(
  "/",
  authenticateToken,
  [
    body("name").notEmpty().withMessage("Group name is required"),
    body("type")
      .isIn(["self_help", "women", "youth", "business"])
      .withMessage("Valid group type is required"),
    body("description")
      .optional()
      .notEmpty()
      .withMessage("Description cannot be empty"),
    body("meetingDay")
      .optional()
      .isIn([
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ]),
    body("meetingTime")
      .optional()
      .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage("Valid time format required (HH:MM)"),
    body("meetingLocation")
      .optional()
      .notEmpty()
      .withMessage("Meeting location cannot be empty"),
    body("maxMembers")
      .optional()
      .isInt({ min: 5, max: 50 })
      .withMessage("Max members must be between 5 and 50"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        name,
        type,
        description,
        meetingDay,
        meetingTime,
        meetingLocation,
        maxMembers = 30,
      } = req.body;

      // Check if user is admin or loan officer
      if (!["admin", "loan_officer"].includes(req.user.role)) {
        return res
          .status(403)
          .json({ error: "Only admins and loan officers can create groups" });
      }

      // Create group
      const result = await db.run(
        `
      INSERT INTO groups (name, type, description, meeting_day, meeting_time, meeting_location, max_members, leader_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
        [
          name,
          type,
          description,
          meetingDay,
          meetingTime,
          meetingLocation,
          maxMembers,
          req.user.id,
        ]
      );

      const newGroup = await db.get("SELECT * FROM groups WHERE id = ?", [
        result.id,
      ]);

      res.status(201).json({
        message: "Group created successfully",
        group: newGroup,
      });
    } catch (error) {
      console.error("Create group error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Update group
router.put(
  "/:id",
  authenticateToken,
  requireGroupLeader,
  [
    body("name")
      .optional()
      .notEmpty()
      .withMessage("Group name cannot be empty"),
    body("description")
      .optional()
      .notEmpty()
      .withMessage("Description cannot be empty"),
    body("meetingDay")
      .optional()
      .isIn([
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ]),
    body("meetingTime")
      .optional()
      .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage("Valid time format required (HH:MM)"),
    body("meetingLocation")
      .optional()
      .notEmpty()
      .withMessage("Meeting location cannot be empty"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { name, description, meetingDay, meetingTime, meetingLocation } =
        req.body;

      await db.run(
        `
      UPDATE groups 
      SET name = ?, description = ?, meeting_day = ?, meeting_time = ?, meeting_location = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [name, description, meetingDay, meetingTime, meetingLocation, id]
      );

      const updatedGroup = await db.get("SELECT * FROM groups WHERE id = ?", [
        id,
      ]);

      res.json({
        message: "Group updated successfully",
        group: updatedGroup,
      });
    } catch (error) {
      console.error("Update group error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Add member to group
router.post(
  "/:id/members",
  authenticateToken,
  requireGroupLeader,
  [body("userId").isInt().withMessage("Valid user ID is required")],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { userId } = req.body;

      // Check if group is full
      const group = await db.get(
        "SELECT current_members, max_members FROM groups WHERE id = ?",
        [id]
      );
      if (group.current_members >= group.max_members) {
        return res.status(400).json({ error: "Group is at maximum capacity" });
      }

      // Check if user is already a member
      const existingMember = await db.get(
        "SELECT id FROM group_members WHERE group_id = ? AND user_id = ?",
        [id, userId]
      );

      if (existingMember) {
        return res
          .status(400)
          .json({ error: "User is already a member of this group" });
      }

      // Add member to group
      await db.run(
        `
      INSERT INTO group_members (group_id, user_id)
      VALUES (?, ?)
    `,
        [id, userId]
      );

      // Update group member count
      await db.run(
        `
      UPDATE groups 
      SET current_members = current_members + 1
      WHERE id = ?
    `,
        [id]
      );

      // Create individual account for the member
      const accountNumber = `ACC${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;
      await db.run(
        `
      INSERT INTO accounts (account_number, user_id, type, account_name)
      VALUES (?, ?, 'individual', ?)
    `,
        [
          accountNumber,
          userId,
          `Account for ${req.user.firstName} ${req.user.lastName}`,
        ]
      );

      res.json({ message: "Member added successfully" });
    } catch (error) {
      console.error("Add member error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Remove member from group
router.delete(
  "/:id/members/:userId",
  authenticateToken,
  requireGroupLeader,
  async (req, res) => {
    try {
      const { id, userId } = req.params;

      // Check if user is a member
      const member = await db.get(
        "SELECT * FROM group_members WHERE group_id = ? AND user_id = ?",
        [id, userId]
      );

      if (!member) {
        return res
          .status(404)
          .json({ error: "Member not found in this group" });
      }

      // Remove member from group
      await db.run(
        `
      UPDATE group_members 
      SET status = 'inactive'
      WHERE group_id = ? AND user_id = ?
    `,
        [id, userId]
      );

      // Update group member count
      await db.run(
        `
      UPDATE groups 
      SET current_members = current_members - 1
      WHERE id = ?
    `,
        [id]
      );

      res.json({ message: "Member removed successfully" });
    } catch (error) {
      console.error("Remove member error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get group members
router.get("/:id/members", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const members = await db.all(
      `
      SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.profile_image,
             gm.join_date, gm.savings_balance, gm.loan_balance, gm.status as member_status
      FROM group_members gm
      INNER JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = ?
      ORDER BY gm.join_date ASC
    `,
      [id]
    );

    res.json({ members });
  } catch (error) {
    console.error("Get group members error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Assign loan officer to group
router.put(
  "/:id/loan-officer",
  authenticateToken,
  requireRole(["admin"]),
  [
    body("loanOfficerId")
      .isInt()
      .withMessage("Valid loan officer ID is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { loanOfficerId } = req.body;

      // Check if user is a loan officer
      const loanOfficer = await db.get(
        'SELECT id FROM users WHERE id = ? AND role = "loan_officer"',
        [loanOfficerId]
      );

      if (!loanOfficer) {
        return res.status(400).json({ error: "User is not a loan officer" });
      }

      await db.run(
        `
      UPDATE groups 
      SET loan_officer_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [loanOfficerId, id]
      );

      res.json({ message: "Loan officer assigned successfully" });
    } catch (error) {
      console.error("Assign loan officer error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get groups by loan officer
router.get(
  "/loan-officer/my-groups",
  authenticateToken,
  requireRole(["loan_officer"]),
  async (req, res) => {
    try {
      const groups = await db.all(
        `
      SELECT g.*, 
             u1.first_name as leader_first_name, u1.last_name as leader_last_name
      FROM groups g
      LEFT JOIN users u1 ON g.leader_id = u1.id
      WHERE g.loan_officer_id = ?
      ORDER BY g.created_at DESC
    `,
        [req.user.id]
      );

      res.json({ groups });
    } catch (error) {
      console.error("Get loan officer groups error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get group statistics
router.get("/:id/statistics", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const stats = await db.get(
      `
      SELECT 
        COUNT(*) as total_members,
        SUM(gm.savings_balance) as total_savings,
        SUM(gm.loan_balance) as total_loans,
        AVG(gm.savings_balance) as avg_savings,
        AVG(gm.loan_balance) as avg_loans
      FROM group_members gm
      WHERE gm.group_id = ? AND gm.status = 'active'
    `,
      [id]
    );

    // Get recent activity
    const recentTransactions = await db.all(
      `
      SELECT t.*, a.account_name
      FROM transactions t
      INNER JOIN accounts a ON t.account_id = a.id
      WHERE a.group_id = ?
      ORDER BY t.created_at DESC
      LIMIT 10
    `,
      [id]
    );

    res.json({
      statistics: stats,
      recentTransactions,
    });
  } catch (error) {
    console.error("Get group statistics error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete group
router.delete(
  "/:id",
  authenticateToken,
  requireRole(["admin", "loan_officer"]),
  async (req, res) => {
    try {
      const { id } = req.params;

      // Check if group exists
      const group = await db.get("SELECT * FROM groups WHERE id = ?", [id]);
      if (!group) {
        return res.status(404).json({ error: "Group not found" });
      }

      // Check if user is the group leader or admin
      if (group.leader_id !== req.user.id && req.user.role !== "admin") {
        return res
          .status(403)
          .json({ error: "Only group leaders or admins can delete groups" });
      }

      // Delete group members
      await db.run("DELETE FROM group_members WHERE group_id = ?", [id]);

      // Delete group
      await db.run("DELETE FROM groups WHERE id = ?", [id]);

      res.json({ message: "Group deleted successfully" });
    } catch (error) {
      console.error("Delete group error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

module.exports = router;
