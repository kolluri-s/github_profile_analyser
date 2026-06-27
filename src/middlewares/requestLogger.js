const { pool } = require("../config/database");

const requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on("finish", async () => {
    const responseMs = Date.now() - start;
    try {
      await pool.execute(
        `INSERT INTO api_request_logs (endpoint, method, status_code, response_ms, ip_address, user_agent)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          req.path,
          req.method,
          res.statusCode,
          responseMs,
          req.ip || req.connection?.remoteAddress || null,
          (req.headers["user-agent"] || "").slice(0, 499),
        ]
      );
    } catch {
      // Non-critical: don't crash on log failure
    }
  });

  next();
};

module.exports = { requestLogger };
