const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const http = require("http");
const socketIo = require("socket.io");
const path = require("path");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

const db = require("./database/database");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const groupRoutes = require("./routes/groups");
const accountRoutes = require("./routes/accounts");
const loanRoutes = require("./routes/loans");
const meetingRoutes = require("./routes/meetings");
const transactionRoutes = require("./routes/transactions");
const dashboardRoutes = require("./routes/dashboard");
const chatRoutes = require("./routes/chat");

const app = express();
const server = http.createServer(app);

// Trust proxy for rate limiting
app.set("trust proxy", 1);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
});

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Static files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Database initialization
db.initializeDatabase();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/loans", loanRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/chat", chatRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Micro-Finance Banking System API is running",
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Something went wrong!",
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Internal server error",
  });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Socket.IO connection handling
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error("Authentication error"));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.userId = decoded.id;
    socket.userRole = decoded.role;
    socket.userName = `${decoded.firstName} ${decoded.lastName}`;
    next();
  } catch (error) {
    return next(new Error("Authentication error"));
  }
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id, "User ID:", socket.userId);

  // Update user's last seen
  db.run("UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?", [
    socket.userId,
  ]);

  // Notify other users that this user is online
  socket.broadcast.emit("user-online", socket.userId);

  // Join user to their group rooms
  socket.on("join-groups", async (groupIds) => {
    for (const groupId of groupIds) {
      socket.join(`group-${groupId}`);
      console.log(`User ${socket.userId} joined group: ${groupId}`);
    }
  });

  // Handle group messages
  socket.on("send-group-message", async (data) => {
    try {
      // Save message to database
      const result = await db.run(
        `
        INSERT INTO group_messages (group_id, sender_id, content, created_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `,
        [data.groupId, socket.userId, data.content]
      );

      const messageData = {
        id: result.id,
        groupId: data.groupId,
        senderId: socket.userId,
        senderName: socket.userName,
        content: data.content,
        timestamp: new Date().toISOString(),
      };

      // Broadcast to all users in the group
      io.to(`group-${data.groupId}`).emit("group-message", messageData);
    } catch (error) {
      console.error("Error handling group message:", error);
    }
  });

  // Handle private messages
  socket.on("send-private-message", async (data) => {
    try {
      // Save message to database
      const result = await db.run(
        `
        INSERT INTO private_messages (sender_id, receiver_id, content, created_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `,
        [socket.userId, data.receiverId, data.content]
      );

      const messageData = {
        id: result.id,
        senderId: socket.userId,
        receiverId: data.receiverId,
        senderName: socket.userName,
        content: data.content,
        timestamp: new Date().toISOString(),
      };

      // Send to receiver
      io.to(`user-${data.receiverId}`).emit("private-message", messageData);
      // Send back to sender for confirmation
      socket.emit("private-message", messageData);
    } catch (error) {
      console.error("Error handling private message:", error);
    }
  });

  // Join user to their personal room
  socket.join(`user-${socket.userId}`);

  // Handle real-time notifications
  socket.on("send-notification", (data) => {
    io.to(`group-${data.groupId}`).emit("new-notification", data);
  });

  // Handle typing indicators
  socket.on("typing-start", (data) => {
    if (data.type === "group") {
      socket.to(`group-${data.groupId}`).emit("user-typing", {
        userId: socket.userId,
        userName: socket.userName,
        type: "group",
        groupId: data.groupId,
      });
    } else {
      socket.to(`user-${data.receiverId}`).emit("user-typing", {
        userId: socket.userId,
        userName: socket.userName,
        type: "private",
        receiverId: data.receiverId,
      });
    }
  });

  socket.on("typing-stop", (data) => {
    if (data.type === "group") {
      socket.to(`group-${data.groupId}`).emit("user-stop-typing", {
        userId: socket.userId,
        type: "group",
        groupId: data.groupId,
      });
    } else {
      socket.to(`user-${data.receiverId}`).emit("user-stop-typing", {
        userId: socket.userId,
        userName: socket.userName,
        type: "private",
        receiverId: data.receiverId,
      });
    }
  });

  // Video Conferencing Events
  socket.on("create-room", async (data) => {
    try {
      const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
      socket.join(`room-${roomId}`);
      socket.roomId = roomId;

      // Save room to database
      await db.run(
        `
        INSERT INTO video_rooms (room_id, host_id, room_name, created_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `,
        [roomId, socket.userId, data?.roomName || "Meeting"]
      );

      socket.emit("room-created", { roomId });
      console.log(`Room created: ${roomId} by user ${socket.userId}`);
    } catch (error) {
      console.error("Error creating room:", error);
      socket.emit("room-error", { message: "Failed to create room" });
    }
  });

  socket.on("join-room", async (data) => {
    try {
      const roomId = data.roomId;
      socket.join(`room-${roomId}`);
      socket.roomId = roomId;

      // Get room info
      const room = await db.get("SELECT * FROM video_rooms WHERE room_id = ?", [
        roomId,
      ]);
      if (!room) {
        socket.emit("room-error", { message: "Room not found" });
        return;
      }

      // Get participants
      const participants = await db.all(
        `
        SELECT u.id, u.firstName, u.lastName, vr.host_id
        FROM video_room_participants vrp
        JOIN users u ON vrp.user_id = u.id
        JOIN video_rooms vr ON vrp.room_id = vr.room_id
        WHERE vrp.room_id = ?
      `,
        [roomId]
      );

      // Add current user to participants
      await db.run(
        `
        INSERT OR REPLACE INTO video_room_participants (room_id, user_id, joined_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
      `,
        [roomId, socket.userId]
      );

      const userData = {
        id: socket.userId,
        name: socket.userName,
        isHost: room.host_id === socket.userId,
      };

      // Notify other participants
      socket.to(`room-${roomId}`).emit("user-joined-room", { user: userData });

      // Send current participants to the new user
      socket.emit("room-joined", {
        roomId,
        participants: participants.map((p) => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          isHost: p.host_id === p.id,
        })),
      });

      console.log(`User ${socket.userId} joined room: ${roomId}`);
    } catch (error) {
      console.error("Error joining room:", error);
      socket.emit("room-error", { message: "Failed to join room" });
    }
  });

  socket.on("leave-room", async (data) => {
    try {
      const roomId = data.roomId;
      socket.leave(`room-${roomId}`);

      // Remove from participants
      await db.run(
        `
        DELETE FROM video_room_participants 
        WHERE room_id = ? AND user_id = ?
      `,
        [roomId, socket.userId]
      );

      // Notify other participants
      socket.to(`room-${roomId}`).emit("user-left-room", {
        userId: socket.userId,
        userName: socket.userName,
      });

      socket.roomId = null;
      console.log(`User ${socket.userId} left room: ${roomId}`);
    } catch (error) {
      console.error("Error leaving room:", error);
    }
  });

  // WebRTC Signaling
  socket.on("offer", (data) => {
    socket.to(`room-${data.roomId}`).emit("offer", {
      from: socket.userId,
      offer: data.offer,
    });
  });

  socket.on("answer", (data) => {
    socket.to(`room-${data.roomId}`).emit("answer", {
      from: socket.userId,
      answer: data.answer,
    });
  });

  socket.on("ice-candidate", (data) => {
    socket.to(`room-${data.roomId}`).emit("ice-candidate", {
      from: socket.userId,
      candidate: data.candidate,
    });
  });

  // Video Chat Messages
  socket.on("video-chat-message", async (data) => {
    try {
      const result = await db.run(
        `
        INSERT INTO video_chat_messages (room_id, sender_id, content, created_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `,
        [data.roomId, socket.userId, data.content]
      );

      const messageData = {
        id: result.id,
        roomId: data.roomId,
        senderId: socket.userId,
        senderName: socket.userName,
        content: data.content,
        timestamp: new Date().toISOString(),
      };

      io.to(`room-${data.roomId}`).emit("video-chat-message", messageData);
    } catch (error) {
      console.error("Error handling video chat message:", error);
    }
  });

  // Screen Sharing
  socket.on("screen-share-started", (data) => {
    socket.to(`room-${data.roomId}`).emit("screen-share-started", {
      userId: socket.userId,
      userName: socket.userName,
    });
  });

  socket.on("screen-share-stopped", (data) => {
    socket.to(`room-${data.roomId}`).emit("screen-share-stopped", {
      userId: socket.userId,
      userName: socket.userName,
    });
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
    // Update user's last seen
    db.run("UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?", [
      socket.userId,
    ]);
    // Notify other users that this user is offline
    socket.broadcast.emit("user-offline", socket.userId);

    // Leave video room if in one
    if (socket.roomId) {
      socket.to(`room-${socket.roomId}`).emit("user-left-room", {
        userId: socket.userId,
        userName: socket.userName,
      });
    }
  });
});

// Make io available to routes
app.set("io", io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Database initialized successfully`);
  console.log(`🔗 API available at http://localhost:${PORT}/api`);
});

module.exports = app;
