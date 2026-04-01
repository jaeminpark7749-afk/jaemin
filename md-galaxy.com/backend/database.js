const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const Database = require("better-sqlite3");
const { INITIAL_ADMIN } = require("./config");

const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "app.db");

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    login_id TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    referrer TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    account_holder TEXT NOT NULL,
    branch_code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    login_id TEXT,
    action TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    details TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INTEGER NOT NULL,
    session_token TEXT NOT NULL UNIQUE,
    ip_address TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT '',
    last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (admin_id) REFERENCES admin_users (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    session_token TEXT NOT NULL UNIQUE,
    ip_address TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT '',
    last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS distributors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    login_id TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    referrer TEXT NOT NULL,
    referral_code TEXT NOT NULL UNIQUE,
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    account_holder TEXT NOT NULL,
    branch_code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ip_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_address TEXT NOT NULL UNIQUE,
    reason TEXT NOT NULL DEFAULT '',
    created_by_admin_id INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by_admin_id) REFERENCES admin_users (id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    actor_type TEXT NOT NULL,
    actor_id INTEGER,
    actor_login_id TEXT,
    message TEXT NOT NULL,
    metadata TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS domain_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT NOT NULL UNIQUE,
    referral_code TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

function ensureColumn(tableName, columnName, alterSql) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const exists = columns.some((column) => column.name === columnName);
  if (!exists) {
    db.exec(alterSql);
  }
}

ensureColumn("users", "branch_code", "ALTER TABLE users ADD COLUMN branch_code TEXT NOT NULL DEFAULT ''");
ensureColumn("user_sessions", "ip_address", "ALTER TABLE user_sessions ADD COLUMN ip_address TEXT NOT NULL DEFAULT ''");
ensureColumn("user_sessions", "user_agent", "ALTER TABLE user_sessions ADD COLUMN user_agent TEXT NOT NULL DEFAULT ''");
ensureColumn("user_sessions", "last_seen_at", "ALTER TABLE user_sessions ADD COLUMN last_seen_at TEXT NOT NULL DEFAULT ''");
ensureColumn("admin_sessions", "ip_address", "ALTER TABLE admin_sessions ADD COLUMN ip_address TEXT NOT NULL DEFAULT ''");
ensureColumn("admin_sessions", "user_agent", "ALTER TABLE admin_sessions ADD COLUMN user_agent TEXT NOT NULL DEFAULT ''");
ensureColumn("admin_sessions", "last_seen_at", "ALTER TABLE admin_sessions ADD COLUMN last_seen_at TEXT NOT NULL DEFAULT ''");
db.exec("UPDATE user_sessions SET last_seen_at = created_at WHERE last_seen_at = ''");
db.exec("UPDATE admin_sessions SET last_seen_at = created_at WHERE last_seen_at = ''");

function hashPassword(password) {
  return crypto.scryptSync(password, "md-galaxy-salt", 64).toString("hex");
}

function comparePassword(password, passwordHash) {
  const inputHash = hashPassword(password);
  return crypto.timingSafeEqual(Buffer.from(inputHash, "hex"), Buffer.from(passwordHash, "hex"));
}

function createToken() {
  return crypto.randomBytes(32).toString("hex");
}

function getExpiry(days = 7) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function seedAdmin() {
  const existing = db.prepare("SELECT id FROM admin_users WHERE username = ?").get(INITIAL_ADMIN.username);
  if (!existing) {
    db.prepare("INSERT INTO admin_users (username, password_hash) VALUES (?, ?)").run(
      INITIAL_ADMIN.username,
      hashPassword(INITIAL_ADMIN.password)
    );
  }
}

seedAdmin();

function sanitizeUserRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    loginId: row.login_id,
    phone: row.phone,
    email: row.email,
    birthDate: row.birth_date,
    referrer: row.referrer,
    bankName: row.bank_name,
    accountNumber: row.account_number,
    accountHolder: row.account_holder,
    branchCode: row.branch_code,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function sanitizeDistributorRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    loginId: row.login_id,
    phone: row.phone,
    email: row.email,
    birthDate: row.birth_date,
    referrer: row.referrer,
    referralCode: row.referral_code,
    bankName: row.bank_name,
    accountNumber: row.account_number,
    accountHolder: row.account_holder,
    branchCode: row.branch_code,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function safeJsonParse(value) {
  if (!value) {
    return {};
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    return {};
  }
}

function createUser(user) {
  const result = db.prepare(`
    INSERT INTO users (
      name, login_id, password_hash, phone, email, birth_date,
      referrer, bank_name, account_number, account_holder, branch_code, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    user.name,
    user.loginId,
    hashPassword(user.password),
    user.phone,
    user.email,
    user.birthDate,
    user.referrer,
    user.bankName,
    user.accountNumber,
    user.accountHolder,
    user.branchCode || "",
    user.status || "pending"
  );

  return getUserById(result.lastInsertRowid);
}

function getUserById(id) {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  return sanitizeUserRow(row);
}

function getUserByLoginId(loginId) {
  return db.prepare("SELECT * FROM users WHERE login_id = ?").get(loginId);
}

function verifyUser(loginId, password) {
  const row = getUserByLoginId(loginId);
  if (!row) {
    return null;
  }

  if (!comparePassword(password, row.password_hash)) {
    return null;
  }

  return sanitizeUserRow(row);
}

function createUserSession(userId, { days = 3, ipAddress = "", userAgent = "" } = {}) {
  const token = createToken();
  db.prepare(`
    INSERT INTO user_sessions (user_id, session_token, ip_address, user_agent, last_seen_at, expires_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
  `).run(userId, token, ipAddress, userAgent, getExpiry(days));
  return token;
}

function getUserBySession(token) {
  if (!token) {
    return null;
  }

  const row = db.prepare(`
    SELECT u.*
    FROM user_sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.session_token = ?
      AND datetime(s.expires_at) > datetime('now')
  `).get(token);

  return sanitizeUserRow(row);
}

function touchUserSession(token, { ipAddress = "", userAgent = "" } = {}) {
  if (!token) {
    return;
  }

  db.prepare(`
    UPDATE user_sessions
    SET ip_address = COALESCE(NULLIF(?, ''), ip_address),
        user_agent = COALESCE(NULLIF(?, ''), user_agent),
        last_seen_at = CURRENT_TIMESTAMP
    WHERE session_token = ?
  `).run(ipAddress, userAgent, token);
}

function clearUserSession(token) {
  if (!token) {
    return;
  }
  db.prepare("DELETE FROM user_sessions WHERE session_token = ?").run(token);
}

function clearUserSessionsByUserId(userId) {
  db.prepare("DELETE FROM user_sessions WHERE user_id = ?").run(userId);
}

function clearUserSessionsByIp(ipAddress) {
  db.prepare("DELETE FROM user_sessions WHERE ip_address = ?").run(ipAddress);
}

function verifyAdmin(username, password) {
  const row = db.prepare("SELECT * FROM admin_users WHERE username = ?").get(username);
  if (!row) {
    return null;
  }

  if (!comparePassword(password, row.password_hash)) {
    return null;
  }

  return { id: row.id, username: row.username, createdAt: row.created_at };
}

function createAdminSession(adminId, { days = 7, ipAddress = "", userAgent = "" } = {}) {
  const token = createToken();
  db.prepare(`
    INSERT INTO admin_sessions (admin_id, session_token, ip_address, user_agent, last_seen_at, expires_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
  `).run(adminId, token, ipAddress, userAgent, getExpiry(days));
  return token;
}

function getAdminBySession(token) {
  if (!token) {
    return null;
  }

  return db.prepare(`
    SELECT a.id, a.username, a.created_at
    FROM admin_sessions s
    JOIN admin_users a ON a.id = s.admin_id
    WHERE s.session_token = ?
      AND datetime(s.expires_at) > datetime('now')
  `).get(token);
}

function touchAdminSession(token, { ipAddress = "", userAgent = "" } = {}) {
  if (!token) {
    return;
  }

  db.prepare(`
    UPDATE admin_sessions
    SET ip_address = COALESCE(NULLIF(?, ''), ip_address),
        user_agent = COALESCE(NULLIF(?, ''), user_agent),
        last_seen_at = CURRENT_TIMESTAMP
    WHERE session_token = ?
  `).run(ipAddress, userAgent, token);
}

function clearAdminSession(token) {
  if (!token) {
    return;
  }
  db.prepare("DELETE FROM admin_sessions WHERE session_token = ?").run(token);
}

function insertUserLog({ userId = null, loginId = null, action, ipAddress = "", userAgent = "", details = "" }) {
  db.prepare(`
    INSERT INTO user_logs (user_id, login_id, action, ip_address, user_agent, details)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, loginId, action, ipAddress, userAgent, details);
}

function listUsers() {
  const rows = db.prepare("SELECT * FROM users ORDER BY datetime(created_at) DESC, id DESC").all();
  return rows.map(sanitizeUserRow);
}

function listUserLogs(limit = 500) {
  return db.prepare(`
    SELECT
      l.id,
      l.user_id,
      l.login_id,
      u.name,
      l.action,
      l.ip_address,
      l.user_agent,
      l.details,
      l.created_at
    FROM user_logs l
    LEFT JOIN users u ON u.id = l.user_id
    ORDER BY datetime(l.created_at) DESC, l.id DESC
    LIMIT ?
  `).all(limit).map((row) => ({
    ...row,
    metadata: safeJsonParse(row.details)
  }));
}

function updateUserStatus(userId, status) {
  db.prepare(`
    UPDATE users
    SET status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(status, userId);

  return getUserById(userId);
}

function createDistributor(distributor) {
  const result = db.prepare(`
    INSERT INTO distributors (
      name, login_id, password_hash, phone, email, birth_date, referrer, referral_code,
      bank_name, account_number, account_holder, branch_code, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    distributor.name,
    distributor.loginId,
    hashPassword(distributor.password),
    distributor.phone,
    distributor.email,
    distributor.birthDate,
    distributor.referrer,
    distributor.referralCode,
    distributor.bankName,
    distributor.accountNumber,
    distributor.accountHolder,
    distributor.branchCode || "",
    distributor.status || "pending"
  );

  return getDistributorById(result.lastInsertRowid);
}

function getDistributorById(id) {
  const row = db.prepare("SELECT * FROM distributors WHERE id = ?").get(id);
  return sanitizeDistributorRow(row);
}

function listDistributors() {
  const rows = db.prepare("SELECT * FROM distributors ORDER BY datetime(created_at) DESC, id DESC").all();
  return rows.map(sanitizeDistributorRow);
}

function updateDistributorStatus(distributorId, status) {
  db.prepare(`
    UPDATE distributors
    SET status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(status, distributorId);

  return getDistributorById(distributorId);
}

function createIpBlock({ ipAddress, reason = "", createdByAdminId = null }) {
  db.prepare(`
    INSERT INTO ip_blocks (ip_address, reason, created_by_admin_id, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(ip_address) DO UPDATE SET
      reason = excluded.reason,
      created_by_admin_id = excluded.created_by_admin_id,
      updated_at = CURRENT_TIMESTAMP
  `).run(ipAddress, reason, createdByAdminId);

  return db.prepare(`
    SELECT b.*, a.username AS admin_username
    FROM ip_blocks b
    LEFT JOIN admin_users a ON a.id = b.created_by_admin_id
    WHERE b.ip_address = ?
  `).get(ipAddress);
}

function removeIpBlock(id) {
  db.prepare("DELETE FROM ip_blocks WHERE id = ?").run(id);
}

function isIpBlocked(ipAddress) {
  if (!ipAddress) {
    return null;
  }

  return db.prepare(`
    SELECT b.*, a.username AS admin_username
    FROM ip_blocks b
    LEFT JOIN admin_users a ON a.id = b.created_by_admin_id
    WHERE b.ip_address = ?
  `).get(ipAddress);
}

function listIpBlocks() {
  return db.prepare(`
    SELECT b.*, a.username AS admin_username
    FROM ip_blocks b
    LEFT JOIN admin_users a ON a.id = b.created_by_admin_id
    ORDER BY datetime(b.created_at) DESC, b.id DESC
  `).all();
}

function sanitizeAlertRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    type: row.type,
    actorType: row.actor_type,
    actorId: row.actor_id,
    actorLoginId: row.actor_login_id,
    message: row.message,
    metadata: safeJsonParse(row.metadata),
    createdAt: row.created_at,
    readAt: row.read_at
  };
}

function createAlert({ type, actorType, actorId = null, actorLoginId = "", message, metadata = {} }) {
  const result = db.prepare(`
    INSERT INTO alerts (type, actor_type, actor_id, actor_login_id, message, metadata)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(type, actorType, actorId, actorLoginId, message, JSON.stringify(metadata || {}));

  return sanitizeAlertRow(db.prepare("SELECT * FROM alerts WHERE id = ?").get(result.lastInsertRowid));
}

function listAlerts(limit = 200) {
  return db.prepare(`
    SELECT *
    FROM alerts
    ORDER BY datetime(created_at) DESC, id DESC
    LIMIT ?
  `).all(limit).map(sanitizeAlertRow);
}

function markAlertRead(alertId) {
  db.prepare("UPDATE alerts SET read_at = CURRENT_TIMESTAMP WHERE id = ?").run(alertId);
}

function listOnlineUsers() {
  return db.prepare(`
    SELECT
      s.id,
      s.user_id,
      u.name,
      u.login_id,
      u.phone,
      u.email,
      u.status,
      s.ip_address,
      s.user_agent,
      s.created_at,
      s.last_seen_at,
      s.expires_at
    FROM user_sessions s
    JOIN users u ON u.id = s.user_id
    WHERE datetime(s.expires_at) > datetime('now')
    ORDER BY datetime(s.last_seen_at) DESC, s.id DESC
  `).all().map((row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    loginId: row.login_id,
    phone: row.phone,
    email: row.email,
    status: row.status,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    expiresAt: row.expires_at
  }));
}

function getStats() {
  const userCounts = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
      SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked
    FROM users
  `).get();

  const distributorCounts = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
      SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked
    FROM distributors
  `).get();

  const onlineUsers = db.prepare(`
    SELECT COUNT(*) AS count
    FROM user_sessions
    WHERE datetime(expires_at) > datetime('now')
  `).get();

  const ipBlocks = db.prepare("SELECT COUNT(*) AS count FROM ip_blocks").get();
  const unreadAlerts = db.prepare("SELECT COUNT(*) AS count FROM alerts WHERE read_at IS NULL").get();

  return {
    users: userCounts,
    distributors: distributorCounts,
    onlineUsers: onlineUsers.count,
    ipBlocks: ipBlocks.count,
    unreadAlerts: unreadAlerts.count
  };
}

// ── settings ──────────────────────────────────────────────────────────────

function getSetting(key, defaultValue = null) {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key);
  return row ? row.value : defaultValue;
}

function setSetting(key, value) {
  db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(key, String(value == null ? "" : value));
}

function getAllSettings() {
  const rows = db.prepare("SELECT key, value, updated_at FROM settings ORDER BY key").all();
  const out = {};
  rows.forEach((r) => { out[r.key] = r.value; });
  return out;
}

// ── domain_rules ───────────────────────────────────────────────────────────

function listDomainRules() {
  return db.prepare("SELECT * FROM domain_rules ORDER BY datetime(created_at) DESC, id DESC").all();
}

function upsertDomainRule({ domain, referralCode, note = "" }) {
  db.prepare(`
    INSERT INTO domain_rules (domain, referral_code, note, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(domain) DO UPDATE SET
      referral_code = excluded.referral_code,
      note = excluded.note,
      updated_at = CURRENT_TIMESTAMP
  `).run(String(domain).trim().toLowerCase(), String(referralCode).trim().toLowerCase(), String(note).trim());
  return db.prepare("SELECT * FROM domain_rules WHERE domain = ?").get(String(domain).trim().toLowerCase());
}

function deleteDomainRule(id) {
  db.prepare("DELETE FROM domain_rules WHERE id = ?").run(id);
}

function getDomainReferralCode(hostname) {
  if (!hostname) return null;
  const row = db.prepare("SELECT referral_code FROM domain_rules WHERE domain = ?").get(String(hostname).toLowerCase());
  return row ? row.referral_code : null;
}

module.exports = {
  db,
  dbPath,
  hashPassword,
  comparePassword,
  createUser,
  getUserById,
  getUserByLoginId,
  verifyUser,
  createUserSession,
  getUserBySession,
  touchUserSession,
  clearUserSession,
  clearUserSessionsByUserId,
  clearUserSessionsByIp,
  verifyAdmin,
  createAdminSession,
  getAdminBySession,
  touchAdminSession,
  clearAdminSession,
  insertUserLog,
  listUsers,
  listUserLogs,
  updateUserStatus,
  createDistributor,
  getDistributorById,
  listDistributors,
  updateDistributorStatus,
  createIpBlock,
  removeIpBlock,
  isIpBlocked,
  listIpBlocks,
  createAlert,
  listAlerts,
  markAlertRead,
  listOnlineUsers,
  getStats,
  getSetting,
  setSetting,
  getAllSettings,
  listDomainRules,
  upsertDomainRule,
  deleteDomainRule,
  getDomainReferralCode
};
