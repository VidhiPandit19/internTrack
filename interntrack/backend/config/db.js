const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'interntrack',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00',
});

const initializeDatabase = async () => {
  const connection = await pool.getConnection();
  try {
    const columnExists = async (tableName, columnName) => {
      const [rows] = await connection.execute(
        `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
        [process.env.DB_NAME || 'interntrack', tableName, columnName]
      );
      return rows.length > 0;
    };

    const indexExists = async (tableName, indexName) => {
      const [rows] = await connection.execute(
        `SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1`,
        [process.env.DB_NAME || 'interntrack', tableName, indexName]
      );
      return rows.length > 0;
    };

    // Create Users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('student', 'mentor', 'admin') NOT NULL DEFAULT 'student',
        universityId VARCHAR(100),
        department VARCHAR(255),
        mentorId INT NULL,
        status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
        emailVerified BOOLEAN DEFAULT FALSE,
        otp VARCHAR(10) NULL,
        otpExpiry DATETIME NULL,
        resetToken VARCHAR(255) NULL,
        resetTokenExpiry DATETIME NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (mentorId) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    // Create WeeklyLogs table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS weekly_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL,
        weekNumber INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        file VARCHAR(500) NULL,
        fileName VARCHAR(255) NULL,
        status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
        feedback TEXT NULL,
        marks INT NULL DEFAULT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create Internships table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS internships (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL UNIQUE,
        companyName VARCHAR(255) NOT NULL,
        companyWebsite VARCHAR(255),
        companyAddress TEXT,
        companyCity VARCHAR(100),
        companyState VARCHAR(100),
        companyCountry VARCHAR(100) DEFAULT 'India',
        companyType ENUM('startup','mnc','government','ngo','other') NOT NULL,
        companySector VARCHAR(100),
        internshipRole VARCHAR(255) NOT NULL,
        internshipProject TEXT NOT NULL,
        internshipMode ENUM('onsite','remote','hybrid') NOT NULL,
        startDate DATE NOT NULL,
        endDate DATE NOT NULL,
        stipend DECIMAL(10,2) DEFAULT 0,
        stipendCurrency VARCHAR(10) DEFAULT 'INR',
        industryMentorName VARCHAR(255) NOT NULL,
        industryMentorEmail VARCHAR(255),
        industryMentorPhone VARCHAR(20),
        industryMentorDesig VARCHAR(255),
        offerLetterFile VARCHAR(500) NOT NULL,
        offerLetterFileName VARCHAR(255) NOT NULL,
        offerLetterSize INT,
        status ENUM('pending','mentor_approved','mentor_rejected','admin_approved','admin_rejected') DEFAULT 'pending',
        mentorVerifiedAt DATETIME,
        mentorVerifiedBy INT,
        mentorRemarks TEXT,
        adminVerifiedAt DATETIME,
        adminVerifiedBy INT,
        adminRemarks TEXT,
        resubmissionCount INT NOT NULL DEFAULT 0,
        submittedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (mentorVerifiedBy) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (adminVerifiedBy) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    // Create Internship Timeline table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS internship_timeline (
        id INT AUTO_INCREMENT PRIMARY KEY,
        internshipId INT NOT NULL,
        actorId INT NOT NULL,
        actorRole ENUM('student','mentor','admin') NOT NULL,
        action VARCHAR(100) NOT NULL,
        remarks TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (internshipId) REFERENCES internships(id) ON DELETE CASCADE,
        FOREIGN KEY (actorId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create Student Evaluations table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS student_evaluations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL UNIQUE,
        internshipId INT NULL,
        mentorId INT NOT NULL,
        technicalSkills INT NOT NULL,
        communication INT NOT NULL,
        punctuality INT NOT NULL,
        problemSolving INT NOT NULL,
        internalMarks DECIMAL(5,2) NOT NULL,
        externalMarks DECIMAL(5,2) NOT NULL,
        totalMarks DECIMAL(5,2) NOT NULL,
        grade CHAR(1) NOT NULL,
        attendancePercent DECIMAL(5,2) NOT NULL,
        overallRecommendation VARCHAR(255) NULL,
        mentorOverallFeedback TEXT NULL,
        finalizedAt DATETIME NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (internshipId) REFERENCES internships(id) ON DELETE SET NULL,
        FOREIGN KEY (mentorId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Extend weekly logs schema for internship linkage and file metadata
    if (!(await columnExists('weekly_logs', 'internshipId'))) {
      await connection.execute('ALTER TABLE weekly_logs ADD COLUMN internshipId INT AFTER studentId');
    }
    if (!(await columnExists('weekly_logs', 'fileSize'))) {
      await connection.execute('ALTER TABLE weekly_logs ADD COLUMN fileSize INT NULL');
    }
    if (!(await columnExists('weekly_logs', 'fileType'))) {
      await connection.execute('ALTER TABLE weekly_logs ADD COLUMN fileType VARCHAR(50) NULL');
    }
    if (!(await columnExists('weekly_logs', 'internshipMentorReviewed'))) {
      await connection.execute('ALTER TABLE weekly_logs ADD COLUMN internshipMentorReviewed BOOLEAN NOT NULL DEFAULT FALSE');
    }
    if (!(await columnExists('weekly_logs', 'reviewedAt'))) {
      await connection.execute('ALTER TABLE weekly_logs ADD COLUMN reviewedAt DATETIME NULL');
    }
    if (!(await columnExists('weekly_logs', 'rejectionDeadlineAt'))) {
      await connection.execute('ALTER TABLE weekly_logs ADD COLUMN rejectionDeadlineAt DATETIME NULL');
    }

    await connection.execute(
      'UPDATE weekly_logs SET file = "legacy-missing-file" WHERE file IS NULL OR file = ""'
    );
    await connection.execute(
      'UPDATE weekly_logs SET fileName = "legacy-missing-file" WHERE fileName IS NULL OR fileName = ""'
    );

    try {
      await connection.execute('ALTER TABLE weekly_logs MODIFY COLUMN file VARCHAR(500) NOT NULL');
      await connection.execute('ALTER TABLE weekly_logs MODIFY COLUMN fileName VARCHAR(255) NOT NULL');
    } catch (e) {
      console.warn('weekly_logs file column strict mode update skipped:', e.message);
    }

    if (await columnExists('weekly_logs', 'internshipId')) {
      const [fkRows] = await connection.execute(
        `SELECT 1 FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'weekly_logs' AND COLUMN_NAME = 'internshipId'
         AND REFERENCED_TABLE_NAME = 'internships' LIMIT 1`,
        [process.env.DB_NAME || 'interntrack']
      );
      if (!fkRows.length) {
        await connection.execute(
          'ALTER TABLE weekly_logs ADD CONSTRAINT fk_weekly_logs_internship FOREIGN KEY (internshipId) REFERENCES internships(id) ON DELETE CASCADE'
        );
      }
    }

    if (!(await indexExists('weekly_logs', 'uq_weekly_logs_student_week'))) {
      await connection.execute(
        'ALTER TABLE weekly_logs ADD CONSTRAINT uq_weekly_logs_student_week UNIQUE (studentId, weekNumber)'
      );
    }

    // Create Notifications table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type ENUM('info', 'success', 'warning', 'error') DEFAULT 'info',
        isRead BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create default admin if not exists
    const bcrypt = require('bcryptjs');
    const [admins] = await connection.execute(
      'SELECT id FROM users WHERE role = "admin" LIMIT 1'
    );
    if (admins.length === 0) {
      const hashedPassword = await bcrypt.hash('Admin@123', 12);
      await connection.execute(
        `INSERT INTO users (name, email, password, role, status, emailVerified) 
         VALUES (?, ?, ?, 'admin', 'approved', TRUE)`,
        ['System Admin', 'admin@university.edu', hashedPassword]
      );
      console.log('✅ Default admin created: admin@university.edu / Admin@123');
    }

    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = { pool, initializeDatabase };
