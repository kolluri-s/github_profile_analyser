const express = require("express");
const router = express.Router();
const { param, query } = require("express-validator");
const {
  analyzeProfile,
  listProfiles,
  getProfile,
  getHistory,
  removeProfile,
  leaderboard,
  stats,
} = require("../controllers/profileController");
const { validateRequest } = require("../middlewares/validateRequest");

// Reusable username validator
const usernameParam = param("username")
  .trim()
  .isLength({ min: 1, max: 39 })
  .matches(/^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?$/)
  .withMessage("Invalid GitHub username format");

// ── Static routes first (before :username to avoid shadowing) ─────────────────

/**
 * @route  GET /api/profiles/leaderboard
 * @desc   Top profiles ranked by a metric
 * @query  metric=followers|public_repos|total_stars|profile_score  (default: followers)
 * @query  limit=1-50  (default: 10)
 */
router.get(
  "/leaderboard",
  [
    query("metric").optional().isIn(["followers", "public_repos", "total_stars", "profile_score"]),
    query("limit").optional().isInt({ min: 1, max: 50 }),
  ],
  validateRequest,
  leaderboard
);

/**
 * @route  GET /api/profiles/stats
 * @desc   Aggregate statistics across all stored profiles
 */
router.get("/stats", stats);

// ── Collection routes ──────────────────────────────────────────────────────────

/**
 * @route  GET /api/profiles
 * @desc   List all stored profiles (paginated, sortable, searchable)
 * @query  page, limit, sort, order, search
 */
router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("sort").optional().isIn(["username", "followers", "public_repos", "total_stars", "profile_score", "analyzed_at"]),
    query("order").optional().isIn(["asc", "desc"]),
    query("search").optional().isString().trim(),
  ],
  validateRequest,
  listProfiles
);

// ── Per-username routes ────────────────────────────────────────────────────────

/**
 * @route  POST /api/profiles/analyze/:username
 * @desc   Analyze a GitHub profile and store insights
 * @query  force=true to bypass cache
 */
router.post(
  "/analyze/:username",
  [usernameParam],
  validateRequest,
  analyzeProfile
);

/**
 * @route  GET /api/profiles/:username
 * @desc   Fetch a single stored profile by username
 */
router.get(
  "/:username",
  [usernameParam],
  validateRequest,
  getProfile
);

/**
 * @route  GET /api/profiles/:username/history
 * @desc   Fetch analysis history for a profile
 * @query  limit=1-50  (default: 10)
 */
router.get(
  "/:username/history",
  [usernameParam, query("limit").optional().isInt({ min: 1, max: 50 })],
  validateRequest,
  getHistory
);

/**
 * @route  DELETE /api/profiles/:username
 * @desc   Remove a stored profile
 */
router.delete(
  "/:username",
  [usernameParam],
  validateRequest,
  removeProfile
);

module.exports = router;
