const express = require("express");
const { authenticateToken } = require("../middleware/auth");
const db = require("../database/database");

const router = express.Router();

// Get group messages
router.get("/group/:groupId/messages", authenticateToken, async (req, res) => {
  try {
    const { groupId } = req.params;
    
    // Check if user is member of the group
    const membership = await db.get(
      "SELECT * FROM group_members WHERE group_id = ? AND user_id = ?",
      [groupId, req.user.id]
    );

    if (!membership) {
      return res.status(403).json({ error: "Not a member of this group" });
    }

    const messages = await db.all(`
      SELECT 
        m.*,
        u.first_name,
        u.last_name
      FROM group_messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.group_id = ?
      ORDER BY m.created_at ASC
    `, [groupId]);

    res.json({ messages });
  } catch (error) {
    console.error("Error fetching group messages:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get private messages
router.get("/private/:userId/messages", authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const messages = await db.all(`
      SELECT 
        m.*,
        u.first_name,
        u.last_name
      FROM private_messages m
      JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = ? AND m.receiver_id = ?)
         OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC
    `, [currentUserId, userId, userId, currentUserId]);

    res.json({ messages });
  } catch (error) {
    console.error("Error fetching private messages:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Save group message
router.post("/group/:groupId/messages", authenticateToken, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { content } = req.body;
    const senderId = req.user.id;

    // Check if user is member of the group
    const membership = await db.get(
      "SELECT * FROM group_members WHERE group_id = ? AND user_id = ?",
      [groupId, senderId]
    );

    if (!membership) {
      return res.status(403).json({ error: "Not a member of this group" });
    }

    const result = await db.run(`
      INSERT INTO group_messages (group_id, sender_id, content, created_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `, [groupId, senderId, content]);

    const message = await db.get(`
      SELECT 
        m.*,
        u.first_name,
        u.last_name
      FROM group_messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = ?
    `, [result.id]);

    res.status(201).json({ message });
  } catch (error) {
    console.error("Error saving group message:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Save private message
router.post("/private/:userId/messages", authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { content } = req.body;
    const senderId = req.user.id;

    const result = await db.run(`
      INSERT INTO private_messages (sender_id, receiver_id, content, created_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `, [senderId, userId, content]);

    const message = await db.get(`
      SELECT 
        m.*,
        u.first_name,
        u.last_name
      FROM private_messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = ?
    `, [result.id]);

    res.status(201).json({ message });
  } catch (error) {
    console.error("Error saving private message:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get online users
router.get("/online-users", authenticateToken, async (req, res) => {
  try {
    const onlineUsers = await db.all(`
      SELECT id, first_name, last_name, last_seen
      FROM users 
      WHERE last_seen > datetime('now', '-5 minutes')
      AND id != ?
    `, [req.user.id]);

    res.json({ onlineUsers });
  } catch (error) {
    console.error("Error fetching online users:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update user's last seen
router.put("/last-seen", authenticateToken, async (req, res) => {
  try {
    await db.run(`
      UPDATE users 
      SET last_seen = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [req.user.id]);

    res.json({ message: "Last seen updated" });
  } catch (error) {
    console.error("Error updating last seen:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router; 