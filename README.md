# GitHub Profile Analyzer API

A production-ready REST API that fetches public GitHub user data, computes rich insights, and persists everything in MySQL.

Built with **Node.js · Express · MySQL**

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express.js | Web framework |
| MySQL | Database |
| GitHub REST API | Fetching public profile data |
| Axios | HTTP requests to GitHub |
| mysql2 | MySQL connection |
| dotenv | Environment variables |
| helmet | Security headers |
| cors | Cross origin requests |
| morgan | Request logging |
| express-validator | Input validation |
| express-rate-limit | Rate limiting |
| nodemon | Auto restart on file change |

---

## Project Structure

```
github-profile-analyzer/
│
├── package.json               → Project dependencies and scripts
├── .env.example               → Environment variables template
├── .gitignore                 → Files to ignore in git
├── README.md                  → Project documentation
├── server.js                  → Entry point, starts the server
├── app.js                     → Express setup, middleware chain
│
└── src/
    ├── config/
    │   ├── database.js        → MySQL connection pool
    │   └── migrate.js         → Creates database and tables
    │
    ├── routes/
    │   └── profileRoutes.js   → All route definitions
    │
    ├── controllers/
    │   └── profileController.js → Request and response logic
    │
    ├── services/
    │   └── githubService.js   → GitHub API calls and insights
    │
    ├── models/
    │   └── profileModel.js    → All MySQL queries
    │
    └── middleware/
        ├── validateRequest.js → Input validation handler
        ├── requestLogger.js   → Logs requests to database
        └── errorHandler.js    → Global error and 404 handler
```

---

## Database Schema

### Table 1 — `github_profiles`

Stores all analyzed GitHub profile insights.

| Column | Type | Description |
|---|---|---|
| id | INT PK | Auto increment |
| username | VARCHAR(100) | GitHub username (unique) |
| github_id | BIGINT | GitHub internal user ID |
| name | VARCHAR(255) | Display name |
| bio | TEXT | Profile bio |
| avatar_url | VARCHAR(500) | Profile picture URL |
| profile_url | VARCHAR(500) | GitHub profile link |
| blog | VARCHAR(500) | Website or blog |
| company | VARCHAR(255) | Company name |
| location | VARCHAR(255) | User location |
| email | VARCHAR(255) | Public email |
| twitter_username | VARCHAR(100) | Twitter handle |
| hireable | BOOLEAN | Open to hire |
| public_repos | INT | Number of public repositories |
| public_gists | INT | Number of public gists |
| followers | INT | Follower count |
| following | INT | Following count |
| account_type | ENUM | User or Organization |
| site_admin | BOOLEAN | GitHub admin status |
| github_created_at | DATETIME | Account creation date |
| github_updated_at | DATETIME | Last GitHub update |
| total_stars | INT | Total stars across all repos |
| total_forks | INT | Total forks across all repos |
| total_watchers | INT | Total watchers across all repos |
| total_open_issues | INT | Total open issues |
| primary_language | VARCHAR(100) | Most used language |
| languages_used | JSON | All languages with repo count |
| top_repos | JSON | Top 5 repos by stars |
| avg_stars_per_repo | DECIMAL | Average stars per repo |
| avg_forks_per_repo | DECIMAL | Average forks per repo |
| follower_following_ratio | DECIMAL | Followers divided by following |
| profile_score | INT | Profile completeness score 0-100 |
| analyzed_at | DATETIME | When analysis was done |
| updated_at | DATETIME | Last updated timestamp |

### Table 2 — `analysis_history`

Stores a snapshot every time a profile is re-analyzed.

| Column | Type | Description |
|---|---|---|
| id | INT PK | Auto increment |
| profile_id | INT FK | References github_profiles |
| username | VARCHAR(100) | GitHub username |
| snapshot | JSON | Full profile data at that time |
| analyzed_at | DATETIME | When snapshot was taken |

### Table 3 — `api_request_logs`

Logs every API request made to this service.

| Column | Type | Description |
|---|---|---|
| id | INT PK | Auto increment |
| endpoint | VARCHAR(255) | API endpoint hit |
| method | VARCHAR(10) | HTTP method |
| status_code | INT | Response status code |
| response_ms | INT | Response time in milliseconds |
| ip_address | VARCHAR(45) | Client IP address |
| user_agent | VARCHAR(500) | Client user agent |
| created_at | DATETIME | Request timestamp |

---

## Profile Score (0-100)

Every profile gets a computed score based on completeness and activity.

| Signal | Points |
|---|---|
| Has display name | 10 |
| Has bio | 10 |
| Has avatar | 5 |
| Has location | 5 |
| Has website or blog | 5 |
| Has company | 5 |
| Has public email | 5 |
| Has Twitter | 5 |
| Has at least 1 repo | 10 |
| Has at least 5 repos | 5 |
| Has at least 20 repos | 5 |
| Has at least 1 follower | 10 |
| Has at least 10 followers | 5 |
| Has at least 100 followers | 5 |
| Has at least 1 star | 5 |
| Has at least 10 stars | 5 |
| **Total** | **100** |

---

## Setup and Installation

### Prerequisites

- Node.js 18 or higher
- MySQL 8.0 or higher
- MySQL Workbench (recommended)

### Step 1 — Create folder structure

```bash
mkdir D:\assignment\github-profile-analyzer
mkdir D:\assignment\github-profile-analyzer\src
mkdir D:\assignment\github-profile-analyzer\src\config
mkdir D:\assignment\github-profile-analyzer\src\routes
mkdir D:\assignment\github-profile-analyzer\src\controllers
mkdir D:\assignment\github-profile-analyzer\src\services
mkdir D:\assignment\github-profile-analyzer\src\models
mkdir D:\assignment\github-profile-analyzer\src\middleware
```

### Step 2 — Add all project files

Copy all the provided source files into their correct folders as shown in the project structure above.

### Step 3 — Navigate to project folder

```bash
cd D:\assignment\github-profile-analyzer
```

### Step 4 — Install dependencies

```bash
npm install
```

### Step 5 — Configure environment

```bash
copy .env.example .env
```

Open `.env` in Notepad and fill in your details:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=github_analyzer

GITHUB_TOKEN=your_github_token_here
```

#### Getting a GitHub Token (optional but recommended)

1. Go to github.com and login
2. Click profile picture → Settings
3. Scroll down → Developer settings
4. Personal access tokens → Tokens (classic)
5. Generate new token (classic)
6. Give it a name, set expiry, leave all scopes unchecked
7. Click Generate token and copy it

| Without Token | With Token |
|---|---|
| 60 requests per hour | 5000 requests per hour |

### Step 6 — Run database migration

```bash
npm run migrate
```

Expected output:
```
✅ Database 'github_analyzer' ensured
✅ Table 'github_profiles' ensured
✅ Table 'analysis_history' ensured
✅ Table 'api_request_logs' ensured

🎉 Migration completed successfully!
```

### Step 7 — Start the server

```bash
npm run dev
```

Expected output:
```
✅ MySQL connected successfully
🚀 GitHub Profile Analyzer running on http://localhost:3000
```

---

## API Reference

Base URL: `http://localhost:3000`

---

### 1. Health Check

```
Method   → GET
Endpoint → /health
```

Response:
```json
{
  "success": true,
  "status": "healthy",
  "service": "GitHub Profile Analyzer",
  "version": "1.0.0",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

### 2. Analyze a GitHub Profile

Fetches data from GitHub, computes insights, and stores in database.

```
Method   → POST
Endpoint → /api/profiles/analyze/:username
```

| Parameter | Type | Description |
|---|---|---|
| username | URL param | Any valid GitHub username |
| force | Query param | true to bypass cache and re-fetch |

Example:
```
POST http://localhost:3000/api/profiles/analyze/torvalds
POST http://localhost:3000/api/profiles/analyze/torvalds?force=true
```

Response:
```json
{
  "success": true,
  "message": "Profile analyzed and stored successfully",
  "cached": false,
  "data": {
    "username": "torvalds",
    "name": "Linus Torvalds",
    "bio": "...",
    "public_repos": 8,
    "followers": 230000,
    "following": 2,
    "total_stars": 198000,
    "primary_language": "C",
    "languages_used": { "C": 4, "Python": 1 },
    "top_repos": [
      {
        "name": "linux",
        "stars": 185000,
        "forks": 55000,
        "language": "C",
        "url": "https://github.com/torvalds/linux"
      }
    ],
    "profile_score": 90,
    "follower_following_ratio": 115000,
    "avg_stars_per_repo": 24750,
    "analyzed_at": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### 3. Get Single Profile

Returns a single stored profile from the database.

```
Method   → GET
Endpoint → /api/profiles/:username
```

Example:
```
GET http://localhost:3000/api/profiles/torvalds
```

Returns 404 if profile has not been analyzed yet.

---

### 4. List All Profiles

Returns all stored profiles from the database with pagination.

```
Method   → GET
Endpoint → /api/profiles
```

| Query Param | Default | Options |
|---|---|---|
| page | 1 | Any number |
| limit | 20 | Max 100 |
| sort | analyzed_at | username, followers, public_repos, total_stars, profile_score, analyzed_at |
| order | desc | asc or desc |
| search | empty | Searches username, name, location |

Examples:
```
GET http://localhost:3000/api/profiles
GET http://localhost:3000/api/profiles?page=1&limit=5
GET http://localhost:3000/api/profiles?sort=followers&order=desc
GET http://localhost:3000/api/profiles?search=linus
```

Response:
```json
{
  "success": true,
  "data": [ { "username": "torvalds", ... }, { "username": "octocat", ... } ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 2,
    "total_pages": 1,
    "has_next": false,
    "has_prev": false
  }
}
```

---

### 5. Leaderboard

Returns top profiles ranked by a chosen metric.

```
Method   → GET
Endpoint → /api/profiles/leaderboard
```

| Query Param | Default | Options |
|---|---|---|
| metric | followers | followers, public_repos, total_stars, profile_score |
| limit | 10 | Max 50 |

Examples:
```
GET http://localhost:3000/api/profiles/leaderboard
GET http://localhost:3000/api/profiles/leaderboard?metric=total_stars
GET http://localhost:3000/api/profiles/leaderboard?metric=profile_score&limit=5
```

---

### 6. Aggregate Stats

Returns combined statistics across all stored profiles.

```
Method   → GET
Endpoint → /api/profiles/stats
```

Example:
```
GET http://localhost:3000/api/profiles/stats
```

Response:
```json
{
  "success": true,
  "data": {
    "total_profiles_analyzed": 10,
    "total_followers_across_profiles": 1500000,
    "total_repos_across_profiles": 3200,
    "total_stars_across_profiles": 850000,
    "avg_profile_score": 63.5,
    "highest_profile_score": 95,
    "most_followers": 230000
  }
}
```

---

### 7. Analysis History

Returns all past analysis snapshots for a profile.

```
Method   → GET
Endpoint → /api/profiles/:username/history
```

| Query Param | Default | Max |
|---|---|---|
| limit | 10 | 50 |

Example:
```
GET http://localhost:3000/api/profiles/torvalds/history
GET http://localhost:3000/api/profiles/torvalds/history?limit=5
```

---

### 8. Delete a Profile

Removes a profile and all its history from the database.

```
Method   → DELETE
Endpoint → /api/profiles/:username
```

Example:
```
DELETE http://localhost:3000/api/profiles/torvalds
```

Response:
```json
{
  "success": true,
  "message": "Profile 'torvalds' deleted successfully."
}
```

---

## Testing with Postman

### Recommended Testing Order

| Step | Method | URL | What it tests |
|---|---|---|---|
| 1 | GET | /health | Server is alive |
| 2 | POST | /api/profiles/analyze/torvalds | Store first profile |
| 3 | POST | /api/profiles/analyze/octocat | Store second profile |
| 4 | POST | /api/profiles/analyze/microsoft | Store third profile |
| 5 | GET | /api/profiles | See all stored profiles |
| 6 | GET | /api/profiles/torvalds | See single profile |
| 7 | GET | /api/profiles?sort=followers&order=desc | Sorted list |
| 8 | GET | /api/profiles/leaderboard?metric=followers | Leaderboard |
| 9 | GET | /api/profiles/stats | Aggregate stats |
| 10 | GET | /api/profiles/torvalds/history | Analysis history |
| 11 | POST | /api/profiles/analyze/torvalds?force=true | Force re-analyze |
| 12 | DELETE | /api/profiles/torvalds | Delete profile |
| 13 | GET | /api/profiles/torvalds | Confirm 404 after delete |

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "message": "Description of what went wrong"
}
```

| Status Code | Meaning |
|---|---|
| 400 | Invalid username format or bad query param |
| 404 | GitHub user not found or profile not in database |
| 429 | GitHub rate limit exceeded or app rate limit hit |
| 500 | Unexpected server error |

---

## GitHub API Rate Limits

| Type | Limit |
|---|---|
| Without GITHUB_TOKEN | 60 requests per hour |
| With GITHUB_TOKEN | 5000 requests per hour |

Generate a free token at: https://github.com/settings/tokens
No scopes needed — public data only.

---

## Features

- Fetch public GitHub profile data by username
- Store rich insights in MySQL database
- Track analysis history over time
- Profile completeness score from 0 to 100
- Language usage map across all repositories
- Top 5 repositories by star count
- Follower to following ratio
- Leaderboard ranking by any metric
- Aggregate statistics across all stored profiles
- Request logging to database
- Smart caching with force refresh option
- Pagination, sorting, and search on list endpoint
- Input validation on all routes
- Rate limiting to prevent abuse
- Security headers with Helmet
