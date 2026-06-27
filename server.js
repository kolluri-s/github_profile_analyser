require("dotenv").config();
const app = require("./app");
const { testConnection } = require("./src/config/database");

const PORT = process.env.PORT || 3000;

const start = async () => {
  await testConnection();

  app.listen(PORT, () => {
    console.log(`\n GitHub Profile Analyzer running on http://localhost:${PORT}`);
    console.log(` Health check: http://localhost:${PORT}/health`);
    console.log(`\nAvailable endpoints:`);
    console.log(`  POST   /api/profiles/analyze/:username  — Analyze & store a profile`);
    console.log(`  GET    /api/profiles                    — List all stored profiles`);
    console.log(`  GET    /api/profiles/:username          — Get a single profile`);
    console.log(`  GET    /api/profiles/:username/history  — Analysis history`);
    console.log(`  DELETE /api/profiles/:username          — Delete a profile`);
    console.log(`  GET    /api/profiles/leaderboard        — Leaderboard`);
    console.log(`  GET    /api/profiles/stats              — Aggregate stats\n`);
  });
};

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
