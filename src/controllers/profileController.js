const { analyzeGitHubProfile } = require("../services/githubService");
const {
  upsertProfile,
  saveHistory,
  getAllProfiles,
  getProfileByUsername,
  getProfileHistory,
  deleteProfile,
  getLeaderboard,
  getAggregateStats,
} = require("../models/profileModel");

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/profiles/analyze/:username
// Fetch from GitHub, store insights, return result
// ─────────────────────────────────────────────────────────────────────────────
const analyzeProfile = async (req, res) => {
  const { username } = req.params;
  const force = req.query.force === "true"; // force re-analysis even if cached

  try {
    // Return cached result unless force=true
    if (!force) {
      const cached = await getProfileByUsername(username);
      if (cached) {
        return res.status(200).json({
          success: true,
          message: "Returned cached analysis (use ?force=true to refresh)",
          cached: true,
          data: formatProfile(cached),
        });
      }
    }

    // Fetch from GitHub
    const profileData = await analyzeGitHubProfile(username);

    // Persist
    const profileId = await upsertProfile(profileData);
    await saveHistory(profileId, username, profileData);

    const savedProfile = await getProfileByUsername(username);

    return res.status(201).json({
      success: true,
      message: "Profile analyzed and stored successfully",
      cached: false,
      data: formatProfile(savedProfile),
    });
  } catch (error) {
    return handleGitHubError(error, res, username);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profiles
// List all stored profiles with pagination, sorting, search
// ─────────────────────────────────────────────────────────────────────────────
const listProfiles = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sort = "analyzed_at",
      order = "desc",
      search = "",
    } = req.query;

    const parsedPage = Math.max(1, parseInt(page));
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit)));

    const result = await getAllProfiles({
      page: parsedPage,
      limit: parsedLimit,
      sort,
      order,
      search,
    });

    return res.status(200).json({
      success: true,
      data: result.profiles.map(formatProfile),
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        total_pages: Math.ceil(result.total / result.limit),
        has_next: result.page * result.limit < result.total,
        has_prev: result.page > 1,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch profiles", error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profiles/:username
// Fetch a single stored profile
// ─────────────────────────────────────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const { username } = req.params;
    const profile = await getProfileByUsername(username);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: `Profile '${username}' not found. Use POST /api/profiles/analyze/${username} to analyze it first.`,
      });
    }

    return res.status(200).json({ success: true, data: formatProfile(profile) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch profile", error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profiles/:username/history
// Fetch analysis history for a profile
// ─────────────────────────────────────────────────────────────────────────────
const getHistory = async (req, res) => {
  try {
    const { username } = req.params;
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

    const profile = await getProfileByUsername(username);
    if (!profile) {
      return res.status(404).json({ success: false, message: `Profile '${username}' not found.` });
    }

    const history = await getProfileHistory(username, limit);

    return res.status(200).json({
      success: true,
      username,
      data: history.map((h) => ({
        id: h.id,
        analyzed_at: h.analyzed_at,
        snapshot: typeof h.snapshot === "string" ? JSON.parse(h.snapshot) : h.snapshot,
      })),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch history", error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/profiles/:username
// Remove a stored profile
// ─────────────────────────────────────────────────────────────────────────────
const removeProfile = async (req, res) => {
  try {
    const { username } = req.params;
    const deleted = await deleteProfile(username);

    if (!deleted) {
      return res.status(404).json({ success: false, message: `Profile '${username}' not found.` });
    }

    return res.status(200).json({ success: true, message: `Profile '${username}' deleted successfully.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete profile", error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profiles/leaderboard
// Top profiles by a metric
// ─────────────────────────────────────────────────────────────────────────────
const leaderboard = async (req, res) => {
  try {
    const { metric = "followers", limit = 10 } = req.query;
    const parsedLimit = Math.min(50, Math.max(1, parseInt(limit)));
    const data = await getLeaderboard(metric, parsedLimit);

    return res.status(200).json({ success: true, metric, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch leaderboard", error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profiles/stats
// Aggregate stats across all stored profiles
// ─────────────────────────────────────────────────────────────────────────────
const stats = async (req, res) => {
  try {
    const data = await getAggregateStats();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch stats", error: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse JSON fields that MySQL returns as strings
 */
const formatProfile = (profile) => {
  if (!profile) return null;
  return {
    ...profile,
    languages_used:
      typeof profile.languages_used === "string"
        ? JSON.parse(profile.languages_used)
        : profile.languages_used,
    top_repos:
      typeof profile.top_repos === "string"
        ? JSON.parse(profile.top_repos)
        : profile.top_repos,
  };
};

const handleGitHubError = (error, res, username) => {
  if (error.response) {
    const status = error.response.status;
    if (status === 404) {
      return res.status(404).json({
        success: false,
        message: `GitHub user '${username}' not found.`,
      });
    }
    if (status === 403) {
      return res.status(429).json({
        success: false,
        message: "GitHub API rate limit exceeded. Add a GITHUB_TOKEN to increase the limit.",
        docs: "https://docs.github.com/en/rest/overview/rate-limiting",
      });
    }
    if (status === 401) {
      return res.status(401).json({
        success: false,
        message: "Invalid GitHub token. Check your GITHUB_TOKEN in .env.",
      });
    }
  }
  return res.status(500).json({
    success: false,
    message: "Failed to analyze GitHub profile",
    error: error.message,
  });
};

module.exports = {
  analyzeProfile,
  listProfiles,
  getProfile,
  getHistory,
  removeProfile,
  leaderboard,
  stats,
};
