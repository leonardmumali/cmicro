const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const bcrypt = require("bcryptjs");

class Database {
  constructor() {
    this.db = null;
  }

  initializeDatabase() {
    const dbPath = path.join(__dirname, "banking_system.db");
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error("Error opening database:", err.message);
      } else {
        console.log("Connected to SQLite database");
        this.createTables();
      }
    });
  }

  createTables() {
    // Users table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(50) NOT NULL,
        last_name VARCHAR(50) NOT NULL,
        phone VARCHAR(20),
        id_number VARCHAR(20) UNIQUE,
        date_of_birth DATE,
        gender TEXT CHECK(gender IN ('male', 'female', 'other')),
        address TEXT,
        role TEXT CHECK(role IN ('member', 'group_leader', 'loan_officer', 'admin')) DEFAULT 'member',
        status TEXT CHECK(status IN ('active', 'inactive', 'suspended')) DEFAULT 'active',
        profile_image VARCHAR(255),
        last_seen DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Groups table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(100) NOT NULL,
        type TEXT CHECK(type IN ('self_help', 'women', 'youth', 'business')) NOT NULL,
        description TEXT,
        meeting_day TEXT CHECK(meeting_day IN ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')),
        meeting_time TIME,
        meeting_location VARCHAR(255),
        leader_id INTEGER,
        loan_officer_id INTEGER,
        max_members INTEGER DEFAULT 30,
        current_members INTEGER DEFAULT 0,
        status TEXT CHECK(status IN ('active', 'inactive', 'suspended')) DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (leader_id) REFERENCES users (id),
        FOREIGN KEY (loan_officer_id) REFERENCES users (id)
      )
    `);

    // Group members table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS group_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        join_date DATE DEFAULT CURRENT_DATE,
        status TEXT CHECK(status IN ('active', 'inactive', 'suspended')) DEFAULT 'active',
        savings_balance DECIMAL(15,2) DEFAULT 0.00,
        loan_balance DECIMAL(15,2) DEFAULT 0.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (group_id) REFERENCES groups (id),
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(group_id, user_id)
      )
    `);

    // Accounts table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_number VARCHAR(20) UNIQUE NOT NULL,
        user_id INTEGER,
        group_id INTEGER,
        type TEXT CHECK(type IN ('individual', 'group', 'business')) NOT NULL,
        account_name VARCHAR(100) NOT NULL,
        balance DECIMAL(15,2) DEFAULT 0.00,
        currency VARCHAR(3) DEFAULT 'KES',
        status TEXT CHECK(status IN ('active', 'frozen', 'closed')) DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (group_id) REFERENCES groups (id)
      )
    `);

    // Loans table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS loans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        loan_number VARCHAR(20) UNIQUE NOT NULL,
        user_id INTEGER,
        group_id INTEGER,
        type TEXT CHECK(type IN ('individual', 'group', 'business')) NOT NULL,
        purpose VARCHAR(255),
        amount DECIMAL(15,2) NOT NULL,
        interest_rate DECIMAL(5,2) NOT NULL,
        term_months INTEGER NOT NULL,
        monthly_payment DECIMAL(15,2) NOT NULL,
        total_amount DECIMAL(15,2) NOT NULL,
        disbursed_amount DECIMAL(15,2) DEFAULT 0.00,
        paid_amount DECIMAL(15,2) DEFAULT 0.00,
        remaining_balance DECIMAL(15,2) NOT NULL,
        status TEXT CHECK(status IN ('pending', 'approved', 'disbursed', 'active', 'completed', 'defaulted')) DEFAULT 'pending',
        disbursement_date DATE,
        due_date DATE,
        loan_officer_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (group_id) REFERENCES groups (id),
        FOREIGN KEY (loan_officer_id) REFERENCES users (id)
      )
    `);

    // Loan payments table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS loan_payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        loan_id INTEGER NOT NULL,
        payment_number INTEGER NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        payment_date DATE NOT NULL,
        due_date DATE NOT NULL,
        status TEXT CHECK(status IN ('paid', 'overdue', 'pending')) DEFAULT 'pending',
        late_fee DECIMAL(15,2) DEFAULT 0.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (loan_id) REFERENCES loans (id)
      )
    `);

    // Meetings table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS meetings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id INTEGER NOT NULL,
        meeting_date DATE NOT NULL,
        meeting_time TIME,
        location VARCHAR(255),
        agenda TEXT,
        minutes TEXT,
        attendance_count INTEGER DEFAULT 0,
        total_savings DECIMAL(15,2) DEFAULT 0.00,
        status TEXT CHECK(status IN ('scheduled', 'ongoing', 'completed', 'cancelled')) DEFAULT 'scheduled',
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (group_id) REFERENCES groups (id),
        FOREIGN KEY (created_by) REFERENCES users (id)
      )
    `);

    // Meeting attendance table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS meeting_attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        meeting_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        status TEXT CHECK(status IN ('present', 'absent', 'late')) DEFAULT 'present',
        savings_amount DECIMAL(15,2) DEFAULT 0.00,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (meeting_id) REFERENCES meetings (id),
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(meeting_id, user_id)
      )
    `);

    // Transactions table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_number VARCHAR(20) UNIQUE NOT NULL,
        account_id INTEGER NOT NULL,
        type TEXT CHECK(type IN ('deposit', 'withdrawal', 'transfer', 'loan_disbursement', 'loan_payment', 'savings')) NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        description TEXT,
        reference VARCHAR(100),
        status TEXT CHECK(status IN ('pending', 'completed', 'failed', 'cancelled')) DEFAULT 'pending',
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_id) REFERENCES accounts (id),
        FOREIGN KEY (created_by) REFERENCES users (id)
      )
    `);

    // Notifications table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type TEXT CHECK(type IN ('info', 'success', 'warning', 'error')) DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )
    `);

    // Settings table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key VARCHAR(100) UNIQUE NOT NULL,
        value TEXT NOT NULL,
        description TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Group messages table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS group_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id INTEGER NOT NULL,
        sender_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (group_id) REFERENCES groups (id),
        FOREIGN KEY (sender_id) REFERENCES users (id)
      )
    `);

    // Private messages table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS private_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender_id INTEGER NOT NULL,
        receiver_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sender_id) REFERENCES users (id),
        FOREIGN KEY (receiver_id) REFERENCES users (id)
      )
    `);

    // Video rooms table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS video_rooms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id VARCHAR(10) UNIQUE NOT NULL,
        host_id INTEGER NOT NULL,
        room_name VARCHAR(100) NOT NULL,
        status TEXT CHECK(status IN ('active', 'ended')) DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        ended_at DATETIME,
        FOREIGN KEY (host_id) REFERENCES users (id)
      )
    `);

    // Video room participants table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS video_room_participants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id VARCHAR(10) NOT NULL,
        user_id INTEGER NOT NULL,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        left_at DATETIME,
        FOREIGN KEY (room_id) REFERENCES video_rooms (room_id),
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(room_id, user_id)
      )
    `);

    // Video chat messages table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS video_chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id VARCHAR(10) NOT NULL,
        sender_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (room_id) REFERENCES video_rooms (room_id),
        FOREIGN KEY (sender_id) REFERENCES users (id)
      )
    `);

    console.log("Database tables created successfully");
    this.migrateDatabase();
    this.insertDefaultData();
  }

  migrateDatabase() {
    // Add last_seen column to users table if it doesn't exist
    this.db.run(
      `
      ALTER TABLE users ADD COLUMN last_seen DATETIME
    `,
      [],
      (err) => {
        if (err && !err.message.includes("duplicate column name")) {
          console.log("Migration: last_seen column already exists");
        } else {
          console.log("Migration: Added last_seen column to users table");
        }
      }
    );

    // Add profile_image column to users table if it doesn't exist
    this.db.run(
      `
      ALTER TABLE users ADD COLUMN profile_image VARCHAR(255)
    `,
      [],
      (err) => {
        if (err && !err.message.includes("duplicate column name")) {
          console.log("Migration: profile_image column already exists");
        } else {
          console.log("Migration: Added profile_image column to users table");
        }
      }
    );
  }

  insertDefaultData() {
    // Insert default admin user
    const adminPassword = bcrypt.hashSync("admin123", 10);
    this.db.run(
      `
      INSERT OR IGNORE INTO users (username, email, password, first_name, last_name, role)
      VALUES ('admin', 'admin@microfinance.com', ?, 'System', 'Administrator', 'admin')
    `,
      [adminPassword]
    );

    // Insert default settings
    const defaultSettings = [
      ["default_interest_rate", "12.5", "Default loan interest rate (%)"],
      ["min_savings_amount", "100", "Minimum savings amount per meeting"],
      ["max_loan_amount", "50000", "Maximum loan amount for individuals"],
      ["group_max_loan_amount", "200000", "Maximum loan amount for groups"],
      ["meeting_reminder_hours", "24", "Hours before meeting to send reminder"],
    ];

    defaultSettings.forEach(([key, value, description]) => {
      this.db.run(
        `
        INSERT OR IGNORE INTO settings (key, value, description)
        VALUES (?, ?, ?)
      `,
        [key, value, description]
      );
    });

    console.log("Default data inserted successfully");
  }

  // Helper methods for database operations
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
}

module.exports = new Database();
