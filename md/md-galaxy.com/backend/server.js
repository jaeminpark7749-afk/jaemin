const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { WebSocketServer } = require("ws");
const {
  DOMAIN_REFERRER_MAP,
  ADMIN_PATH
} = require("./config");
const {
  createUser,
  getUserByLoginId,
  comparePassword,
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
} = require("./database");

const ROOT_DIR = path.resolve(__dirname, "../..");
const PORT = Number(process.env.PORT || 3000);
const USER_COOKIE = "md_user_session";
const ADMIN_COOKIE = "md_admin_session";
const STATUS_VALUES = new Set(["pending", "approved", "rejected", "blocked"]);
const adminAlertClients = new Set();
const adminSocketClients = new Set();
const onlineUserSockets = new Map();
const userSocketMeta = new WeakMap();
const LOGIN_RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  userMax: 20,
  adminMax: 10,
  registerMax: 12
};
const authAttemptMap = new Map();
const DEFAULT_REFERRER_CODE =
  normalizeText(process.env.DEFAULT_REFERRER_CODE) ||
  DOMAIN_REFERRER_MAP["md-galaxy.com"] ||
  Object.values(DOMAIN_REFERRER_MAP)[0] ||
  "";

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const PAGE_ROUTE_MAP = new Map([
  ["/", path.join(ROOT_DIR, "pages", "home.html")],
  ["/goods", path.join(ROOT_DIR, "pages", "goods.html")],
  ["/company", path.join(ROOT_DIR, "pages", "company.html")]
]);

const ADMIN_PAGE_MAP = new Map([
  ["login", path.join(__dirname, "admin-login.html")],
  ["dashboard", path.join(__dirname, "admin-dashboard.html")],
  ["distributors", path.join(__dirname, "admin-distributors.html")],
  ["members", path.join(__dirname, "admin-members.html")],
  ["settings", path.join(__dirname, "admin-settings.html")]
]);

const HTML_REDIRECT_MAP = new Map([
  ["/main.html", "/"],
  ["/goods.html", "/goods"],
  ["/company.html", "/company"],
  ["/main.asp", "/"],
  ["/goods.asp", "/goods"],
  ["/notice.asp", "/company"],
  ["/company.asp", "/company"],
  ["/info.asp", "/company"],
  ["/login.asp", "/"]
]);

function json(response, statusCode, payload, headers = {}) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
    ...headers
  });
  response.end(JSON.stringify(payload));
}

function writeSse(response, eventName, payload) {
  response.write(`event: ${eventName}\n`);
  response.write(`data: ${JSON.stringify(payload)}\n\n`);
}

function broadcastAdminAlert(alert) {
  if (!alert) {
    return;
  }

  adminAlertClients.forEach((client) => {
    try {
      writeSse(client.response, "alert", alert);
    } catch (error) {
      adminAlertClients.delete(client);
    }
  });

  const payload = JSON.stringify({ event: "alert", alert });
  adminSocketClients.forEach((socket) => {
    try {
      if (socket.readyState === 1) {
        socket.send(payload);
      } else {
        adminSocketClients.delete(socket);
      }
    } catch (_error) {
      adminSocketClients.delete(socket);
    }
  });
}

function getRealtimeOnlineUsers() {
  const rows = [];
  onlineUserSockets.forEach((socketSet, userId) => {
    if (!socketSet || socketSet.size === 0) {
      return;
    }
    const first = socketSet.values().next().value;
    const meta = first ? userSocketMeta.get(first) : null;
    rows.push({
      userId,
      loginId: meta && meta.loginId ? meta.loginId : String(userId),
      name: meta && meta.name ? meta.name : "-",
      ipAddress: meta && meta.ipAddress ? meta.ipAddress : "",
      userAgent: meta && meta.userAgent ? meta.userAgent : "",
      connectedAt: meta && meta.connectedAt ? meta.connectedAt : "",
      lastSeenAt: meta && meta.connectedAt ? meta.connectedAt : "",
      expiresAt: "-",
      connections: socketSet.size
    });
  });
  return rows.sort((a, b) => String(a.loginId).localeCompare(String(b.loginId)));
}

function broadcastAdminOnlineList() {
  const payload = JSON.stringify({ event: "online_list", users: getRealtimeOnlineUsers() });
  adminSocketClients.forEach((socket) => {
    try {
      if (socket.readyState === 1) {
        socket.send(payload);
      } else {
        adminSocketClients.delete(socket);
      }
    } catch (_error) {
      adminSocketClients.delete(socket);
    }
  });
}

function addOnlineUserSocket(user, socket, request) {
  if (!user || !socket) {
    return;
  }
  const userId = Number(user.id || 0);
  if (!userId) {
    return;
  }

  let socketSet = onlineUserSockets.get(userId);
  if (!socketSet) {
    socketSet = new Set();
    onlineUserSockets.set(userId, socketSet);
  }
  socketSet.add(socket);

  userSocketMeta.set(socket, {
    userId,
    loginId: user.loginId || "",
    name: user.name || "",
    ipAddress: getRequestIp(request),
    userAgent: getUserAgent(request),
    connectedAt: new Date().toISOString()
  });
  broadcastAdminOnlineList();
}

function removeOnlineUserSocket(socket) {
  const meta = userSocketMeta.get(socket);
  if (!meta || !meta.userId) {
    return;
  }

  const socketSet = onlineUserSockets.get(meta.userId);
  if (!socketSet) {
    return;
  }

  socketSet.delete(socket);
  if (socketSet.size === 0) {
    onlineUserSockets.delete(meta.userId);
  }
  userSocketMeta.delete(socket);
  broadcastAdminOnlineList();
}

function parseCookieHeader(cookieHeader) {
  return String(cookieHeader || "")
    .split(";")
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .reduce((accumulator, chunk) => {
      const separatorIndex = chunk.indexOf("=");
      if (separatorIndex === -1) {
        return accumulator;
      }
      const key = chunk.slice(0, separatorIndex).trim();
      const value = chunk.slice(separatorIndex + 1).trim();
      accumulator[key] = decodeURIComponent(value);
      return accumulator;
    }, {});
}

function notFound(response) {
  json(response, 404, { message: "대상을 찾을 수 없습니다." });
}

function methodNotAllowed(response) {
  json(response, 405, { message: "허용되지 않은 요청입니다." });
}

function safeJoin(root, targetPath) {
  const resolved = path.normalize(path.join(root, targetPath));
  if (!resolved.startsWith(root)) {
    return null;
  }
  return resolved;
}

function parseCookies(request) {
  const cookieHeader = request.headers.cookie || "";
  return cookieHeader
    .split(";")
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .reduce((accumulator, chunk) => {
      const separatorIndex = chunk.indexOf("=");
      if (separatorIndex === -1) {
        return accumulator;
      }

      const key = chunk.slice(0, separatorIndex).trim();
      const value = chunk.slice(separatorIndex + 1).trim();
      accumulator[key] = decodeURIComponent(value);
      return accumulator;
    }, {});
}

function setCookie(response, name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", "HttpOnly", "SameSite=Lax"];
  const forwardedProto = String(response.req && response.req.headers && response.req.headers["x-forwarded-proto"] || "").toLowerCase();
  const isSecureRequest = forwardedProto.includes("https") || Boolean(response.req && response.req.socket && response.req.socket.encrypted);
  if (isSecureRequest || process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${options.maxAge}`);
  }
  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  const existing = response.getHeader("Set-Cookie");
  const nextCookie = parts.join("; ");
  if (!existing) {
    response.setHeader("Set-Cookie", nextCookie);
    return;
  }
  if (Array.isArray(existing)) {
    response.setHeader("Set-Cookie", [...existing, nextCookie]);
    return;
  }
  response.setHeader("Set-Cookie", [existing, nextCookie]);
}

function clearCookie(response, name) {
  setCookie(response, name, "", {
    maxAge: 0,
    expires: new Date(0)
  });
}

function getRequestIp(request) {
  const forwarded = request.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return request.socket.remoteAddress || "";
}

function getUserAgent(request) {
  return request.headers["user-agent"] || "";
}

function getHostName(request) {
  const hostHeader = request.headers["x-forwarded-host"] || request.headers.host || "";
  const host = String(hostHeader).split(",")[0].trim().toLowerCase();
  return host.split(":")[0];
}

function getHostNameFromHeaderUrl(headerValue) {
  const value = normalizeText(headerValue);
  if (!value) {
    return "";
  }

  try {
    return new URL(value).hostname.toLowerCase();
  } catch (_error) {
    return "";
  }
}

function getMappedReferrer(request) {
  // DB domain_rules를 우선 조회 (어드민에서 설정한 도메인 강제 추천코드)
  const hostname = getHostName(request);
  const dbCode = getDomainReferralCode(hostname);
  if (dbCode) return dbCode;

  // config.js 하드코딩 fallback
  if (DOMAIN_REFERRER_MAP[hostname]) {
    return DOMAIN_REFERRER_MAP[hostname];
  }

  const refererHost = getHostNameFromHeaderUrl(request.headers.referer);
  const dbCodeReferer = refererHost ? getDomainReferralCode(refererHost) : null;
  if (dbCodeReferer) return dbCodeReferer;
  if (refererHost && DOMAIN_REFERRER_MAP[refererHost]) {
    return DOMAIN_REFERRER_MAP[refererHost];
  }

  const originHost = getHostNameFromHeaderUrl(request.headers.origin);
  const dbCodeOrigin = originHost ? getDomainReferralCode(originHost) : null;
  if (dbCodeOrigin) return dbCodeOrigin;
  if (originHost && DOMAIN_REFERRER_MAP[originHost]) {
    return DOMAIN_REFERRER_MAP[originHost];
  }

  const headerReferrerCode = sanitizeReferralCode(request.headers["x-referrer-code"]);
  if (headerReferrerCode) {
    return headerReferrerCode;
  }

  return DEFAULT_REFERRER_CODE;
}

// ── 점검 미들웨어 ─────────────────────────────────────────────────────────────

const MAINTENANCE_EMERGENCY_PAGE = path.join(__dirname, "maintenance-emergency.html");
const MAINTENANCE_SCHEDULED_PAGE = path.join(__dirname, "maintenance-scheduled.html");

function checkMaintenance(pathname) {
  // API + 어드민 경로는 점검 제외
  if (pathname.startsWith("/api/") || pathname.startsWith(ADMIN_PATH)) return null;

  const emergency = getSetting("maintenance_emergency", "0");
  if (emergency === "1") return MAINTENANCE_EMERGENCY_PAGE;

  const schedStart = getSetting("maintenance_scheduled_start", "");
  const schedEnd = getSetting("maintenance_scheduled_end", "");
  if (schedStart && schedEnd) {
    const now = Date.now();
    const start = new Date(schedStart).getTime();
    const end = new Date(schedEnd).getTime();
    if (!isNaN(start) && !isNaN(end) && now >= start && now <= end) {
      return MAINTENANCE_SCHEDULED_PAGE;
    }
  }

  return null;
}

function normalizeText(value) {
  return String(value == null ? "" : value).trim();
}

function sanitizeReferralCode(value) {
  return normalizeText(value).replace(/\s+/g, "").toLowerCase();
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let buffer = "";
    request.on("data", (chunk) => {
      buffer += chunk;
      if (buffer.length > 1024 * 1024) {
        reject(new Error("요청 본문이 너무 큽니다."));
        request.destroy();
      }
    });
    request.on("end", () => {
      if (!buffer) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(buffer));
      } catch (error) {
        reject(new Error("JSON 형식이 올바르지 않습니다."));
      }
    });
    request.on("error", reject);
  });
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateBirthDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function validateStatus(status) {
  return STATUS_VALUES.has(status);
}

function sendStaticFile(response, filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath);
    const isHtml = ext === ".html";
    response.writeHead(200, {
      "Content-Type": contentTypes[ext] || "application/octet-stream",
      "Cache-Control": isHtml ? "no-store" : "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
      "Content-Security-Policy": isHtml
        ? "default-src 'self' https: data: blob:; img-src 'self' https: data: blob:; media-src 'self' https: data: blob:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' https:; frame-src 'self' https:; connect-src 'self' https:;"
        : "default-src 'none'; frame-ancestors 'none';"
    });
    response.end(content);
  } catch (error) {
    notFound(response);
  }
}

function redirect(response, location, statusCode = 301) {
  response.writeHead(statusCode, {
    Location: location,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin"
  });
  response.end();
}

function pruneAttemptBuckets(now) {
  const expireBefore = now - LOGIN_RATE_LIMIT.windowMs;
  authAttemptMap.forEach((entry, key) => {
    if (!entry || entry.lastAt < expireBefore) {
      authAttemptMap.delete(key);
    }
  });
}

function checkAndTrackAuthAttempt(scope, ipAddress, maxCount) {
  const now = Date.now();
  pruneAttemptBuckets(now);
  const key = `${scope}:${ipAddress}`;
  const existing = authAttemptMap.get(key);
  if (!existing || now - existing.windowStart > LOGIN_RATE_LIMIT.windowMs) {
    authAttemptMap.set(key, { count: 1, windowStart: now, lastAt: now });
    return true;
  }
  existing.count += 1;
  existing.lastAt = now;
  authAttemptMap.set(key, existing);
  return existing.count <= maxCount;
}

function getCurrentUser(request) {
  const cookies = parseCookies(request);
  const token = cookies[USER_COOKIE];
  if (!token) {
    return { token: "", user: null };
  }
  const user = getUserBySession(token);
  if (!user) {
    return { token, user: null };
  }
  touchUserSession(token, {
    ipAddress: getRequestIp(request),
    userAgent: getUserAgent(request)
  });
  return { token, user };
}

function getCurrentAdmin(request) {
  const cookies = parseCookies(request);
  const token = cookies[ADMIN_COOKIE];
  if (!token) {
    return { token: "", admin: null };
  }
  const admin = getAdminBySession(token);
  if (!admin) {
    return { token, admin: null };
  }
  touchAdminSession(token, {
    ipAddress: getRequestIp(request),
    userAgent: getUserAgent(request)
  });
  return { token, admin };
}

function requireAdminPage(request, response) {
  const { token, admin } = getCurrentAdmin(request);
  if (!admin) {
    if (token) {
      clearCookie(response, ADMIN_COOKIE);
    }
    redirect(response, ADMIN_PATH, 302);
    return null;
  }
  return admin;
}

function requireAdmin(request, response) {
  const { token, admin } = getCurrentAdmin(request);
  if (!admin) {
    if (token) {
      clearCookie(response, ADMIN_COOKIE);
    }
    json(response, 401, { message: "관리자 인증이 필요합니다." });
    return null;
  }
  return admin;
}

function buildDashboardPayload() {
  const realtimeOnline = getRealtimeOnlineUsers();
  return {
    stats: {
      ...getStats(),
      onlineUsers: realtimeOnline.length
    },
    users: listUsers(),
    distributors: listDistributors(),
    logs: listUserLogs(500),
    onlineUsers: realtimeOnline,
    alerts: listAlerts(300),
    ipBlocks: listIpBlocks()
  };
}

function createAndBroadcastAlert(input) {
  const alert = createAlert(input);
  broadcastAdminAlert(alert);
  return alert;
}

async function handlePublicContext(request, response) {
  const { token, user } = getCurrentUser(request);
  if (!user && token) {
    clearCookie(response, USER_COOKIE);
  }
  json(response, 200, {
    referrerCode: getMappedReferrer(request),
    user
  });
}

async function handleUserSession(request, response) {
  const { token, user } = getCurrentUser(request);
  if (!user && token) {
    clearCookie(response, USER_COOKIE);
  }
  json(response, 200, { user });
}

async function handleRegister(request, response) {
  const body = await readJsonBody(request);
  const mappedReferrer = getMappedReferrer(request);
  const name = normalizeText(body.name);
  const loginId = normalizeText(body.loginId);
  const password = String(body.password || "");
  const passwordConfirm = String(body.passwordConfirm || "");
  const phone = normalizeText(body.phone);
  const email = normalizeText(body.email).toLowerCase();
  const birthDate = normalizeText(body.birthDate);
  const bankName = normalizeText(body.bankName);
  const accountNumber = normalizeText(body.accountNumber);
  const accountHolder = normalizeText(body.accountHolder);
  const referrer = mappedReferrer || sanitizeReferralCode(body.referrer);
  const branchCode = referrer;

  if (!name || !loginId || !password || !phone || !email || !birthDate || !bankName || !accountNumber || !accountHolder) {
    json(response, 400, { message: "필수 항목을 모두 입력해 주세요." });
    return;
  }

  if (password !== passwordConfirm) {
    json(response, 400, { message: "비밀번호 확인이 일치하지 않습니다." });
    return;
  }

  if (!validateEmail(email)) {
    json(response, 400, { message: "이메일 형식이 올바르지 않습니다." });
    return;
  }

  if (!validateBirthDate(birthDate)) {
    json(response, 400, { message: "생년월일은 YYYY-MM-DD 형식으로 입력해 주세요." });
    return;
  }

  if (!referrer) {
    json(response, 400, { message: "추천인 코드가 확인되지 않았습니다." });
    return;
  }

  const ipAddress = getRequestIp(request);
  if (!checkAndTrackAuthAttempt("register", ipAddress, LOGIN_RATE_LIMIT.registerMax)) {
    json(response, 429, { message: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." });
    return;
  }
  const userAgent = getUserAgent(request);

  if (isIpBlocked(ipAddress)) {
    json(response, 403, { message: "현재 접속 IP는 차단되어 있습니다." });
    return;
  }

  try {
    const user = createUser({
      name,
      loginId,
      password,
      phone,
      email,
      birthDate,
      referrer,
      bankName,
      accountNumber,
      accountHolder,
      branchCode,
      status: "pending"
    });

    insertUserLog({
      userId: user.id,
      loginId: user.loginId,
      action: "register",
      ipAddress,
      userAgent,
      details: JSON.stringify({
        source: "site",
        referrerCode: user.referrer
      })
    });

    createAndBroadcastAlert({
      type: "signup",
      actorType: "user",
      actorId: user.id,
      actorLoginId: user.loginId,
      message: `${user.loginId} 회원가입 신청`,
      metadata: {
        name: user.name,
        status: user.status,
        ipAddress
      }
    });

    json(response, 201, {
      message: "회원가입이 접수되었습니다. 관리자 승인 후 로그인할 수 있습니다.",
      user
    });
  } catch (error) {
    const message = String(error.message || "");
    if (message.includes("UNIQUE constraint failed: users.login_id")) {
      json(response, 409, { message: "이미 사용 중인 아이디입니다." });
      return;
    }
    json(response, 500, { message: "회원가입 처리 중 오류가 발생했습니다." });
  }
}

async function handleLogin(request, response) {
  const body = await readJsonBody(request);
  const loginId = normalizeText(body.loginId);
  const password = String(body.password || "");
  const keepLogin = Boolean(body.keepLogin);
  const ipAddress = getRequestIp(request);
  if (!checkAndTrackAuthAttempt("user-login", ipAddress, LOGIN_RATE_LIMIT.userMax)) {
    json(response, 429, { message: "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요." });
    return;
  }
  const userAgent = getUserAgent(request);

  if (!loginId || !password) {
    json(response, 400, { message: "아이디와 비밀번호를 입력해 주세요." });
    return;
  }

  if (isIpBlocked(ipAddress)) {
    insertUserLog({
      loginId,
      action: "login_ip_blocked",
      ipAddress,
      userAgent,
      details: JSON.stringify({ reason: "blocked_ip" })
    });
    json(response, 403, { message: "현재 접속 IP는 차단되어 있습니다." });
    return;
  }

  const row = getUserByLoginId(loginId);
  if (!row || !comparePassword(password, row.password_hash)) {
    insertUserLog({
      userId: row ? row.id : null,
      loginId,
      action: "login_failed",
      ipAddress,
      userAgent,
      details: JSON.stringify({ reason: "invalid_credentials" })
    });
    json(response, 401, { message: "아이디 또는 비밀번호가 올바르지 않습니다." });
    return;
  }

  if (row.status !== "approved") {
    insertUserLog({
      userId: row.id,
      loginId: row.login_id,
      action: "login_denied_status",
      ipAddress,
      userAgent,
      details: JSON.stringify({ status: row.status })
    });
    const statusMessages = {
      pending: "승인 대기중인 계정입니다.",
      rejected: "승인 거절된 계정입니다.",
      blocked: "차단된 계정입니다."
    };
    json(response, 403, { message: statusMessages[row.status] || "로그인할 수 없는 계정입니다." });
    return;
  }

  const user = {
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

  const token = createUserSession(user.id, {
    days: keepLogin ? 7 : 1,
    ipAddress,
    userAgent
  });

  setCookie(response, USER_COOKIE, token, keepLogin ? { maxAge: 7 * 24 * 60 * 60 } : {});

  insertUserLog({
    userId: user.id,
    loginId: user.loginId,
    action: "login_success",
    ipAddress,
    userAgent,
    details: JSON.stringify({ keepLogin })
  });

  createAndBroadcastAlert({
    type: "login",
    actorType: "user",
    actorId: user.id,
    actorLoginId: user.loginId,
    message: `${user.loginId} 로그인`,
    metadata: {
      name: user.name,
      ipAddress
    }
  });

  json(response, 200, {
    message: "로그인이 완료되었습니다.",
    user
  });
}

async function handleLogout(request, response) {
  const { token, user } = getCurrentUser(request);
  if (token) {
    clearUserSession(token);
    clearCookie(response, USER_COOKIE);
  }
  if (user) {
    insertUserLog({
      userId: user.id,
      loginId: user.loginId,
      action: "logout",
      ipAddress: getRequestIp(request),
      userAgent: getUserAgent(request),
      details: JSON.stringify({ source: "site" })
    });
  }
  json(response, 200, { message: "로그아웃되었습니다." });
}

async function handleAdminSession(request, response) {
  const { token, admin } = getCurrentAdmin(request);
  if (!admin && token) {
    clearCookie(response, ADMIN_COOKIE);
  }
  json(response, 200, { admin });
}

async function handleAdminLogin(request, response) {
  const body = await readJsonBody(request);
  const username = normalizeText(body.username);
  const password = String(body.password || "");

  const ipAddress = getRequestIp(request);
  if (!checkAndTrackAuthAttempt("admin-login", ipAddress, LOGIN_RATE_LIMIT.adminMax)) {
    json(response, 429, { message: "관리자 로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요." });
    return;
  }

  if (!username || !password) {
    json(response, 400, { message: "관리자 아이디와 비밀번호를 입력해 주세요." });
    return;
  }

  const admin = verifyAdmin(username, password);
  if (!admin) {
    json(response, 401, { message: "관리자 인증에 실패했습니다." });
    return;
  }

  const userAgent = getUserAgent(request);
  const token = createAdminSession(admin.id, {
    days: 7,
    ipAddress,
    userAgent
  });

  setCookie(response, ADMIN_COOKIE, token, { maxAge: 7 * 24 * 60 * 60 });

  createAndBroadcastAlert({
    type: "admin_login",
    actorType: "admin",
    actorId: admin.id,
    actorLoginId: admin.username,
    message: `${admin.username} 관리자 접속`,
    metadata: {
      ipAddress,
      userAgent
    }
  });

  json(response, 200, {
    message: "관리자 로그인이 완료되었습니다.",
    admin
  });
}

async function handleAdminLogout(request, response) {
  const { token } = getCurrentAdmin(request);
  if (token) {
    clearAdminSession(token);
    clearCookie(response, ADMIN_COOKIE);
  }
  json(response, 200, { message: "관리자 로그아웃되었습니다." });
}

async function handleAdminUsers(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, { users: listUsers() });
}

async function handleAdminLogs(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, { logs: listUserLogs(500) });
}

async function handleAdminDistributors(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, { distributors: listDistributors() });
}

async function handleAdminOnlineUsers(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, { onlineUsers: getRealtimeOnlineUsers() });
}

async function handleAdminAlerts(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, { alerts: listAlerts(300) });
}

async function handleAdminIpBlocks(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, { ipBlocks: listIpBlocks() });
}

async function handleAdminStats(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, { stats: getStats() });
}

async function handleAdminAlertStream(request, response) {
  const { token, admin } = getCurrentAdmin(request);
  if (!admin) {
    if (token) {
      clearCookie(response, ADMIN_COOKIE);
    }
    response.writeHead(401, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store"
    });
    response.end("관리자 인증이 필요합니다.");
    return;
  }

  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive"
  });

  const client = { response };
  adminAlertClients.add(client);
  writeSse(response, "ready", { ok: true });

  const heartbeat = setInterval(() => {
    try {
      response.write(": keepalive\n\n");
    } catch (error) {
      clearInterval(heartbeat);
      adminAlertClients.delete(client);
    }
  }, 20000);

  request.on("close", () => {
    clearInterval(heartbeat);
    adminAlertClients.delete(client);
  });
}

async function handleAdminDashboard(request, response) {
  if (!requireAdmin(request, response)) {
    return;
  }
  json(response, 200, buildDashboardPayload());
}

async function handleAdminCreateDistributor(request, response) {
  const admin = requireAdmin(request, response);
  if (!admin) {
    return;
  }

  const body = await readJsonBody(request);
  const name = normalizeText(body.name);
  const loginId = normalizeText(body.loginId);
  const password = String(body.password || "");
  const phone = normalizeText(body.phone);
  const email = normalizeText(body.email).toLowerCase();
  const birthDate = normalizeText(body.birthDate);
  const referrer = sanitizeReferralCode(body.referrer || body.referralCode || admin.username);
  const referralCode = sanitizeReferralCode(body.referralCode);
  const bankName = normalizeText(body.bankName);
  const accountNumber = normalizeText(body.accountNumber);
  const accountHolder = normalizeText(body.accountHolder);
  const branchCode = referralCode;

  if (!name || !loginId || !password || !phone || !email || !birthDate || !referralCode || !bankName || !accountNumber || !accountHolder) {
    json(response, 400, { message: "총판 생성 필수 항목을 모두 입력해 주세요." });
    return;
  }

  if (!validateEmail(email)) {
    json(response, 400, { message: "총판 이메일 형식이 올바르지 않습니다." });
    return;
  }

  if (!validateBirthDate(birthDate)) {
    json(response, 400, { message: "총판 생년월일은 YYYY-MM-DD 형식이어야 합니다." });
    return;
  }

  try {
    const distributor = createDistributor({
      name,
      loginId,
      password,
      phone,
      email,
      birthDate,
      referrer,
      referralCode,
      bankName,
      accountNumber,
      accountHolder,
      branchCode,
      status: "pending"
    });

    createAndBroadcastAlert({
      type: "distributor_create",
      actorType: "admin",
      actorId: admin.id,
      actorLoginId: admin.username,
      message: `${distributor.loginId} 총판 생성`,
      metadata: {
        referralCode: distributor.referralCode
      }
    });

    json(response, 201, {
      message: "총판이 생성되었습니다.",
      distributor
    });
  } catch (error) {
    const message = String(error.message || "");
    if (message.includes("distributors.login_id")) {
      json(response, 409, { message: "이미 사용 중인 총판 아이디입니다." });
      return;
    }
    if (message.includes("distributors.referral_code")) {
      json(response, 409, { message: "이미 사용 중인 추천인 코드입니다." });
      return;
    }
    json(response, 500, { message: "총판 생성 중 오류가 발생했습니다." });
  }
}

async function handleAdminUpdateUserStatus(request, response, userId) {
  const admin = requireAdmin(request, response);
  if (!admin) {
    return;
  }

  const body = await readJsonBody(request);
  const status = normalizeText(body.status);
  if (!validateStatus(status)) {
    json(response, 400, { message: "회원 상태 값이 올바르지 않습니다." });
    return;
  }

  const user = updateUserStatus(Number(userId), status);
  if (!user) {
    json(response, 404, { message: "회원을 찾을 수 없습니다." });
    return;
  }

  if (status === "blocked" || status === "rejected") {
    clearUserSessionsByUserId(user.id);
  }

  insertUserLog({
    userId: user.id,
    loginId: user.loginId,
    action: "admin_status_change",
    ipAddress: getRequestIp(request),
    userAgent: getUserAgent(request),
    details: JSON.stringify({
      status,
      admin: admin.username
    })
  });

  createAndBroadcastAlert({
    type: "user_status",
    actorType: "admin",
    actorId: admin.id,
    actorLoginId: admin.username,
    message: `${user.loginId} 회원 상태 변경`,
    metadata: {
      status
    }
  });

  json(response, 200, {
    message: "회원 상태가 변경되었습니다.",
    user
  });
}

async function handleAdminUpdateDistributorStatus(request, response, distributorId) {
  const admin = requireAdmin(request, response);
  if (!admin) {
    return;
  }

  const body = await readJsonBody(request);
  const status = normalizeText(body.status);
  if (!validateStatus(status)) {
    json(response, 400, { message: "총판 상태 값이 올바르지 않습니다." });
    return;
  }

  const distributor = updateDistributorStatus(Number(distributorId), status);
  if (!distributor) {
    json(response, 404, { message: "총판을 찾을 수 없습니다." });
    return;
  }

  createAndBroadcastAlert({
    type: "distributor_status",
    actorType: "admin",
    actorId: admin.id,
    actorLoginId: admin.username,
    message: `${distributor.loginId} 총판 상태 변경`,
    metadata: {
      status,
      referralCode: distributor.referralCode
    }
  });

  json(response, 200, {
    message: "총판 상태가 변경되었습니다.",
    distributor
  });
}

async function handleAdminCreateIpBlock(request, response) {
  const admin = requireAdmin(request, response);
  if (!admin) {
    return;
  }

  const body = await readJsonBody(request);
  const ipAddress = normalizeText(body.ipAddress);
  const reason = normalizeText(body.reason);

  if (!ipAddress) {
    json(response, 400, { message: "차단할 IP를 입력해 주세요." });
    return;
  }

  const block = createIpBlock({
    ipAddress,
    reason,
    createdByAdminId: admin.id
  });

  clearUserSessionsByIp(ipAddress);

  createAndBroadcastAlert({
    type: "ip_block",
    actorType: "admin",
    actorId: admin.id,
    actorLoginId: admin.username,
    message: `${ipAddress} IP 차단`,
    metadata: {
      reason
    }
  });

  json(response, 201, {
    message: "IP 차단이 적용되었습니다.",
    ipBlock: block
  });
}

async function handleAdminDeleteIpBlock(request, response, blockId) {
  const admin = requireAdmin(request, response);
  if (!admin) {
    return;
  }

  removeIpBlock(Number(blockId));

  createAndBroadcastAlert({
    type: "ip_unblock",
    actorType: "admin",
    actorId: admin.id,
    actorLoginId: admin.username,
    message: `IP 차단 해제 #${blockId}`,
    metadata: {
      blockId: Number(blockId)
    }
  });

  json(response, 200, { message: "IP 차단이 해제되었습니다." });
}

async function handleAdminMarkAlertRead(request, response, alertId) {
  if (!requireAdmin(request, response)) {
    return;
  }
  markAlertRead(Number(alertId));
  json(response, 200, { message: "알람을 확인 처리했습니다." });
}

// ── 설정 API 핸들러 ─────────────────────────────────────────────────────────

async function handleAdminGetSettings(request, response) {
  if (!requireAdmin(request, response)) return;
  json(response, 200, { settings: getAllSettings() });
}

async function handleAdminUpdateSettings(request, response) {
  const admin = requireAdmin(request, response);
  if (!admin) return;
  const body = await readJsonBody(request);

  const allowed = [
    "maintenance_emergency",
    "maintenance_emergency_title",
    "maintenance_emergency_message",
    "maintenance_scheduled_start",
    "maintenance_scheduled_end",
    "maintenance_scheduled_title",
    "maintenance_scheduled_message"
  ];

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      setSetting(key, body[key]);
    }
  }

  json(response, 200, { message: "설정이 저장되었습니다.", settings: getAllSettings() });
}

// ── 도메인 규칙 API 핸들러 ──────────────────────────────────────────────────

async function handleAdminGetDomainRules(request, response) {
  if (!requireAdmin(request, response)) return;
  json(response, 200, { rules: listDomainRules() });
}

async function handleAdminUpsertDomainRule(request, response) {
  const admin = requireAdmin(request, response);
  if (!admin) return;
  const body = await readJsonBody(request);

  const domain = String(body.domain || "").trim().toLowerCase();
  const referralCode = sanitizeReferralCode(body.referralCode || body.referral_code || "");
  const note = String(body.note || "").trim();

  if (!domain || !referralCode) {
    json(response, 400, { message: "도메인과 추천코드를 입력해 주세요." });
    return;
  }

  const rule = upsertDomainRule({ domain, referralCode, note });
  json(response, 200, { message: "도메인 규칙이 저장되었습니다.", rule });
}

async function handleAdminDeleteDomainRule(request, response, ruleId) {
  const admin = requireAdmin(request, response);
  if (!admin) return;
  deleteDomainRule(Number(ruleId));
  json(response, 200, { message: "도메인 규칙이 삭제되었습니다." });
}

// ── 공개 점검 정보 API (인증 불필요, 점검 페이지용) ─────────────────────────

function handleMaintenanceInfo(request, response) {
  const emergency = getSetting("maintenance_emergency", "0");
  const type = emergency === "1" ? "emergency" : "scheduled";
  const title = getSetting(
    emergency === "1" ? "maintenance_emergency_title" : "maintenance_scheduled_title",
    ""
  );
  const message = getSetting(
    emergency === "1" ? "maintenance_emergency_message" : "maintenance_scheduled_message",
    ""
  );
  const start = getSetting("maintenance_scheduled_start", "");
  const end = getSetting("maintenance_scheduled_end", "");

  json(response, 200, { type, title, message, start: start || null, end: end || null });
}

async function routeApi(request, response, pathname) {
  // 점검 정보 공개 API
  if (pathname === "/api/admin/maintenance-info" && request.method === "GET") {
    handleMaintenanceInfo(request, response);
    return;
  }

  if (pathname === "/api/public/context" && request.method === "GET") {
    await handlePublicContext(request, response);
    return;
  }

  if (pathname === "/api/auth/session" && request.method === "GET") {
    await handleUserSession(request, response);
    return;
  }
  if (pathname === "/api/auth/register" && request.method === "POST") {
    await handleRegister(request, response);
    return;
  }
  if (pathname === "/api/auth/login" && request.method === "POST") {
    await handleLogin(request, response);
    return;
  }
  if (pathname === "/api/auth/logout" && request.method === "POST") {
    await handleLogout(request, response);
    return;
  }

  if (pathname === "/api/admin/session" && request.method === "GET") {
    await handleAdminSession(request, response);
    return;
  }
  if (pathname === "/api/admin/login" && request.method === "POST") {
    await handleAdminLogin(request, response);
    return;
  }
  if (pathname === "/api/admin/logout" && request.method === "POST") {
    await handleAdminLogout(request, response);
    return;
  }
  if (pathname === "/api/admin/dashboard" && request.method === "GET") {
    await handleAdminDashboard(request, response);
    return;
  }
  if (pathname === "/api/admin/users" && request.method === "GET") {
    await handleAdminUsers(request, response);
    return;
  }
  if (pathname === "/api/admin/logs" && request.method === "GET") {
    await handleAdminLogs(request, response);
    return;
  }
  if (pathname === "/api/admin/distributors" && request.method === "GET") {
    await handleAdminDistributors(request, response);
    return;
  }
  if (pathname === "/api/admin/distributors" && request.method === "POST") {
    await handleAdminCreateDistributor(request, response);
    return;
  }
  if (pathname === "/api/admin/online-users" && request.method === "GET") {
    await handleAdminOnlineUsers(request, response);
    return;
  }
  if (pathname === "/api/admin/alerts" && request.method === "GET") {
    await handleAdminAlerts(request, response);
    return;
  }
  if (pathname === "/api/admin/ip-blocks" && request.method === "GET") {
    await handleAdminIpBlocks(request, response);
    return;
  }
  if (pathname === "/api/admin/ip-blocks" && request.method === "POST") {
    await handleAdminCreateIpBlock(request, response);
    return;
  }
  if (pathname === "/api/admin/stats" && request.method === "GET") {
    await handleAdminStats(request, response);
    return;
  }
  if (pathname === "/api/admin/alerts/stream" && request.method === "GET") {
    await handleAdminAlertStream(request, response);
    return;
  }

  const userStatusMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/status$/);
  if (userStatusMatch) {
    if (request.method !== "PATCH") {
      methodNotAllowed(response);
      return;
    }
    await handleAdminUpdateUserStatus(request, response, userStatusMatch[1]);
    return;
  }

  const distributorStatusMatch = pathname.match(/^\/api\/admin\/distributors\/(\d+)\/status$/);
  if (distributorStatusMatch) {
    if (request.method !== "PATCH") {
      methodNotAllowed(response);
      return;
    }
    await handleAdminUpdateDistributorStatus(request, response, distributorStatusMatch[1]);
    return;
  }

  const ipBlockMatch = pathname.match(/^\/api\/admin\/ip-blocks\/(\d+)$/);
  if (ipBlockMatch) {
    if (request.method !== "DELETE") {
      methodNotAllowed(response);
      return;
    }
    await handleAdminDeleteIpBlock(request, response, ipBlockMatch[1]);
    return;
  }

  const alertMatch = pathname.match(/^\/api\/admin\/alerts\/(\d+)\/read$/);
  if (alertMatch) {
    if (request.method !== "PATCH") {
      methodNotAllowed(response);
      return;
    }
    await handleAdminMarkAlertRead(request, response, alertMatch[1]);
    return;
  }

  // 설정 API
  if (pathname === "/api/admin/settings" && request.method === "GET") {
    await handleAdminGetSettings(request, response);
    return;
  }
  if (pathname === "/api/admin/settings" && request.method === "POST") {
    await handleAdminUpdateSettings(request, response);
    return;
  }

  // 도메인 규칙 API
  if (pathname === "/api/admin/domain-rules" && request.method === "GET") {
    await handleAdminGetDomainRules(request, response);
    return;
  }
  if (pathname === "/api/admin/domain-rules" && request.method === "POST") {
    await handleAdminUpsertDomainRule(request, response);
    return;
  }

  const domainRuleMatch = pathname.match(/^\/api\/admin\/domain-rules\/(\d+)$/);
  if (domainRuleMatch) {
    if (request.method !== "DELETE") {
      methodNotAllowed(response);
      return;
    }
    await handleAdminDeleteDomainRule(request, response, domainRuleMatch[1]);
    return;
  }

  notFound(response);
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname.startsWith("/api/")) {
      await routeApi(request, response, pathname);
      return;
    }

    // 점검 미들웨어 (API/어드민 경로 제외)
    const maintenancePage = checkMaintenance(pathname);
    if (maintenancePage) {
      if (fs.existsSync(maintenancePage)) {
        sendStaticFile(response, maintenancePage);
      } else {
        json(response, 503, { message: "서버 점검 중입니다." });
      }
      return;
    }

    if (pathname === "/backend/admin.html") {
      redirect(response, ADMIN_PATH, 302);
      return;
    }

    if (pathname === ADMIN_PATH || pathname === `${ADMIN_PATH}/`) {
      const { token, admin } = getCurrentAdmin(request);
      if (token && !admin) {
        clearCookie(response, ADMIN_COOKIE);
      }
      if (admin) {
        redirect(response, `${ADMIN_PATH}/dashboard`, 302);
        return;
      }
      sendStaticFile(response, ADMIN_PAGE_MAP.get("login"));
      return;
    }

    if (pathname.startsWith(`${ADMIN_PATH}/`)) {
      const route = pathname.slice(ADMIN_PATH.length + 1);
      const pageName = route.split("/")[0];

      if (!ADMIN_PAGE_MAP.has(pageName)) {
        notFound(response);
        return;
      }

      if (pageName === "login") {
        const { token, admin } = getCurrentAdmin(request);
        if (token && !admin) {
          clearCookie(response, ADMIN_COOKIE);
        }
        if (admin) {
          redirect(response, `${ADMIN_PATH}/dashboard`, 302);
          return;
        }
        sendStaticFile(response, ADMIN_PAGE_MAP.get("login"));
        return;
      }

      if (!requireAdminPage(request, response)) {
        return;
      }

      sendStaticFile(response, ADMIN_PAGE_MAP.get(pageName));
      return;
    }

    if (HTML_REDIRECT_MAP.has(pathname)) {
      redirect(response, HTML_REDIRECT_MAP.get(pathname));
      return;
    }

    if (PAGE_ROUTE_MAP.has(pathname)) {
      sendStaticFile(response, PAGE_ROUTE_MAP.get(pathname));
      return;
    }

    const filePath = safeJoin(ROOT_DIR, pathname);
    if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      sendStaticFile(response, filePath);
      return;
    }

    notFound(response);
  } catch (error) {
    json(response, 500, {
      message: "서버 처리 중 오류가 발생했습니다.",
      detail: process.env.NODE_ENV === "development" ? String(error.message || error) : undefined
    });
  }
});

const adminWss = new WebSocketServer({ noServer: true });
const userPresenceWss = new WebSocketServer({ noServer: true });

adminWss.on("connection", (socket) => {
  adminSocketClients.add(socket);

  try {
    socket.send(JSON.stringify({ event: "ready", ok: true }));
    socket.send(JSON.stringify({ event: "online_list", users: getRealtimeOnlineUsers() }));
  } catch (_error) {
  }

  socket.on("close", () => {
    adminSocketClients.delete(socket);
  });

  socket.on("error", () => {
    adminSocketClients.delete(socket);
  });
});

userPresenceWss.on("connection", (socket, request, user) => {
  addOnlineUserSocket(user, socket, request);

  socket.on("close", () => {
    removeOnlineUserSocket(socket);
  });

  socket.on("error", () => {
    removeOnlineUserSocket(socket);
  });
});

server.on("upgrade", (request, socket, head) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    const cookies = parseCookieHeader(request.headers.cookie || "");

    if (url.pathname === "/admin-ws") {
      const token = cookies[ADMIN_COOKIE];
      const admin = token ? getAdminBySession(token) : null;
      if (!admin) {
        socket.destroy();
        return;
      }

      adminWss.handleUpgrade(request, socket, head, (ws) => {
        adminWss.emit("connection", ws, request);
      });
      return;
    }

    if (url.pathname === "/user-presence-ws") {
      const token = cookies[USER_COOKIE];
      const user = token ? getUserBySession(token) : null;
      if (!user) {
        socket.destroy();
        return;
      }

      userPresenceWss.handleUpgrade(request, socket, head, (ws) => {
        userPresenceWss.emit("connection", ws, request, user);
      });
      return;
    }

    socket.destroy();
  } catch (_error) {
    socket.destroy();
  }
});

server.listen(PORT, () => {
  console.log(`MD Galaxy server listening on http://localhost:${PORT}`);
  console.log(`Admin console path: http://localhost:${PORT}${ADMIN_PATH}`);
});
