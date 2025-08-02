const express = require("express");
const { body, validationResult } = require("express-validator");
const db = require("../database/database");
const { authenticateToken, requireGroupLeader } = require("../middleware/auth");
const moment = require("moment");

const router = express.Router();

// Get all meetings for a group
router.get("/group/:groupId", authenticateToken, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { status, limit = 20 } = req.query;

    let sql = `
      SELECT m.*, u.first_name as created_by_name, u.last_name as created_by_last_name
      FROM meetings m
      LEFT JOIN users u ON m.created_by = u.id
      WHERE m.group_id = ?
    `;
    const params = [groupId];

    if (status) {
      sql += " AND m.status = ?";
      params.push(status);
    }

    sql += " ORDER BY m.meeting_date DESC";

    if (limit) {
      sql += " LIMIT ?";
      params.push(parseInt(limit));
    }

    const meetings = await db.all(sql, params);

    res.json({ meetings });
  } catch (error) {
    console.error("Get meetings error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get single meeting with details
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Get meeting details
    const meeting = await db.get(
      `
      SELECT m.*, u.first_name as created_by_name, u.last_name as created_by_last_name
      FROM meetings m
      LEFT JOIN users u ON m.created_by = u.id
      WHERE m.id = ?
    `,
      [id]
    );

    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    // Get attendance
    const attendance = await db.all(
      `
      SELECT ma.*, u.first_name, u.last_name, u.email, u.phone
      FROM meeting_attendance ma
      INNER JOIN users u ON ma.user_id = u.id
      WHERE ma.meeting_id = ?
      ORDER BY u.first_name, u.last_name
    `,
      [id]
    );

    res.json({
      meeting,
      attendance,
    });
  } catch (error) {
    console.error("Get meeting error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create new meeting
router.post(
  "/",
  authenticateToken,
  requireGroupLeader,
  [
    body("groupId").isInt().withMessage("Valid group ID is required"),
    body("meetingDate")
      .isISO8601()
      .withMessage("Valid meeting date is required"),
    body("meetingTime")
      .optional()
      .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage("Valid time format required (HH:MM)"),
    body("location")
      .optional()
      .notEmpty()
      .withMessage("Location cannot be empty"),
    body("agenda").optional().notEmpty().withMessage("Agenda cannot be empty"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { groupId, meetingDate, meetingTime, location, agenda } = req.body;

      // Check if user is the group leader
      const group = await db.get(
        "SELECT * FROM groups WHERE id = ? AND leader_id = ?",
        [groupId, req.user.id]
      );

      if (!group) {
        return res
          .status(403)
          .json({ error: "You are not the leader of this group" });
      }

      // Create meeting
      const result = await db.run(
        `
      INSERT INTO meetings (group_id, meeting_date, meeting_time, location, agenda, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
        [groupId, meetingDate, meetingTime, location, agenda, req.user.id]
      );

      const newMeeting = await db.get("SELECT * FROM meetings WHERE id = ?", [
        result.id,
      ]);

      // Send notification to group members
      const io = req.app.get("io");
      if (io) {
        io.to(`group-${groupId}`).emit("new-notification", {
          type: "meeting_scheduled",
          title: "New Meeting Scheduled",
          message: `A new meeting has been scheduled for ${moment(
            meetingDate
          ).format("MMMM Do, YYYY")}`,
          meetingId: result.id,
        });
      }

      res.status(201).json({
        message: "Meeting created successfully",
        meeting: newMeeting,
      });
    } catch (error) {
      console.error("Create meeting error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Update meeting
router.put(
  "/:id",
  authenticateToken,
  requireGroupLeader,
  [
    body("meetingDate")
      .optional()
      .isISO8601()
      .withMessage("Valid meeting date is required"),
    body("meetingTime")
      .optional()
      .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage("Valid time format required (HH:MM)"),
    body("location")
      .optional()
      .notEmpty()
      .withMessage("Location cannot be empty"),
    body("agenda").optional().notEmpty().withMessage("Agenda cannot be empty"),
    body("minutes")
      .optional()
      .notEmpty()
      .withMessage("Minutes cannot be empty"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { meetingDate, meetingTime, location, agenda, minutes } = req.body;

      // Check if user is the group leader for this meeting
      const meeting = await db.get(
        `
      SELECT m.* FROM meetings m
      INNER JOIN groups g ON m.group_id = g.id
      WHERE m.id = ? AND g.leader_id = ?
    `,
        [id, req.user.id]
      );

      if (!meeting) {
        return res
          .status(403)
          .json({ error: "You are not authorized to update this meeting" });
      }

      await db.run(
        `
      UPDATE meetings 
      SET meeting_date = ?, meeting_time = ?, location = ?, agenda = ?, minutes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [meetingDate, meetingTime, location, agenda, minutes, id]
      );

      const updatedMeeting = await db.get(
        "SELECT * FROM meetings WHERE id = ?",
        [id]
      );

      res.json({
        message: "Meeting updated successfully",
        meeting: updatedMeeting,
      });
    } catch (error) {
      console.error("Update meeting error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Mark attendance and record savings
router.post(
  "/:id/attendance",
  authenticateToken,
  requireGroupLeader,
  [
    body("attendance").isArray().withMessage("Attendance array is required"),
    body("attendance.*.userId")
      .isInt()
      .withMessage("Valid user ID is required"),
    body("attendance.*.status")
      .isIn(["present", "absent", "late"])
      .withMessage("Valid status is required"),
    body("attendance.*.savingsAmount")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Valid savings amount is required"),
    body("attendance.*.notes")
      .optional()
      .notEmpty()
      .withMessage("Notes cannot be empty"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { attendance } = req.body;

      // Check if user is the group leader for this meeting
      const meeting = await db.get(
        `
      SELECT m.* FROM meetings m
      INNER JOIN groups g ON m.group_id = g.id
      WHERE m.id = ? AND g.leader_id = ?
    `,
        [id, req.user.id]
      );

      if (!meeting) {
        return res
          .status(403)
          .json({
            error:
              "You are not authorized to record attendance for this meeting",
          });
      }

      let totalSavings = 0;
      let attendanceCount = 0;

      // Record attendance for each member
      for (const record of attendance) {
        const { userId, status, savingsAmount = 0, notes } = record;

        // Check if user is a member of the group
        const member = await db.get(
          'SELECT * FROM group_members WHERE group_id = ? AND user_id = ? AND status = "active"',
          [meeting.group_id, userId]
        );

        if (!member) {
          continue; // Skip if not a member
        }

        // Insert or update attendance record
        await db.run(
          `
        INSERT OR REPLACE INTO meeting_attendance (meeting_id, user_id, status, savings_amount, notes)
        VALUES (?, ?, ?, ?, ?)
      `,
          [id, userId, status, savingsAmount, notes]
        );

        if (status === "present" || status === "late") {
          attendanceCount++;
          totalSavings += savingsAmount;

          // Update member's savings balance
          await db.run(
            `
          UPDATE group_members 
          SET savings_balance = savings_balance + ?
          WHERE group_id = ? AND user_id = ?
        `,
            [savingsAmount, meeting.group_id, userId]
          );

          // Create transaction record
          if (savingsAmount > 0) {
            const account = await db.get(
              'SELECT id FROM accounts WHERE user_id = ? AND type = "individual"',
              [userId]
            );

            if (account) {
              const transactionNumber = `TXN${Date.now()}${Math.floor(
                Math.random() * 1000
              )}`;
              await db.run(
                `
              INSERT INTO transactions (transaction_number, account_id, type, amount, description, status, created_by)
              VALUES (?, ?, 'savings', ?, ?, 'completed', ?)
            `,
                [
                  transactionNumber,
                  account.id,
                  savingsAmount,
                  `Savings contribution for meeting on ${meeting.meeting_date}`,
                  req.user.id,
                ]
              );

              // Update account balance
              await db.run(
                `
              UPDATE accounts 
              SET balance = balance + ?
              WHERE id = ?
            `,
                [savingsAmount, account.id]
              );
            }
          }
        }
      }

      // Update meeting with attendance count and total savings
      await db.run(
        `
      UPDATE meetings 
      SET attendance_count = ?, total_savings = ?, status = 'completed', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [attendanceCount, totalSavings, id]
      );

      const updatedMeeting = await db.get(
        "SELECT * FROM meetings WHERE id = ?",
        [id]
      );

      res.json({
        message: "Attendance recorded successfully",
        meeting: updatedMeeting,
        summary: {
          attendanceCount,
          totalSavings,
        },
      });
    } catch (error) {
      console.error("Record attendance error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get upcoming meetings
router.get("/upcoming/:groupId", authenticateToken, async (req, res) => {
  try {
    const { groupId } = req.params;
    const today = moment().format("YYYY-MM-DD");

    const meetings = await db.all(
      `
      SELECT m.*, u.first_name as created_by_name, u.last_name as created_by_last_name
      FROM meetings m
      LEFT JOIN users u ON m.created_by = u.id
      WHERE m.group_id = ? AND m.meeting_date >= ? AND m.status = 'scheduled'
      ORDER BY m.meeting_date ASC
      LIMIT 5
    `,
      [groupId, today]
    );

    res.json({ meetings });
  } catch (error) {
    console.error("Get upcoming meetings error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get meeting statistics
router.get("/statistics/:groupId", authenticateToken, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { period = "month" } = req.query;

    let dateFilter = "";
    const params = [groupId];

    if (period === "month") {
      dateFilter = 'AND m.meeting_date >= date("now", "-1 month")';
    } else if (period === "quarter") {
      dateFilter = 'AND m.meeting_date >= date("now", "-3 months")';
    } else if (period === "year") {
      dateFilter = 'AND m.meeting_date >= date("now", "-1 year")';
    }

    const stats = await db.get(
      `
      SELECT 
        COUNT(*) as total_meetings,
        AVG(m.attendance_count) as avg_attendance,
        SUM(m.total_savings) as total_savings,
        AVG(m.total_savings) as avg_savings_per_meeting
      FROM meetings m
      WHERE m.group_id = ? AND m.status = 'completed' ${dateFilter}
    `,
      params
    );

    // Get attendance trends
    const attendanceTrend = await db.all(
      `
      SELECT 
        strftime('%Y-%m', meeting_date) as month,
        AVG(attendance_count) as avg_attendance,
        SUM(total_savings) as total_savings
      FROM meetings
      WHERE group_id = ? AND status = 'completed' ${dateFilter}
      GROUP BY strftime('%Y-%m', meeting_date)
      ORDER BY month DESC
      LIMIT 6
    `,
      params
    );

    res.json({
      statistics: stats,
      attendanceTrend,
    });
  } catch (error) {
    console.error("Get meeting statistics error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Cancel meeting
router.put(
  "/:id/cancel",
  authenticateToken,
  requireGroupLeader,
  async (req, res) => {
    try {
      const { id } = req.params;

      // Check if user is the group leader for this meeting
      const meeting = await db.get(
        `
      SELECT m.* FROM meetings m
      INNER JOIN groups g ON m.group_id = g.id
      WHERE m.id = ? AND g.leader_id = ?
    `,
        [id, req.user.id]
      );

      if (!meeting) {
        return res
          .status(403)
          .json({ error: "You are not authorized to cancel this meeting" });
      }

      if (meeting.status !== "scheduled") {
        return res
          .status(400)
          .json({ error: "Only scheduled meetings can be cancelled" });
      }

      await db.run(
        `
      UPDATE meetings 
      SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
        [id]
      );

      // Send notification to group members
      const io = req.app.get("io");
      if (io) {
        io.to(`group-${meeting.group_id}`).emit("new-notification", {
          type: "meeting_cancelled",
          title: "Meeting Cancelled",
          message: `The meeting scheduled for ${moment(
            meeting.meeting_date
          ).format("MMMM Do, YYYY")} has been cancelled`,
          meetingId: id,
        });
      }

      res.json({ message: "Meeting cancelled successfully" });
    } catch (error) {
      console.error("Cancel meeting error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// Get my meetings (for group members)
router.get("/my-meetings", authenticateToken, async (req, res) => {
  try {
    const meetings = await db.all(
      `
      SELECT m.*, g.name as group_name, u.first_name as created_by_name, u.last_name as created_by_last_name
      FROM meetings m
      INNER JOIN groups g ON m.group_id = g.id
      INNER JOIN group_members gm ON g.id = gm.group_id
      LEFT JOIN users u ON m.created_by = u.id
      WHERE gm.user_id = ? AND gm.status = 'active'
      ORDER BY m.meeting_date DESC
      LIMIT 10
    `,
      [req.user.id]
    );

    res.json({ meetings });
  } catch (error) {
    console.error("Get my meetings error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
