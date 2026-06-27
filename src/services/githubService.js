const axios = require("axios");
require("dotenv").config();

const GITHUB_API_BASE = process.env.GITHUB_API_BASE_URL || "https://api.github.com";

// Build headers – token is optional but bumps rate limit 60→5 000 req/hr
const buildHeaders = () => {
  const headers = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "GitHub-Profile-Analyzer/1.0",
  };
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN !== "") {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
};

/**
 * Fetch raw user profile from GitHub
 */
const fetchGitHubUser = async (username) => {
  const response = await axios.get(`${GITHUB_API_BASE}/users/${username}`, {
    headers: buildHeaders(),
    timeout: 10000,
  });
  return response.data;
};

/**
 * Fetch ALL public repositories (handles pagination automatically)
 */
const fetchUserRepos = async (username) => {
  const repos = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const response = await axios.get(`${GITHUB_API_BASE}/users/${username}/repos`, {
      headers: buildHeaders(),
      params: { per_page: perPage, page, sort: "updated", type: "owner" },
      timeout: 15000,
    });

    repos.push(...response.data);

    // GitHub returns fewer than perPage items on the last page
    if (response.data.length < perPage) break;
    page++;
  }

  return repos;
};

/**
 * Compute aggregate repository insights
 */
const computeRepoInsights = (repos) => {
  if (!repos.length) {
    return {
      total_stars: 0,
      total_forks: 0,
      total_watchers: 0,
      total_open_issues: 0,
      primary_language: null,
      languages_used: {},
      top_repos: [],
      avg_stars_per_repo: 0,
      avg_forks_per_repo: 0,
    };
  }

  // Filter out forks for language/star analysis (own work only)
  const ownRepos = repos.filter((r) => !r.fork);

  // Aggregate counts
  const total_stars = repos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const total_forks = repos.reduce((s, r) => s + (r.forks_count || 0), 0);
  const total_watchers = repos.reduce((s, r) => s + (r.watchers_count || 0), 0);
  const total_open_issues = repos.reduce((s, r) => s + (r.open_issues_count || 0), 0);

  // Language frequency map from own repos
  const langMap = {};
  ownRepos.forEach((r) => {
    if (r.language) langMap[r.language] = (langMap[r.language] || 0) + 1;
  });

  // Primary language = most frequently used
  const primary_language =
    Object.entries(langMap).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  // Top 5 repos by stars (own repos only)
  const top_repos = [...ownRepos]
    .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
    .slice(0, 5)
    .map((r) => ({
      name: r.name,
      description: r.description,
      stars: r.stargazers_count,
      forks: r.forks_count,
      language: r.language,
      url: r.html_url,
    }));

  const count = repos.length || 1;
  return {
    total_stars,
    total_forks,
    total_watchers,
    total_open_issues,
    primary_language,
    languages_used: langMap,
    top_repos,
    avg_stars_per_repo: parseFloat((total_stars / count).toFixed(2)),
    avg_forks_per_repo: parseFloat((total_forks / count).toFixed(2)),
  };
};

/**
 * Compute a profile completeness score (0-100)
 * Rewards filling out optional fields + having repos/followers
 */
const computeProfileScore = (user, repoInsights) => {
  let score = 0;

  // Identity fields (40 pts total)
  if (user.name) score += 10;
  if (user.bio) score += 10;
  if (user.avatar_url) score += 5;
  if (user.location) score += 5;
  if (user.blog) score += 5;
  if (user.company) score += 5;

  // Contact (10 pts)
  if (user.email) score += 5;
  if (user.twitter_username) score += 5;

  // Activity (50 pts)
  if (user.public_repos >= 1) score += 10;
  if (user.public_repos >= 5) score += 5;
  if (user.public_repos >= 20) score += 5;
  if (user.followers >= 1) score += 10;
  if (user.followers >= 10) score += 5;
  if (user.followers >= 100) score += 5;
  if (repoInsights.total_stars >= 1) score += 5;
  if (repoInsights.total_stars >= 10) score += 5;

  return Math.min(score, 100);
};

/**
 * Main entry point – returns a fully enriched profile object
 */
const analyzeGitHubProfile = async (username) => {
  const [user, repos] = await Promise.all([
    fetchGitHubUser(username),
    fetchUserRepos(username),
  ]);

  const repoInsights = computeRepoInsights(repos);
  const profile_score = computeProfileScore(user, repoInsights);
  const follower_following_ratio =
    user.following > 0
      ? parseFloat((user.followers / user.following).toFixed(4))
      : user.followers; 

  return {
    // Identity
    username: user.login,
    github_id: user.id,
    name: user.name || null,
    bio: user.bio || null,
    avatar_url: user.avatar_url || null,
    profile_url: user.html_url || null,
    blog: user.blog || null,
    company: user.company || null,
    location: user.location || null,
    email: user.email || null,
    twitter_username: user.twitter_username || null,
    hireable: user.hireable,

    // Core metrics
    public_repos: user.public_repos || 0,
    public_gists: user.public_gists || 0,
    followers: user.followers || 0,
    following: user.following || 0,

    // Account metadata
    account_type: user.type || "User",
    site_admin: user.site_admin || false,
    github_created_at: user.created_at ? new Date(user.created_at) : null,
    github_updated_at: user.updated_at ? new Date(user.updated_at) : null,

    // Repo-derived insights
    ...repoInsights,

    // Computed scores
    follower_following_ratio,
    profile_score,
  };
};

module.exports = { analyzeGitHubProfile };
