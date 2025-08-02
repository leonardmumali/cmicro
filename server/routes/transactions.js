const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../database/database");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// Get all transactions (with filters)
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { type, status, accountId, limit = 50 } = req.query;
    let sql = `
      SELECT t.*, 
             a.account_name, a.account_number,
             u.first_name as created_by_name, u.last_name as created_by_last_name
      FROM transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN users u ON t.created_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      sql += " AND t.type = ?";
      params.push(type);
    }

    if (status) {
      sql += " AND t.status = ?";
      params.push(status);
    }

    if (accountId) {
      sql += " AND t.account_id = ?";
      params.push(accountId);
    }

    // Filter by user role
    if (req.user.role === "member") {
      sql += " AND a.user_id = ?";
      params.push(req.user.id);
    }

    sql += " ORDER BY t.created_at DESC";

    if (limit) {
      sql += " LIMIT ?";
      params.push(parseInt(limit));
    }

    const transactions = await db.all(sql, params);
    res.json({ transactions });
  } catch (error) {
    console.error("Get transactions error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single transaction
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const transaction = await db.get(
      `
      SELECT t.*, 
             a.account_name, a.account_number,
             u.first_name as created_by_name, u.last_name as created_by_last_name
      FROM transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN users u ON t.created_by = u.id
      WHERE t.id = ?
    `,
      [id]
    );

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    // Check if user has access to this transaction
    if (req.user.role === "member") {
      const account = await db.get(
        "SELECT user_id FROM accounts WHERE id = ?",
        [transaction.account_id]
      );
      if (account.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    res.json({ transaction });
  } catch (error) {
    console.error("Get transaction error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create deposit transaction
router.post(
  "/deposit",
  authenticateToken,
  [
    body("accountId").isInt().withMessage("Valid account ID is required"),
    body("amount")
      .isFloat({ min: 100 })
      .withMessage("Valid amount is required (minimum 100)"),
    body("description")
      .optional()
      .notEmpty()
      .withMessage("Description cannot be empty"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { accountId, amount, description } = req.body;

      // Check if account exists and user has access
      const account = await db.get("SELECT * FROM accounts WHERE id = ?", [
        accountId,
      ]);

      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }

      if (req.user.role === "member" && account.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Create transaction
      const transactionNumber = `TXN${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;
      const result = await db.run(
        `
      INSERT INTO transactions (transaction_number, account_id, type, amount, description, status, created_by)
      VALUES (?, ?, 'deposit', ?, ?, 'completed', ?)
    `,
        [
          transactionNumber,
          accountId,
          amount,
          description || "Cash deposit",
          req.user.id,
        ]
      );

      // Update account balance
      await db.run(
        `
      UPDATE accounts 
      SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [amount, accountId]
      );

      const newTransaction = await db.get(
        "SELECT * FROM transactions WHERE id = ?",
        [result.id]
      );

      res.status(201).json({
        message: "Deposit successful",
        transaction: newTransaction,
      });
    } catch (error) {
      console.error("Create deposit error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Create withdrawal transaction
router.post(
  "/withdrawal",
  authenticateToken,
  [
    body("accountId").isInt().withMessage("Valid account ID is required"),
    body("amount")
      .isFloat({ min: 100 })
      .withMessage("Valid amount is required (minimum 100)"),
    body("description")
      .optional()
      .notEmpty()
      .withMessage("Description cannot be empty"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { accountId, amount, description } = req.body;

      // Check if account exists and user has access
      const account = await db.get("SELECT * FROM accounts WHERE id = ?", [
        accountId,
      ]);

      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }

      if (req.user.role === "member" && account.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Check if sufficient balance
      if (account.balance < amount) {
        return res.status(400).json({ error: "Insufficient balance" });
      }

      // Create transaction
      const transactionNumber = `TXN${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;
      const result = await db.run(
        `
      INSERT INTO transactions (transaction_number, account_id, type, amount, description, status, created_by)
      VALUES (?, ?, 'withdrawal', ?, ?, 'completed', ?)
    `,
        [
          transactionNumber,
          accountId,
          amount,
          description || "Cash withdrawal",
          req.user.id,
        ]
      );

      // Update account balance
      await db.run(
        `
      UPDATE accounts 
      SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [amount, accountId]
      );

      const newTransaction = await db.get(
        "SELECT * FROM transactions WHERE id = ?",
        [result.id]
      );

      res.status(201).json({
        message: "Withdrawal successful",
        transaction: newTransaction,
      });
    } catch (error) {
      console.error("Create withdrawal error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Create transfer transaction
router.post(
  "/transfer",
  authenticateToken,
  [
    body("fromAccountId")
      .isInt()
      .withMessage("Valid from account ID is required"),
    body("toAccountId").isInt().withMessage("Valid to account ID is required"),
    body("amount")
      .isFloat({ min: 100 })
      .withMessage("Valid amount is required (minimum 100)"),
    body("description")
      .optional()
      .notEmpty()
      .withMessage("Description cannot be empty"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { fromAccountId, toAccountId, amount, description } = req.body;

      // Check if accounts exist
      const fromAccount = await db.get("SELECT * FROM accounts WHERE id = ?", [
        fromAccountId,
      ]);
      const toAccount = await db.get("SELECT * FROM accounts WHERE id = ?", [
        toAccountId,
      ]);

      if (!fromAccount || !toAccount) {
        return res.status(404).json({ error: "Account not found" });
      }

      // Check if user has access to from account
      if (req.user.role === "member" && fromAccount.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Check if sufficient balance
      if (fromAccount.balance < amount) {
        return res.status(400).json({ error: "Insufficient balance" });
      }

      // Create withdrawal transaction
      const withdrawalNumber = `TXN${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;
      await db.run(
        `
      INSERT INTO transactions (transaction_number, account_id, type, amount, description, status, created_by)
      VALUES (?, ?, 'withdrawal', ?, ?, 'completed', ?)
    `,
        [
          withdrawalNumber,
          fromAccountId,
          amount,
          `Transfer to ${toAccount.account_name}`,
          req.user.id,
        ]
      );

      // Create deposit transaction
      const depositNumber = `TXN${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;
      await db.run(
        `
      INSERT INTO transactions (transaction_number, account_id, type, amount, description, status, created_by)
      VALUES (?, ?, 'deposit', ?, ?, 'completed', ?)
    `,
        [
          depositNumber,
          toAccountId,
          amount,
          `Transfer from ${fromAccount.account_name}`,
          req.user.id,
        ]
      );

      // Update account balances
      await db.run(
        `
      UPDATE accounts 
      SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [amount, fromAccountId]
      );

      await db.run(
        `
      UPDATE accounts 
      SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [amount, toAccountId]
      );

      res.json({
        message: "Transfer successful",
        transfer: {
          fromAccount: fromAccountId,
          toAccount: toAccountId,
          amount,
          description,
        },
      });
    } catch (error) {
      console.error("Create transfer error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get my transactions (for members)
router.get("/my-transactions", authenticateToken, async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const transactions = await db.all(
      `
      SELECT t.*, a.account_name, a.account_number
      FROM transactions t
      INNER JOIN accounts a ON t.account_id = a.id
      WHERE a.user_id = ?
      ORDER BY t.created_at DESC
      LIMIT ?
    `,
      [req.user.id, parseInt(limit)]
    );

    res.json({ transactions });
  } catch (error) {
    console.error("Get my transactions error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
