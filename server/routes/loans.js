const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../database/database");
const {
  authenticateToken,
  requireRole,
  requireLoanOfficer,
} = require("../middleware/auth");
const moment = require("moment");

const router = express.Router();

// Get all loans (with filters)
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { status, type, userId, groupId } = req.query;
    let sql = `
      SELECT l.*, 
             u.first_name, u.last_name, u.email,
             g.name as group_name,
             lo.first_name as officer_first_name, lo.last_name as officer_last_name
      FROM loans l
      LEFT JOIN users u ON l.user_id = u.id
      LEFT JOIN groups g ON l.group_id = g.id
      LEFT JOIN users lo ON l.loan_officer_id = lo.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      sql += " AND l.status = ?";
      params.push(status);
    }

    if (type) {
      sql += " AND l.type = ?";
      params.push(type);
    }

    if (userId) {
      sql += " AND l.user_id = ?";
      params.push(userId);
    }

    if (groupId) {
      sql += " AND l.group_id = ?";
      params.push(groupId);
    }

    // Filter by user role
    if (req.user.role === "member") {
      sql += " AND l.user_id = ?";
      params.push(req.user.id);
    } else if (req.user.role === "loan_officer") {
      sql += " AND l.loan_officer_id = ?";
      params.push(req.user.id);
    }

    sql += " ORDER BY l.created_at DESC";

    const loans = await db.all(sql, params);
    res.json({ loans });
  } catch (error) {
    console.error("Get loans error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single loan with details
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const loan = await db.get(
      `
      SELECT l.*, 
             u.first_name, u.last_name, u.email, u.phone,
             g.name as group_name,
             lo.first_name as officer_first_name, lo.last_name as officer_last_name
      FROM loans l
      LEFT JOIN users u ON l.user_id = u.id
      LEFT JOIN groups g ON l.group_id = g.id
      LEFT JOIN users lo ON l.loan_officer_id = lo.id
      WHERE l.id = ?
    `,
      [id]
    );

    if (!loan) {
      return res.status(404).json({ error: "Loan not found" });
    }

    // Check if user has access to this loan
    if (req.user.role === "member" && loan.user_id !== req.user.id) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Get loan payments
    const payments = await db.all(
      `
      SELECT * FROM loan_payments 
      WHERE loan_id = ?
      ORDER BY payment_number ASC
    `,
      [id]
    );

    // Calculate loan statistics
    const totalPaid = payments.reduce(
      (sum, payment) => sum + payment.amount,
      0
    );
    const overduePayments = payments.filter(
      (payment) =>
        payment.status === "overdue" &&
        moment(payment.due_date).isBefore(moment())
    );

    res.json({
      loan,
      payments,
      statistics: {
        totalPaid,
        remainingBalance: loan.remaining_balance,
        overduePayments: overduePayments.length,
        nextPayment: payments.find((p) => p.status === "pending"),
      },
    });
  } catch (error) {
    console.error("Get loan error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Apply for loan
router.post(
  "/",
  authenticateToken,
  [
    body("type")
      .isIn(["individual", "group", "business"])
      .withMessage("Valid loan type is required"),
    body("amount")
      .isFloat({ min: 1000 })
      .withMessage("Valid loan amount is required (minimum 1000)"),
    body("termMonths")
      .isInt({ min: 1, max: 60 })
      .withMessage("Valid term is required (1-60 months)"),
    body("purpose").notEmpty().withMessage("Loan purpose is required"),
    body("groupId")
      .optional()
      .isInt()
      .withMessage("Valid group ID is required for group loans"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { type, amount, termMonths, purpose, groupId } = req.body;

      // Get default interest rate from settings
      const setting = await db.get(
        'SELECT value FROM settings WHERE key = "default_interest_rate"'
      );
      const interestRate = parseFloat(setting?.value || 12.5);

      // Calculate loan details
      const monthlyInterestRate = interestRate / 100 / 12;
      const monthlyPayment =
        (amount *
          monthlyInterestRate *
          Math.pow(1 + monthlyInterestRate, termMonths)) /
        (Math.pow(1 + monthlyInterestRate, termMonths) - 1);
      const totalAmount = monthlyPayment * termMonths;
      const remainingBalance = totalAmount;

      // Validate loan limits
      if (type === "individual") {
        const maxLoanSetting = await db.get(
          'SELECT value FROM settings WHERE key = "max_loan_amount"'
        );
        const maxLoanAmount = parseFloat(maxLoanSetting?.value || 50000);

        if (amount > maxLoanAmount) {
          return res
            .status(400)
            .json({
              error: `Maximum loan amount for individuals is ${maxLoanAmount}`,
            });
        }
      } else if (type === "group") {
        const maxGroupLoanSetting = await db.get(
          'SELECT value FROM settings WHERE key = "group_max_loan_amount"'
        );
        const maxGroupLoanAmount = parseFloat(
          maxGroupLoanSetting?.value || 200000
        );

        if (amount > maxGroupLoanAmount) {
          return res
            .status(400)
            .json({
              error: `Maximum loan amount for groups is ${maxGroupLoanAmount}`,
            });
        }
      }

      // Check if user has existing active loans
      const existingLoans = await db.all(
        `
      SELECT * FROM loans 
      WHERE user_id = ? AND status IN ('active', 'disbursed')
    `,
        [req.user.id]
      );

      if (existingLoans.length > 0) {
        return res
          .status(400)
          .json({
            error: "You have existing active loans. Please clear them first.",
          });
      }

      // Create loan
      const loanNumber = `LOAN${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const result = await db.run(
        `
      INSERT INTO loans (loan_number, user_id, group_id, type, purpose, amount, interest_rate, 
                        term_months, monthly_payment, total_amount, remaining_balance)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
        [
          loanNumber,
          req.user.id,
          groupId,
          type,
          purpose,
          amount,
          interestRate,
          termMonths,
          monthlyPayment,
          totalAmount,
          remainingBalance,
        ]
      );

      const newLoan = await db.get("SELECT * FROM loans WHERE id = ?", [
        result.id,
      ]);

      // Create payment schedule
      const dueDate = moment().add(1, "month");
      for (let i = 1; i <= termMonths; i++) {
        await db.run(
          `
        INSERT INTO loan_payments (loan_id, payment_number, amount, payment_date, due_date)
        VALUES (?, ?, ?, ?, ?)
      `,
          [result.id, i, monthlyPayment, null, dueDate.format("YYYY-MM-DD")]
        );

        dueDate.add(1, "month");
      }

      res.status(201).json({
        message: "Loan application submitted successfully",
        loan: newLoan,
      });
    } catch (error) {
      console.error("Apply for loan error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Approve loan (loan officer only)
router.put(
  "/:id/approve",
  authenticateToken,
  requireRole(["loan_officer", "admin"]),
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

      const loan = await db.get("SELECT * FROM loans WHERE id = ?", [id]);

      if (!loan) {
        return res.status(404).json({ error: "Loan not found" });
      }

      if (loan.status !== "pending") {
        return res
          .status(400)
          .json({ error: "Only pending loans can be approved" });
      }

      await db.run(
        `
      UPDATE loans 
      SET status = 'approved', loan_officer_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [loanOfficerId, id]
      );

      const updatedLoan = await db.get("SELECT * FROM loans WHERE id = ?", [
        id,
      ]);

      res.json({
        message: "Loan approved successfully",
        loan: updatedLoan,
      });
    } catch (error) {
      console.error("Approve loan error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Disburse loan
router.put(
  "/:id/disburse",
  authenticateToken,
  requireRole(["loan_officer", "admin"]),
  async (req, res) => {
    try {
      const { id } = req.params;

      const loan = await db.get("SELECT * FROM loans WHERE id = ?", [id]);

      if (!loan) {
        return res.status(404).json({ error: "Loan not found" });
      }

      if (loan.status !== "approved") {
        return res
          .status(400)
          .json({ error: "Only approved loans can be disbursed" });
      }

      // Get user's account
      const account = await db.get(
        'SELECT * FROM accounts WHERE user_id = ? AND type = "individual"',
        [loan.user_id]
      );

      if (!account) {
        return res.status(400).json({ error: "User account not found" });
      }

      // Update loan status
      await db.run(
        `
      UPDATE loans 
      SET status = 'disbursed', disbursed_amount = amount, disbursement_date = CURRENT_DATE, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [id]
      );

      // Credit the account
      await db.run(
        `
      UPDATE accounts 
      SET balance = balance + ?
      WHERE id = ?
    `,
        [loan.amount, account.id]
      );

      // Create transaction record
      const transactionNumber = `TXN${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;
      await db.run(
        `
      INSERT INTO transactions (transaction_number, account_id, type, amount, description, status, created_by)
      VALUES (?, ?, 'loan_disbursement', ?, ?, 'completed', ?)
    `,
        [
          transactionNumber,
          account.id,
          loan.amount,
          `Loan disbursement - ${loan.purpose}`,
          req.user.id,
        ]
      );

      const updatedLoan = await db.get("SELECT * FROM loans WHERE id = ?", [
        id,
      ]);

      res.json({
        message: "Loan disbursed successfully",
        loan: updatedLoan,
      });
    } catch (error) {
      console.error("Disburse loan error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Make loan payment
router.post(
  "/:id/payments",
  authenticateToken,
  [
    body("amount")
      .isFloat({ min: 100 })
      .withMessage("Valid payment amount is required"),
    body("paymentNumber")
      .optional()
      .isInt()
      .withMessage("Valid payment number is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { amount, paymentNumber } = req.body;

      const loan = await db.get("SELECT * FROM loans WHERE id = ?", [id]);

      if (!loan) {
        return res.status(404).json({ error: "Loan not found" });
      }

      // Check if user owns this loan or is loan officer
      if (req.user.role === "member" && loan.user_id !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get pending payments
      const pendingPayments = await db.all(
        `
      SELECT * FROM loan_payments 
      WHERE loan_id = ? AND status = 'pending'
      ORDER BY payment_number ASC
    `,
        [id]
      );

      if (pendingPayments.length === 0) {
        return res.status(400).json({ error: "No pending payments found" });
      }

      let paymentToUpdate;
      if (paymentNumber) {
        paymentToUpdate = pendingPayments.find(
          (p) => p.payment_number === paymentNumber
        );
      } else {
        paymentToUpdate = pendingPayments[0]; // Pay the earliest pending payment
      }

      if (!paymentToUpdate) {
        return res
          .status(400)
          .json({ error: "Payment not found or already paid" });
      }

      // Update payment
      await db.run(
        `
      UPDATE loan_payments 
      SET amount = ?, payment_date = CURRENT_DATE, status = 'paid'
      WHERE id = ?
    `,
        [amount, paymentToUpdate.id]
      );

      // Update loan
      const newPaidAmount = loan.paid_amount + amount;
      const newRemainingBalance = loan.remaining_balance - amount;

      await db.run(
        `
      UPDATE loans 
      SET paid_amount = ?, remaining_balance = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [newPaidAmount, newRemainingBalance, id]
      );

      // Check if loan is completed
      if (newRemainingBalance <= 0) {
        await db.run(
          `
        UPDATE loans 
        SET status = 'completed', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
          [id]
        );
      }

      // Create transaction record
      const account = await db.get(
        'SELECT * FROM accounts WHERE user_id = ? AND type = "individual"',
        [loan.user_id]
      );

      if (account) {
        const transactionNumber = `TXN${Date.now()}${Math.floor(
          Math.random() * 1000
        )}`;
        await db.run(
          `
        INSERT INTO transactions (transaction_number, account_id, type, amount, description, status, created_by)
        VALUES (?, ?, 'loan_payment', ?, ?, 'completed', ?)
      `,
          [
            transactionNumber,
            account.id,
            amount,
            `Loan payment - Payment #${paymentToUpdate.payment_number}`,
            req.user.id,
          ]
        );
      }

      const updatedLoan = await db.get("SELECT * FROM loans WHERE id = ?", [
        id,
      ]);

      res.json({
        message: "Payment made successfully",
        loan: updatedLoan,
        payment: {
          ...paymentToUpdate,
          amount,
          payment_date: new Date().toISOString().split("T")[0],
          status: "paid",
        },
      });
    } catch (error) {
      console.error("Make loan payment error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get loan statistics
router.get(
  "/statistics/overview",
  authenticateToken,
  requireRole(["loan_officer", "admin"]),
  async (req, res) => {
    try {
      const stats = await db.get(`
      SELECT 
        COUNT(*) as total_loans,
        SUM(amount) as total_disbursed,
        SUM(paid_amount) as total_repaid,
        AVG(interest_rate) as avg_interest_rate,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_loans,
        COUNT(CASE WHEN status = 'defaulted' THEN 1 END) as defaulted_loans
      FROM loans
    `);

      // Get loans by type
      const loansByType = await db.all(`
      SELECT type, COUNT(*) as count, SUM(amount) as total_amount
      FROM loans
      GROUP BY type
    `);

      // Get recent loans
      const recentLoans = await db.all(`
      SELECT l.*, u.first_name, u.last_name
      FROM loans l
      LEFT JOIN users u ON l.user_id = u.id
      ORDER BY l.created_at DESC
      LIMIT 10
    `);

      res.json({
        statistics: stats,
        loansByType,
        recentLoans,
      });
    } catch (error) {
      console.error("Get loan statistics error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get my loans (for members)
router.get("/my-loans", authenticateToken, async (req, res) => {
  try {
    const loans = await db.all(
      `
      SELECT l.*, g.name as group_name
      FROM loans l
      LEFT JOIN groups g ON l.group_id = g.id
      WHERE l.user_id = ?
      ORDER BY l.created_at DESC
    `,
      [req.user.id]
    );

    res.json({ loans });
  } catch (error) {
    console.error("Get my loans error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get loans by loan officer
router.get(
  "/officer/my-loans",
  authenticateToken,
  requireRole(["loan_officer"]),
  async (req, res) => {
    try {
      const loans = await db.all(
        `
      SELECT l.*, u.first_name, u.last_name, u.email, g.name as group_name
      FROM loans l
      LEFT JOIN users u ON l.user_id = u.id
      LEFT JOIN groups g ON l.group_id = g.id
      WHERE l.loan_officer_id = ?
      ORDER BY l.created_at DESC
    `,
        [req.user.id]
      );

      res.json({ loans });
    } catch (error) {
      console.error("Get officer loans error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

module.exports = router;
