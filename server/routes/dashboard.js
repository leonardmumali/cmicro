const express = require("express");
const db = require("../database/database");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// Get dashboard overview
router.get("/overview", authenticateToken, async (req, res) => {
  try {
    let overview = {};

    if (req.user.role === "admin") {
      // Admin dashboard
      const totalUsers = await db.get("SELECT COUNT(*) as count FROM users");
      const totalGroups = await db.get("SELECT COUNT(*) as count FROM groups");
      const totalLoans = await db.get("SELECT COUNT(*) as count FROM loans");
      const totalAccounts = await db.get(
        "SELECT COUNT(*) as count FROM accounts"
      );

      const activeLoans = await db.get(`
        SELECT COUNT(*) as count, SUM(amount) as total_amount 
        FROM loans WHERE status = 'active'
      `);

      const recentTransactions = await db.all(`
        SELECT t.*, a.account_name, u.first_name, u.last_name
        FROM transactions t
        LEFT JOIN accounts a ON t.account_id = a.id
        LEFT JOIN users u ON t.created_by = u.id
        ORDER BY t.created_at DESC
        LIMIT 10
      `);

      overview = {
        totalUsers: totalUsers.count,
        totalGroups: totalGroups.count,
        totalLoans: totalLoans.count,
        totalAccounts: totalAccounts.count,
        activeLoans: activeLoans.count,
        totalLoanAmount: activeLoans.total_amount || 0,
        recentTransactions,
      };
    } else if (req.user.role === "loan_officer") {
      // Loan officer dashboard
      const myGroups = await db.all(
        `
        SELECT COUNT(*) as count FROM groups WHERE loan_officer_id = ?
      `,
        [req.user.id]
      );

      const myLoans = await db.all(
        `
        SELECT COUNT(*) as count, SUM(amount) as total_amount 
        FROM loans WHERE loan_officer_id = ?
      `,
        [req.user.id]
      );

      const pendingLoans = await db.get(
        `
        SELECT COUNT(*) as count FROM loans 
        WHERE loan_officer_id = ? AND status = 'pending'
      `,
        [req.user.id]
      );

      overview = {
        myGroups: myGroups[0].count,
        myLoans: myLoans[0].count,
        totalLoanAmount: myLoans[0].total_amount || 0,
        pendingLoans: pendingLoans.count,
      };
    } else {
      // Member dashboard
      const myAccounts = await db.all(
        `
        SELECT COUNT(*) as count, SUM(balance) as total_balance 
        FROM accounts WHERE user_id = ?
      `,
        [req.user.id]
      );

      const myLoans = await db.all(
        `
        SELECT COUNT(*) as count, SUM(remaining_balance) as total_remaining 
        FROM loans WHERE user_id = ?
      `,
        [req.user.id]
      );

      const myGroups = await db.all(
        `
        SELECT COUNT(*) as count FROM group_members 
        WHERE user_id = ? AND status = 'active'
      `,
        [req.user.id]
      );

      const recentTransactions = await db.all(`
        SELECT t.*, a.account_name
        FROM transactions t
        INNER JOIN accounts a ON t.account_id = a.id
        WHERE a.user_id = ?
        ORDER BY t.created_at DESC
        LIMIT 10
      `);

      overview = {
        myAccounts: myAccounts[0].count,
        totalBalance: myAccounts[0].total_balance || 0,
        myLoans: myLoans[0].count,
        totalRemaining: myLoans[0].total_remaining || 0,
        myGroups: myGroups[0].count,
        recentTransactions,
      };
    }

    res.json({ overview });
  } catch (error) {
    console.error("Get dashboard overview error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get statistics by period
router.get("/statistics", authenticateToken, async (req, res) => {
  try {
    const { period = "month" } = req.query;
    let dateFilter = "";

    if (period === "month") {
      dateFilter = 'AND created_at >= date("now", "-1 month")';
    } else if (period === "quarter") {
      dateFilter = 'AND created_at >= date("now", "-3 months")';
    } else if (period === "year") {
      dateFilter = 'AND created_at >= date("now", "-1 year")';
    }

    let statistics = {};

    if (req.user.role === "admin") {
      // Admin statistics
      const userStats = await db.get(`
        SELECT COUNT(*) as total, 
               COUNT(CASE WHEN role = 'member' THEN 1 END) as members,
               COUNT(CASE WHEN role = 'loan_officer' THEN 1 END) as loan_officers
        FROM users WHERE status = 'active' ${dateFilter}
      `);

      const loanStats = await db.get(`
        SELECT COUNT(*) as total,
               SUM(amount) as total_amount,
               AVG(interest_rate) as avg_interest_rate
        FROM loans ${dateFilter}
      `);

      const transactionStats = await db.get(`
        SELECT COUNT(*) as total,
               SUM(amount) as total_amount,
               AVG(amount) as avg_amount
        FROM transactions WHERE status = 'completed' ${dateFilter}
      `);

      statistics = {
        users: userStats,
        loans: loanStats,
        transactions: transactionStats,
      };
    } else if (req.user.role === "loan_officer") {
      // Loan officer statistics
      const loanStats = await db.get(
        `
        SELECT COUNT(*) as total,
               SUM(amount) as total_amount,
               COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending
        FROM loans WHERE loan_officer_id = ? ${dateFilter}
      `,
        [req.user.id]
      );

      const groupStats = await db.get(
        `
        SELECT COUNT(*) as total_groups,
               SUM(current_members) as total_members
        FROM groups WHERE loan_officer_id = ? ${dateFilter}
      `,
        [req.user.id]
      );

      statistics = {
        loans: loanStats,
        groups: groupStats,
      };
    } else {
      // Member statistics
      const accountStats = await db.get(
        `
        SELECT COUNT(*) as total_accounts,
               SUM(balance) as total_balance
        FROM accounts WHERE user_id = ? ${dateFilter}
      `,
        [req.user.id]
      );

      const loanStats = await db.get(
        `
        SELECT COUNT(*) as total_loans,
               SUM(remaining_balance) as total_remaining
        FROM loans WHERE user_id = ? ${dateFilter}
      `,
        [req.user.id]
      );

      const transactionStats = await db.get(
        `
        SELECT COUNT(*) as total_transactions,
               SUM(amount) as total_amount
        FROM transactions t
        INNER JOIN accounts a ON t.account_id = a.id
        WHERE a.user_id = ? AND t.status = 'completed' ${dateFilter}
      `,
        [req.user.id]
      );

      statistics = {
        accounts: accountStats,
        loans: loanStats,
        transactions: transactionStats,
      };
    }

    res.json({ statistics });
  } catch (error) {
    console.error("Get dashboard statistics error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get recent activity
router.get("/recent-activity", authenticateToken, async (req, res) => {
  try {
    let activities = [];

    if (req.user.role === "admin") {
      // Get recent activities across the system
      const recentLoans = await db.all(`
        SELECT l.*, u.first_name, u.last_name
        FROM loans l
        LEFT JOIN users u ON l.user_id = u.id
        ORDER BY l.created_at DESC
        LIMIT 5
      `);

      const recentGroups = await db.all(`
        SELECT g.*, u.first_name, u.last_name
        FROM groups g
        LEFT JOIN users u ON g.leader_id = u.id
        ORDER BY g.created_at DESC
        LIMIT 5
      `);

      activities = [
        ...recentLoans.map((loan) => ({
          type: "loan",
          data: loan,
          timestamp: loan.created_at,
        })),
        ...recentGroups.map((group) => ({
          type: "group",
          data: group,
          timestamp: group.created_at,
        })),
      ];
    } else if (req.user.role === "loan_officer") {
      // Get activities for loan officer's groups
      const recentLoans = await db.all(`
        SELECT l.*, u.first_name, u.last_name
        FROM loans l
        LEFT JOIN users u ON l.user_id = u.id
        WHERE l.loan_officer_id = ?
        ORDER BY l.created_at DESC
        LIMIT 10
      `);

      activities = recentLoans.map((loan) => ({
        type: "loan",
        data: loan,
        timestamp: loan.created_at,
      }));
    } else {
      // Get member's recent activities
      const recentTransactions = await db.all(`
        SELECT t.*, a.account_name
        FROM transactions t
        INNER JOIN accounts a ON t.account_id = a.id
        WHERE a.user_id = ?
        ORDER BY t.created_at DESC
        LIMIT 10
      `);

      const recentLoans = await db.all(`
        SELECT * FROM loans 
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 5
      `);

      activities = [
        ...recentTransactions.map((transaction) => ({
          type: "transaction",
          data: transaction,
          timestamp: transaction.created_at,
        })),
        ...recentLoans.map((loan) => ({
          type: "loan",
          data: loan,
          timestamp: loan.created_at,
        })),
      ];
    }

    // Sort activities by timestamp
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({ activities: activities.slice(0, 10) });
  } catch (error) {
    console.error("Get recent activity error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
