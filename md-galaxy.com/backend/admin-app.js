(function () {
  const ALERT_SOUND_MAP = {
    signup: "/audio/sign.mp3",
    login: "/audio/login.mp3",
    deposit: "/audio/deposit.mp3",
    withdraw: "/audio/withraw.mp3",
    admin_login: "/audio/have_a_good_time.mp3",
    user_status: "/audio/sign.mp3",
    distributor_create: "/audio/sign.mp3",
    distributor_status: "/audio/sign.mp3",
    ip_block: "/audio/deposit.mp3",
    ip_unblock: "/audio/login.mp3"
  };

  const state = {
    admin: null,
    dashboard: null,
    liveOnlineUsers: [],
    stream: null,
    socket: null,
    socketRetryTimer: null,
    pingTimer: null,
    titleTimer: null,
    titleBase: "",
    soundsReady: false,
    soundEnabled: true,
    audioPoolReady: false,
    seenAlertIds: {},
    pendingSound: null   /* soundsReady=false 일 때 도착한 알림 대기 */
  };

  const audioPool = {};

  function initAudioPool() {
    if (state.audioPoolReady) {
      return;
    }
    Object.keys(ALERT_SOUND_MAP).forEach((key) => {
      const audio = new Audio(ALERT_SOUND_MAP[key]);
      audio.preload = "auto";
      audio.volume = 1;
      audioPool[key] = audio;
    });
    state.audioPoolReady = true;
  }

  function pulseTitle(message) {
    if (state.titleTimer) {
      return;
    }
    state.titleBase = document.title || "MD Galaxy Admin";
    let on = false;
    let ticks = 0;
    state.titleTimer = window.setInterval(() => {
      on = !on;
      document.title = on ? `${message} | ${state.titleBase}` : state.titleBase;
      ticks += 1;
      if (ticks >= 10) {
        window.clearInterval(state.titleTimer);
        state.titleTimer = null;
        document.title = state.titleBase;
      }
    }, 900);
  }

  function notifyFallback(type) {
    if (!state.soundEnabled) {
      return;
    }
    const message = `[알림] ${type}`;
    pulseTitle(message);
    if (!("Notification" in window)) {
      return;
    }
    if (Notification.permission === "granted") {
      try {
        new Notification("MD Galaxy Admin", {
          body: `실시간 알림: ${type}`,
          icon: "/favicon.ico"
        });
      } catch (_error) {
      }
    }
  }

  function requestNotificationPermission() {
    if (!("Notification" in window)) {
      return;
    }
    if (Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }

  function getOrCreateSoundToggleButton() {
    let button = document.getElementById("soundToggleButton");
    if (button) {
      return button;
    }

    const logoutButton = document.getElementById("logoutButton");
    if (!logoutButton || !logoutButton.parentElement) {
      return null;
    }

    button = document.createElement("button");
    button.type = "button";
    button.id = "soundToggleButton";
    button.className = "secondary";
    logoutButton.parentElement.insertBefore(button, logoutButton);
    return button;
  }

  function updateSoundToggleUi() {
    const button = getOrCreateSoundToggleButton();
    if (!button) {
      return;
    }
    button.textContent = state.soundEnabled ? "🔊 알림 ON" : "🔇 알림 OFF";
    button.setAttribute("aria-pressed", state.soundEnabled ? "true" : "false");
  }

  function setSoundEnabled(next) {
    state.soundEnabled = Boolean(next);
    try {
      window.localStorage.setItem("md_admin_sound_enabled", state.soundEnabled ? "1" : "0");
    } catch (_error) {
    }
    updateSoundToggleUi();
  }

  function toggleSoundEnabled() {
    const next = !state.soundEnabled;
    setSoundEnabled(next);
    if (next) {
      requestNotificationPermission();
      if (!state.soundsReady) {
        unlockSounds();
      }
    }
  }

  function bindSoundToggleButton() {
    const button = getOrCreateSoundToggleButton();
    if (!button || button.dataset.bound === "1") {
      updateSoundToggleUi();
      return;
    }
    button.dataset.bound = "1";
    updateSoundToggleUi();
    button.addEventListener("click", toggleSoundEnabled);
  }

  function unlockSounds() {
    state.soundsReady = true;
    try {
      window.localStorage.setItem("md_admin_sound_unlocked", "1");
    } catch (_error) {
    }
    Object.values(audioPool).forEach((sound) => {
      sound.muted = true;
      sound.load();
      const p = sound.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          sound.pause();
          sound.currentTime = 0;
          sound.muted = false;
        }).catch(() => {
          sound.muted = false;
        });
      } else {
        sound.muted = false;
      }
    });
    /* unlock 직후 대기 중인 사운드 재생 */
    if (state.pendingSound) {
      const pt = state.pendingSound;
      state.pendingSound = null;
      window.setTimeout(() => playSound(pt), 100);
    }
  }

  function bindSoundUnlockByGesture() {
    const unlockOnce = () => {
      setSoundEnabled(true);
      unlockSounds();
      requestNotificationPermission();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
      window.removeEventListener("touchstart", unlockOnce);
    };

    window.addEventListener("pointerdown", unlockOnce, { once: true });
    window.addEventListener("keydown", unlockOnce, { once: true });
    window.addEventListener("touchstart", unlockOnce, { once: true });
  }

  function playSound(type) {
    console.log('[Sound] playSound 호출:', type, '| soundsReady:', state.soundsReady);
    if (!state.soundEnabled) {
      console.log('[Sound] 토글 OFF 상태로 스킵:', type);
      return;
    }
    if (!state.soundsReady) {
      console.warn('[Sound] 대기열 저장 — 아직 unlock 안됨 (첫 클릭/터치 필요)');
      state.pendingSound = type;   /* 마지막 미처리 알림을 기억 */
      notifyFallback(type);
      return;
    }
    const url = ALERT_SOUND_MAP[type];
    if (!url) {
      console.warn('[Sound] 스킵 — ALERT_SOUND_MAP에 없는 type:', type);
      return;
    }
    /* 매번 새 Audio 인스턴스로 재생 — pool 상태 충돌 방지 */
    const a = new Audio(url);
    a.volume = 1;
    a.play().then(() => {
      console.log('[Sound] 재생 성공:', type);
    }).catch((e) => {
      console.error('[Sound] 재생 실패:', type, e.message);
      notifyFallback(type);
    });
  }

  function ensureAdminAlertBridge(onAlert) {
    initAudioPool();
    bindSoundToggleButton();
    bindSoundUnlockByGesture();

    try {
      const savedEnabled = window.localStorage.getItem("md_admin_sound_enabled");
      if (savedEnabled === "0") {
        state.soundEnabled = false;
      }
      if (window.localStorage.getItem("md_admin_sound_unlocked") === "1") {
        unlockSounds();
      }
    } catch (_error) {
    }
    updateSoundToggleUi();

    connectAlertSocket(onAlert);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function statusLabel(status) {
    const map = {
      pending: "승인대기",
      approved: "승인",
      rejected: "거절",
      blocked: "차단"
    };
    return map[status] || status || "-";
  }

  function setMessage(message, type) {
    const box = document.getElementById("messageBox");
    if (!box) {
      return;
    }
    box.textContent = message || "";
    box.className = "message";
    if (!message) {
      return;
    }
    box.classList.add("visible");
    if (type) {
      box.classList.add(type);
    }
  }

  async function request(url, options) {
    const response = await fetch(url, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options && options.headers ? options.headers : {})
      },
      ...(options || {})
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || "요청 처리에 실패했습니다.");
    }
    return data;
  }

  async function refreshSession() {
    const session = await request("/api/admin/session");
    state.admin = session.admin;
    return state.admin;
  }

  async function loadDashboard() {
    state.dashboard = await request("/api/admin/dashboard");
    return state.dashboard;
  }

  function navPath(basePath, leaf) {
    return `${basePath}/${leaf}`;
  }

  function wireCommon(basePath, activeKey) {
    const pathBadge = document.getElementById("adminPathBadge");
    if (pathBadge) {
      pathBadge.textContent = window.location.pathname;
    }

    const dashboardLink = document.getElementById("navDashboard");
    const distributorsLink = document.getElementById("navDistributors");
    const membersLink = document.getElementById("navMembers");

    if (dashboardLink) {
      dashboardLink.href = navPath(basePath, "dashboard");
      dashboardLink.classList.toggle("active", activeKey === "dashboard");
    }
    if (distributorsLink) {
      distributorsLink.href = navPath(basePath, "distributors");
      distributorsLink.classList.toggle("active", activeKey === "distributors");
    }
    if (membersLink) {
      membersLink.href = navPath(basePath, "members");
      membersLink.classList.toggle("active", activeKey === "members");
    }

    const settingsLink = document.getElementById("navSettings");
    if (settingsLink) {
      settingsLink.href = navPath(basePath, "settings");
      settingsLink.classList.toggle("active", activeKey === "settings");
    }

    const logoutButton = document.getElementById("logoutButton");
    bindSoundToggleButton();
    if (logoutButton) {
      logoutButton.addEventListener("click", async () => {
        try {
          await request("/api/admin/logout", { method: "POST", body: JSON.stringify({}) });
          window.location.href = basePath;
        } catch (error) {
          setMessage(error.message, "error");
        }
      });
    }

    const adminName = document.getElementById("adminName");
    if (adminName && state.admin) {
      adminName.textContent = state.admin.username;
    }
  }

  function connectAlertSocket(onAlert) {
    disconnectAlertSocket();

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const socketUrl = `${protocol}//${window.location.host}/admin-ws`;
    const socket = new WebSocket(socketUrl);
    state.socket = socket;

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);

        if (payload && payload.event === "online_list" && Array.isArray(payload.users)) {
          state.liveOnlineUsers = payload.users;
          if (typeof onAlert === "function") {
            onAlert({ type: "online_list", users: payload.users });
          }
          return;
        }

        const alert = payload && payload.alert ? payload.alert : payload;
        if (!alert || !alert.type) {
          return;
        }
        const dedupeKey = alert.id || `${alert.type}:${alert.actorLoginId || ""}:${alert.createdAt || ""}`;
        if (!state.seenAlertIds[dedupeKey]) {
          state.seenAlertIds[dedupeKey] = true;
          playSound(alert.type);
        }
        if (typeof onAlert === "function") {
          onAlert(alert);
        }
      } catch (_error) {
      }
    };

    socket.onclose = () => {
      if (state.socket !== socket) {
        return;
      }
      state.socket = null;
      if (state.socketRetryTimer) {
        window.clearTimeout(state.socketRetryTimer);
      }
      state.socketRetryTimer = window.setTimeout(() => {
        state.socketRetryTimer = null;
        connectAlertSocket(onAlert);
      }, 3000);
    };

    socket.onerror = () => {
      try {
        socket.close();
      } catch (_error) {
      }
    };
  }

  function disconnectAlertSocket() {
    if (state.socketRetryTimer) {
      window.clearTimeout(state.socketRetryTimer);
      state.socketRetryTimer = null;
    }
    if (state.socket) {
      try {
        state.socket.close();
      } catch (_error) {
      }
      state.socket = null;
    }
  }

  function connectAlertStream(onAlert) {
    disconnectAlertStream();
    const stream = new EventSource("/api/admin/alerts/stream");
    state.stream = stream;

    stream.addEventListener("alert", (event) => {
      try {
        const alert = JSON.parse(event.data);
        console.log('[SSE] alert 수신:', alert);
        if (!state.seenAlertIds[alert.id]) {
          state.seenAlertIds[alert.id] = true;
          playSound(alert.type);
        } else {
          console.log('[SSE] 이미 처리한 alert.id, 스킵:', alert.id);
        }
        if (typeof onAlert === "function") {
          onAlert(alert);
        }
      } catch (_error) {
      }
    });

    stream.onerror = () => {
      if (state.stream !== stream) {
        return;
      }
      stream.close();
      state.stream = null;
      window.setTimeout(() => {
        if (!state.stream) {
          connectAlertStream(onAlert);
        }
      }, 2500);
    };
  }

  function disconnectAlertStream() {
    if (state.stream) {
      state.stream.close();
      state.stream = null;
    }
  }

  function startPolling(refreshFn) {
    stopPolling();
    state.pingTimer = window.setInterval(async () => {
      try {
        await refreshFn(true);
      } catch (_error) {
      }
    }, 12000);
  }

  function stopPolling() {
    if (state.pingTimer) {
      window.clearInterval(state.pingTimer);
      state.pingTimer = null;
    }
  }

  function renderKpis(stats) {
    const host = document.getElementById("kpiGrid");
    if (!host) {
      return;
    }

    const cards = [
      { label: "전체 회원", value: stats.users ? stats.users.total || 0 : 0 },
      { label: "승인 대기 회원", value: stats.users ? stats.users.pending || 0 : 0 },
      { label: "총판 수", value: stats.distributors ? stats.distributors.total || 0 : 0 },
      { label: "접속중 회원", value: stats.onlineUsers || 0 },
      { label: "IP 차단", value: stats.ipBlocks || 0 },
      { label: "미확인 알람", value: stats.unreadAlerts || 0 }
    ];

    host.innerHTML = cards.map((card) => {
      return `<article class="kpi"><strong>${escapeHtml(card.label)}</strong><span>${escapeHtml(card.value)}</span></article>`;
    }).join("");
  }

  function renderAlertBars(alerts) {
    const chart = document.getElementById("alertTypeChart");
    if (!chart) {
      return;
    }

    const countByType = {};
    alerts.forEach((item) => {
      countByType[item.type] = (countByType[item.type] || 0) + 1;
    });

    const entries = Object.entries(countByType).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const total = entries.reduce((sum, row) => sum + row[1], 0) || 1;
    const colors = ["#1d4e89", "#0f7a4f", "#b98524", "#8d3c9d", "#9f1f3a", "#7b8ba1", "#17a2a4", "#d47f20"];

    const width = 760;
    const height = 220;
    const padLeft = 110;
    const padTop = 16;
    const barH = 16;
    const gap = 9;

    const svgRows = entries.map((entry, idx) => {
      const y = padTop + idx * (barH + gap);
      const barW = Math.round((entry[1] / total) * (width - padLeft - 24));
      const fill = colors[idx % colors.length];
      return `
        <text x="8" y="${y + 12}" fill="#445c7a" font-size="12">${escapeHtml(entry[0])}</text>
        <rect x="${padLeft}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="${fill}" opacity="0.86"></rect>
        <text x="${padLeft + barW + 8}" y="${y + 12}" fill="#16385f" font-size="12" font-weight="700">${entry[1]}</text>
      `;
    }).join("");

    chart.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="알람 타입 분포 차트">${svgRows}</svg>`;

    const legend = document.getElementById("alertTypeLegend");
    if (legend) {
      legend.innerHTML = entries.map((entry, idx) => {
        const fill = colors[idx % colors.length];
        return `<span><i style="background:${fill}"></i>${escapeHtml(entry[0])} (${entry[1]})</span>`;
      }).join("");
    }
  }

  function renderSignupTrend(logs) {
    const chart = document.getElementById("signupTrendChart");
    if (!chart) {
      return;
    }

    const daily = {};
    logs.forEach((log) => {
      if (log.action !== "register") {
        return;
      }
      const key = String(log.created_at || "").slice(0, 10);
      if (!key) {
        return;
      }
      daily[key] = (daily[key] || 0) + 1;
    });

    const keys = Object.keys(daily).sort().slice(-10);
    const values = keys.map((k) => daily[k]);
    const max = Math.max(...values, 1);

    const width = 760;
    const height = 220;
    const padX = 28;
    const padY = 24;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const points = keys.map((key, idx) => {
      const x = padX + (keys.length <= 1 ? innerW / 2 : (idx / (keys.length - 1)) * innerW);
      const y = padY + innerH - (values[idx] / max) * innerH;
      return { key, value: values[idx], x, y };
    });

    const pathD = points.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
    const circles = points.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.8" fill="#1d4e89"></circle>`).join("");
    const labels = points.map((p) => `<text x="${p.x}" y="${height - 6}" text-anchor="middle" fill="#5f728d" font-size="10">${escapeHtml(p.key.slice(5))}</text>`).join("");

    chart.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="최근 가입 추세 차트">
      <rect x="0" y="0" width="${width}" height="${height}" fill="transparent"></rect>
      <path d="${pathD}" fill="none" stroke="#1d4e89" stroke-width="2.5"></path>
      ${circles}
      ${labels}
    </svg>`;
  }

  function renderRecentAlerts(alerts) {
    const body = document.getElementById("alertsTableBody");
    if (!body) {
      return;
    }

    if (!alerts.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty">표시할 알람이 없습니다.</td></tr>';
      return;
    }

    body.innerHTML = alerts.slice(0, 25).map((alert) => {
      return `<tr>
        <td>${escapeHtml(alert.createdAt)}</td>
        <td>${escapeHtml(alert.type)}</td>
        <td>${escapeHtml(alert.actorLoginId || "-")}</td>
        <td>${escapeHtml(alert.message)}</td>
        <td>${alert.readAt ? '<span class="badge">확인</span>' : '<span class="badge" style="background:rgba(184,108,0,0.16);color:#8a5700;">미확인</span>'}</td>
      </tr>`;
    }).join("");
  }

  function renderLiveOnlineUsers(list) {
    const body = document.getElementById("onlineLiveTableBody");
    if (!body) {
      return;
    }

    const users = Array.isArray(list) ? list : [];
    if (!users.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty">실시간 접속 회원이 없습니다.</td></tr>';
      return;
    }

    body.innerHTML = users.map((entry) => {
      return `<tr>
        <td><strong>${escapeHtml(entry.name || "-")}</strong><small>ID: ${escapeHtml(entry.loginId || "-")}</small></td>
        <td>${escapeHtml(entry.ipAddress || "-")}</td>
        <td>${escapeHtml(entry.connectedAt || "-")}</td>
        <td>${escapeHtml(entry.connections || 1)}</td>
        <td><small>${escapeHtml(entry.userAgent || "-")}</small></td>
      </tr>`;
    }).join("");
  }

  function buildStatusSelect(kind, id, current) {
    const options = ["pending", "approved", "rejected", "blocked"];
    const attr = kind === "user" ? "data-user-status" : "data-distributor-status";
    return `<select ${attr}="${id}">${options.map((status) => {
      const selected = status === current ? "selected" : "";
      return `<option value="${status}" ${selected}>${statusLabel(status)}</option>`;
    }).join("")}</select>`;
  }

  function bindSearchAndFilter(inputId, renderFn) {
    const input = document.getElementById(inputId);
    if (input) {
      input.addEventListener("input", renderFn);
    }
  }

  window.AdminApp = {
    state,
    request,
    refreshSession,
    loadDashboard,
    wireCommon,
    connectAlertStream,
    disconnectAlertStream,
    connectAlertSocket,
    disconnectAlertSocket,
    startPolling,
    stopPolling,
    unlockSounds,
    bindSoundUnlockByGesture,
    initAudioPool,
    setMessage,
    renderKpis,
    renderAlertBars,
    renderSignupTrend,
    renderRecentAlerts,
    renderLiveOnlineUsers,
    escapeHtml,
    statusLabel,
    buildStatusSelect,
    bindSearchAndFilter,
    playSound,
    ensureAdminAlertBridge
  };
})();
