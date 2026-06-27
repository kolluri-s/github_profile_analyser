const { pool } = require("../config/database");

const upsertProfile = async (data) => {
  const sql = `
    INSERT INTO github_profiles (
      username, github_id, name, bio, avatar_url, profile_url,
      blog, company, location, email, twitter_username, hireable,
      public_repos, public_gists, followers, following,
      account_type, site_admin, github_created_at, github_updated_at,
      total_stars, total_forks, total_watchers, total_open_issues,
      primary_language, languages_used, top_repos,
      avg_stars_per_repo, avg_forks_per_repo, follower_following_ratio,
      profile_score, analyzed_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?,
      ?, NOW()
    )
    ON DUPLICATE KEY UPDATE
      github_id = VALUES(github_id),
      name = VALUES(name),
      bio = VALUES(bio),
      avatar_url = VALUES(avatar_url),
      profile_url = VALUES(profile_url),
      blog = VALUES(blog),
      company = VALUES(company),
      location = VALUES(location),
      email = VALUES(email),
      twitter_username = VALUES(twitter_username),
      hireable = VALUES(hireable),
      public_repos = VALUES(public_repos),
      public_gists = VALUES(public_gists),
      followers = VALUES(followers),
      following = VALUES(following),
      account_type = VALUES(account_type),
      site_admin = VALUES(site_admin),
      github_created_at = VALUES(github_created_at),
      github_updated_at = VALUES(github_updated_at),
      total_stars = VALUES(total_stars),
      total_forks = VALUES(total_forks),
      total_watchers = VALUES(total_watchers),
      total_open_issues = VALUES(total_open_issues),
      primary_language = VALUES(primary_language),
      languages_used = VALUES(languages_used),
      top_repos = VALUES(top_repos),
      avg_stars_per_repo = VALUES(avg_stars_per_repo),
      avg_forks_per_repo = VALUES(avg_forks_per_repo),
      follower_following_ratio = VALUES(follower_following_ratio),
      profile_score = VALUES(profile_score),
      analyzed_at = NOW()
  `;

  const params = [
    data.username,
    data.github_id,
    data.name,
    data.bio,
    data.avatar_url,
    data.profile_url,
    data.blog,
    data.company,
    data.location,
    data.email,
    data.twitter_username,
    data.hireable,
    data.public_repos,
    data.public_gists,
    data.followers,
    data.following,
    data.account_type,
    data.site_admin,
    data.github_created_at,
    data.github_updated_at,
    data.total_stars,
    data.total_forks,
    data.total_watchers,
    data.total_open_issues,
    data.primary_language,
    JSON.stringify(data.languages_used),
    JSON.stringify(data.top_repos),
    data.avg_stars_per_repo,
    data.avg_forks_per_repo,
    data.follower_following_ratio,
    data.profile_score,
  ];

  const [result] = await pool.execute(sql, params);

  if (result.insertId) return result.insertId;

  const [rows] = await pool.execute(
    "SELECT id FROM github_profiles WHERE username = ?",
    [data.username]
  );
  return rows[0].id;
};

const saveHistory = async (profileId, username, snapshot) => {
  await pool.execute(
    "INSERT INTO analysis_history (profile_id, username, snapshot) VALUES (?, ?, ?)",
    [profileId, username, JSON.stringify(snapshot)]
  );
};

const getAllProfiles = async ({ page = 1, limit = 20, sort = "analyzed_at", order = "desc", search = "" } = {}) => {
  const offset = (page - 1) * limit;
  const allowedSorts = [
    "username", "followers", "public_repos", "total_stars",
    "profile_score", "analyzed_at",
  ];
  const sortCol = allowedSorts.includes(sort) ? sort : "analyzed_at";
  const sortDir = order.toUpperCase() === "ASC" ? "ASC" : "DESC";

  let rows, total;

  if (search) {
    const searchParam = `%${search}%`;
    [rows] = await pool.query(
      `SELECT * FROM github_profiles 
       WHERE username LIKE ? OR name LIKE ? OR location LIKE ?
       ORDER BY ${sortCol} ${sortDir}
       LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`,
      [searchParam, searchParam, searchParam]
    );
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM github_profiles 
       WHERE username LIKE ? OR name LIKE ? OR location LIKE ?`,
      [searchParam, searchParam, searchParam]
    );
    total = countRows[0].total;
  } else {
    [rows] = await pool.query(
      `SELECT * FROM github_profiles 
       ORDER BY ${sortCol} ${sortDir}
       LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`
    );
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM github_profiles`
    );
    total = countRows[0].total;
  }

  return { profiles: rows, total: Number(total), page, limit };
};

const getProfileByUsername = async (username) => {
  const [rows] = await pool.execute(
    "SELECT * FROM github_profiles WHERE username = ?",
    [username]
  );
  return rows[0] || null;
};

const getProfileHistory = async (username, limit = 10) => {
  const [rows] = await pool.query(
    `SELECT id, analyzed_at, snapshot
     FROM analysis_history
     WHERE username = ?
     ORDER BY analyzed_at DESC
     LIMIT ${parseInt(limit)}`,
    [username]
  );
  return rows;
};

const deleteProfile = async (username) => {
  const [result] = await pool.execute(
    "DELETE FROM github_profiles WHERE username = ?",
    [username]
  );
  return result.affectedRows > 0;
};

const getLeaderboard = async (metric = "followers", limit = 10) => {
  const allowedMetrics = ["followers", "public_repos", "total_stars", "profile_score"];
  const col = allowedMetrics.includes(metric) ? metric : "followers";

  const [rows] = await pool.query(
    `SELECT username, name, avatar_url, followers, public_repos,
            total_stars, profile_score, primary_language, analyzed_at
     FROM github_profiles
     ORDER BY ${col} DESC
     LIMIT ${parseInt(limit)}`
  );
  return rows;
};

const getAggregateStats = async () => {
  const [rows] = await pool.query(`
    SELECT
      COUNT(*) AS total_profiles_analyzed,
      SUM(followers) AS total_followers_across_profiles,
      SUM(public_repos) AS total_repos_across_profiles,
      SUM(total_stars) AS total_stars_across_profiles,
      AVG(profile_score) AS avg_profile_score,
      MAX(profile_score) AS highest_profile_score,
      MAX(followers) AS most_followers
    FROM github_profiles
  `);
  return rows[0];
};

module.exports = {
  upsertProfile,
  saveHistory,
  getAllProfiles,
  getProfileByUsername,
  getProfileHistory,
  deleteProfile,
  getLeaderboard,
  getAggregateStats,
};