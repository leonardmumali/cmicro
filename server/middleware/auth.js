const jwt = require("jsonwebtoken");
const db = require("../database/database");

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" });
    }
    req.user = user;
    next();
  });
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }

    next();
  };
};

const requireGroupMember = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    const member = await db.get(
      'SELECT * FROM group_members WHERE group_id = ? AND user_id = ? AND status = "active"',
      [groupId, userId]
    );

    if (!member) {
      return res
        .status(403)
        .json({ error: "You are not a member of this group" });
    }

    req.groupMember = member;
    next();
  } catch (error) {
    res.status(500).json({ error: "Error checking group membership" });
  }
};

const requireGroupLeader = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    const group = await db.get(
      "SELECT * FROM groups WHERE id = ? AND leader_id = ?",
      [groupId, userId]
    );

    if (!group) {
      return res
        .status(403)
        .json({ error: "You are not the leader of this group" });
    }

    req.group = group;
    next();
  } catch (error) {
    res.status(500).json({ error: "Error checking group leadership" });
  }
};

const requireLoanOfficer = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    const group = await db.get(
      "SELECT * FROM groups WHERE id = ? AND loan_officer_id = ?",
      [groupId, userId]
    );

    if (!group) {
      return res
        .status(403)
        .json({ error: "You are not the loan officer for this group" });
    }

    req.group = group;
    next();
  } catch (error) {
    res.status(500).json({ error: "Error checking loan officer assignment" });
  }
};

module.exports = {
  authenticateToken,
  requireRole,
  requireGroupMember,
  requireGroupLeader,
  requireLoanOfficer,
};
