const errorHandler = (err, req, res, next) => {
  console.error("Unhandled error:", err.stack);

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    available_routes: {
      "POST /api/profiles/analyze/:username": "Analyze and store a GitHub profile",
      "GET /api/profiles": "List all stored profiles",
      "GET /api/profiles/:username": "Get a single stored profile",
      "GET /api/profiles/:username/history": "Get analysis history",
      "DELETE /api/profiles/:username": "Delete a stored profile",
      "GET /api/profiles/leaderboard": "Leaderboard by metric",
      "GET /api/profiles/stats": "Aggregate statistics",
      "GET /health": "Health check",
    },
  });
};

module.exports = { errorHandler, notFoundHandler };
