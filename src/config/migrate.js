const mysql = require("mysql2/promise");
require("dotenv").config();


const migrate = async () => {
  let connection;
  try {
    // Connect without selecting a database first
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });

    // Ensure database exists
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    console.log(`✅ Database '${process.env.DB_NAME}' ensured`);

    // Switch to that database
    await connection.query(`USE \`${process.env.DB_NAME}\``);

    // ── Table 1: github_profiles ──
    await connection.query(`
      CREATE TABLE IF NOT EXISTS github_profiles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        github_id BIGINT,
        name VARCHAR(255),
        bio TEXT,
        avatar_url VARCHAR(500),
        profile_url VARCHAR(500),
        blog VARCHAR(500),
        company VARCHAR(255),
        location VARCHAR(255),
        email VARCHAR(255),
        twitter_username VARCHAR(100),
        hireable BOOLEAN DEFAULT NULL,
        public_repos INT DEFAULT 0,
        public_gists INT DEFAULT 0,
        followers INT DEFAULT 0,
        following INT DEFAULT 0,
        account_type ENUM('User','Organization') DEFAULT 'User',
        site_admin BOOLEAN DEFAULT FALSE,
        github_created_at DATETIME,
        github_updated_at DATETIME,
        total_stars INT DEFAULT 0,
        total_forks INT DEFAULT 0,
        total_watchers INT DEFAULT 0,
        total_open_issues INT DEFAULT 0,
        primary_language VARCHAR(100),
        languages_used JSON,
        top_repos JSON,
        avg_stars_per_repo DECIMAL(8,2) DEFAULT 0,
        avg_forks_per_repo DECIMAL(8,2) DEFAULT 0,
        follower_following_ratio DECIMAL(10,4) DEFAULT 0,
        profile_score INT DEFAULT 0,
        analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_username (username),
        INDEX idx_analyzed_at (analyzed_at),
        INDEX idx_profile_score (profile_score)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log("✅ Table 'github_profiles' ensured");

    // ── Table 2: analysis_history ──
    await connection.query(`
      CREATE TABLE IF NOT EXISTS analysis_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        profile_id INT NOT NULL,
        username VARCHAR(100) NOT NULL,
        snapshot JSON NOT NULL,
        analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (profile_id) REFERENCES github_profiles(id) ON DELETE CASCADE,
        INDEX idx_profile_id (profile_id),
        INDEX idx_username (username)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log("✅ Table 'analysis_history' ensured");

    // ── Table 3: api_request_logs ──
    await connection.query(`
      CREATE TABLE IF NOT EXISTS api_request_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        endpoint VARCHAR(255) NOT NULL,
        method VARCHAR(10) NOT NULL,
        status_code INT,
        response_ms INT,
        ip_address VARCHAR(45),
        user_agent VARCHAR(500),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_endpoint (endpoint),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log("✅ Table 'api_request_logs' ensured");

    console.log("\n🎉 Migration completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
};

migrate();
