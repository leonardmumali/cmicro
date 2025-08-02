const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../database/database");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// Get all accounts (with filters)
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { type, status, userId, groupId } = req.query;
    let sql = `
      SELECT a.*, 
             u.first_name, u.last_name, u.email,
             g.name as group_name
      FROM accounts a
      LEFT JOIN users u ON a.user_id = u.id
      LEFT JOIN groups g ON a.group_id = g.id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      sql += " AND a.type = ?";
      params.push(type);
    }

    if (status) {
      sql += " AND a.status = ?";
      params.push(status);
    }

    if (userId) {
      sql += " AND a.user_id = ?";
      params.push(userId);
    }

    if (groupId) {
      sql += " AND a.group_id = ?";
      params.push(groupId);
    }

    // Filter by user role
    if (req.user.role === "member") {
      sql += " AND a.user_id = ?";
      params.push(req.user.id);
    }

    sql += " ORDER BY a.created_at DESC";

    const accounts = await db.all(sql, params);
    res.json({ accounts });
  } catch (error) {
    console.error("Get accounts error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single account with details
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const account = await db.get(
      `
      SELECT a.*, 
             u.first_name, u.last_name, u.email,
             g.name as group_name
      FROM accounts a
      LEFT JOIN users u ON a.user_id = u.id
      LEFT JOIN groups g ON a.group_id = g.id
      WHERE a.id = ?
    `,
      [id]
    );

    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }

    // Check if user has access to this account
    if (req.user.role === "member" && account.user_id !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Get recent transactions
    const transactions = await db.all(
      `
      SELECT t.*, u.first_name as created_by_name, u.last_name as created_by_last_name
      FROM transactions t
      LEFT JOIN users u ON t.created_by = u.id
      WHERE t.account_id = ?
      ORDER BY t.created_at DESC
      LIMIT 20
    `,
      [id]
    );

    res.json({
      account,
      transactions,
    });
  } catch (error) {
    console.error("Get account error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create new account
router.post(
  "/",
  authenticateToken,
  [
    body("type")
      .isIn(["individual", "group", "business"])
      .withMessage("Valid account type is required"),
    body("accountName").notEmpty().withMessage("Account name is required"),
    body("userId")
      .optional()
      .isInt()
      .withMessage("Valid user ID is required for individual accounts"),
    body("groupId")
      .optional()
      .isInt()
      .withMessage("Valid group ID is required for group accounts"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { type, accountName, userId, groupId } = req.body;

      // Validate account type requirements
      if (type === "individual" && !userId) {
        return res
          .status(400)
          .json({ error: "User ID is required for individual accounts" });
      }

      if (type === "group" && !groupId) {
        return res
          .status(400)
          .json({ error: "Group ID is required for group accounts" });
      }

      // Check if account already exists
      const existingAccount = await db.get(
        `
      SELECT id FROM accounts 
      WHERE type = ? AND user_id = ? AND group_id = ?
    `,
        [type, userId, groupId]
      );

      if (existingAccount) {
        return res
          .status(400)
          .json({ error: "Account already exists for this user/group" });
      }

      // Generate account number
      const accountNumber = `ACC${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;

      // Create account
      const result = await db.run(
        `
      INSERT INTO accounts (account_number, user_id, group_id, type, account_name)
      VALUES (?, ?, ?, ?, ?)
    `,
        [accountNumber, userId, groupId, type, accountName]
      );

      const newAccount = await db.get("SELECT * FROM accounts WHERE id = ?", [
        result.id,
      ]);

      res.status(201).json({
        message: "Account created successfully",
        account: newAccount,
      });
    } catch (error) {
      console.error("Create account error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Update account
router.put(
  "/:id",
  authenticateToken,
  [
    body("accountName")
      .optional()
      .notEmpty()
      .withMessage("Account name cannot be empty"),
    body("status")
      .optional()
      .isIn(["active", "frozen", "closed"])
      .withMessage("Valid status is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { accountName, status } = req.body;

      // Check if user has access to this account
      const account = await db.get("SELECT * FROM accounts WHERE id = ?", [id]);

      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }

      if (req.user.role === "member" && account.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      await db.run(
        `
      UPDATE accounts 
      SET account_name = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [accountName, status, id]
      );

      const updatedAccount = await db.get(
        "SELECT * FROM accounts WHERE id = ?",
        [id]
      );

      res.json({
        message: "Account updated successfully",
        account: updatedAccount,
      });
    } catch (error) {
      console.error("Update account error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get my accounts (for members)
router.get("/my-accounts", authenticateToken, async (req, res) => {
  try {
    const accounts = await db.all(
      `
      SELECT a.*, g.name as group_name
      FROM accounts a
      LEFT JOIN groups g ON a.group_id = g.id
      WHERE a.user_id = ?
      ORDER BY a.created_at DESC
    `,
      [req.user.id]
    );

    res.json({ accounts });
  } catch (error) {
    console.error("Get my accounts error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get account balance
router.get("/:id/balance", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const account = await db.get("SELECT * FROM accounts WHERE id = ?", [id]);

    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }

    // Check if user has access to this account
    if (req.user.role === "member" && account.user_id !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Get recent transactions for balance calculation
    const transactions = await db.all(
      `
      SELECT type, amount FROM transactions 
      WHERE account_id = ? AND status = 'completed'
      ORDER BY created_at DESC
    `,
      [id]
    );

    // Calculate balance from transactions
    let calculatedBalance = 0;
    transactions.forEach((transaction) => {
      if (
        ["deposit", "loan_disbursement", "savings"].includes(transaction.type)
      ) {
        calculatedBalance += transaction.amount;
      } else if (["withdrawal", "loan_payment"].includes(transaction.type)) {
        calculatedBalance -= transaction.amount;
      }
    });

    res.json({
      accountId: id,
      currentBalance: account.balance,
      calculatedBalance,
      lastUpdated: account.updated_at,
    });
  } catch (error) {
    console.error("Get account balance error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get account statistics
router.get("/:id/statistics", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { period = "month" } = req.query;

    const account = await db.get("SELECT * FROM accounts WHERE id = ?", [id]);

    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }

    // Check if user has access to this account
    if (req.user.role === "member" && account.user_id !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    let dateFilter = "";
    if (period === "month") {
      dateFilter = 'AND t.created_at >= date("now", "-1 month")';
    } else if (period === "quarter") {
      dateFilter = 'AND t.created_at >= date("now", "-3 months")';
    } else if (period === "year") {
      dateFilter = 'AND t.created_at >= date("now", "-1 year")';
    }

    const stats = await db.get(
      `
      SELECT 
        COUNT(*) as total_transactions,
        SUM(CASE WHEN t.type IN ('deposit', 'loan_disbursement', 'savings') THEN t.amount ELSE 0 END) as total_deposits,
        SUM(CASE WHEN t.type IN ('withdrawal', 'loan_payment') THEN t.amount ELSE 0 END) as total_withdrawals,
        AVG(t.amount) as avg_transaction_amount
      FROM transactions t
      WHERE t.account_id = ? AND t.status = 'completed' ${dateFilter}
    `,
      [id]
    );

    // Get transaction types breakdown
    const transactionTypes = await db.all(
      `
      SELECT t.type, COUNT(*) as count, SUM(t.amount) as total_amount
      FROM transactions t
      WHERE t.account_id = ? AND t.status = 'completed' ${dateFilter}
      GROUP BY t.type
    `,
      [id]
    );

    res.json({
      statistics: stats,
      transactionTypes,
    });
  } catch (error) {
    console.error("Get account statistics error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
