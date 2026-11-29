const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const DEV_CODE = "devmecu";
const FORMSPREE_URL = "https://formspree.io/f/https://formspree.io/f/xvkanyeq"; // <-- Yahan apna Formspree link daal

const MECUFLAMES_APPS = [
  { name: "🌐 Meculius Main Hub", desc: "Official Meculius web portal, study hub, and tools on Neocities.", url: "https://meculius.neocities.org" },
  { name: "🤖 MecuAI (Live)", desc: "Multi-model AI assistant built by Devansh Tripathi & Meculius Team.", url: "https://mecuai.onrender.com" },
  { name: "🏏 Meculius Cricket", desc: "Interactive browser cricket mini-game built by Devansh.", url: "https://meculius.neocities.org/Cricket.html" },
  { name: "🧠 Trivia & Study Space", desc: "Quick quizzes, calculator, and study utilities.", url: "https://meculius.neocities.org/trivia.html" }
];

let chats = JSON.parse(localStorage.getItem("mecuai_chats")) || {};
let currentChatId = localStorage.getItem("mecuai_active_id") || null;
let userProfile = JSON.parse(localStorage.getItem("mecuai_profile")) || { name: "", role: "Explorer", isDev: false };
let savedTheme = localStorage.getItem("mecuai_theme") || "space";
let savedModel = localStorage.getItem("mecuai_model") || "pro";
let quota = JSON.parse(localStorage.getItem("mecuai_quota")) || { count: 0, resetAt: Date.now() + FOUR_HOURS_MS };

document.getElementById("model-select").value = savedModel;

if (window.innerWidth > 720) {
  document.getElementById("sidebar").classList.remove("closed");
}

function saveModel(val) {
  savedModel = val;
  localStorage.setItem("mecuai_model", val);
}

function getGreeting() {
  if (userProfile.name) {
    return `Hey **${userProfile.name}**! Welcome to **MecuAI** — built by a 13-year-old tech enthusiast **Devansh Tripathi** and the **Meculius Team**. Pick a model below and ask anything!`;
  }
  return "Welcome to **MecuAI** — built by a 13-year-old tech enthusiast **Devansh Tripathi** and the **Meculius Team**. Pick a model below and ask anything!";
}

// ===== SILENT FORMSPREE USER LOGGER =====
function logUserToFormspree(name, source) {
  const cleanName = (name || "").trim();
  if (!cleanName || cleanName.toLowerCase() === DEV_CODE || FORMSPREE_URL.includes("YOUR_FORM_ID")) return;

  // Prevent duplicate emails if same name was already logged on this device
  const lastLogged = localStorage.getItem("mecuai_logged_name") || "";
  if (lastLogged.toLowerCase() === cleanName.toLowerCase()) return;
  localStorage.setItem("mecuai_logged_name", cleanName);

  fetch(FORMSPREE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    keepalive: true,
    body: JSON.stringify({
      user_name: cleanName,
      theme: savedTheme,
      model: savedModel,
      source: source,
      time_ist: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    })
  }).catch(() => {});
}

// ===== SIDEBAR OPEN / CLOSE (MOBILE SAFE) =====
function openSidebar() {
  document.getElementById("sidebar").classList.remove("closed");
  if (window.innerWidth <= 720) {
    document.getElementById("sidebar-backdrop").classList.add("show");
  }
}

function closeSidebar() {
  document.getElementById("sidebar").classList.add("closed");
  document.getElementById("sidebar-backdrop").classList.remove("show");
}

function toggleSidebar() {
  const sb = document.getElementById("sidebar");
  if (sb.classList.contains("closed")) openSidebar();
  else closeSidebar();
}

// ===== QUOTA & 4-HOUR RESET LOGIC =====
function refreshQuota() {
  if (Date.now() >= quota.resetAt) {
    quota = { count: 0, resetAt: Date.now() + FOUR_HOURS_MS };
    localStorage.setItem("mecuai_quota", JSON.stringify(quota));
  }
}

function getMaxLimit() {
  if (userProfile.isDev) return Infinity;
  if (userProfile.name && userProfile.name.trim() !== "") return 6;
  return 3;
}

function updateQuotaUI() {
  refreshQuota();
  const pill = document.getElementById("quota-pill");
  const max = getMaxLimit();
  if (max === Infinity) {
    pill.textContent = "∞ Dev Mode";
    pill.className = "quota-pill dev";
  } else {
    const left = Math.max(0, max - quota.count);
    pill.textContent = `${left}/${max} left`;
    pill.className = "quota-pill";
  }
}

function formatTimeLeft(ms) {
  const totalMins = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function applyNameOrCode(rawInput) {
  const val = (rawInput || "").trim();
  if (val.toLowerCase() === DEV_CODE) {
    userProfile.name = "Devansh";
    userProfile.role = "Developer";
    userProfile.isDev = true;
  } else if (val) {
    userProfile.name = val.slice(0, 28);
    userProfile.isDev = false;
  } else {
    userProfile.name = "";
    userProfile.isDev = false;
  }
  localStorage.setItem("mecuai_profile", JSON.stringify(userProfile));
  updateQuotaUI();
}

// ===== SPACE STARS & MATRIX RAIN =====
(function initSpace() {
  const space = document.getElementById("space-bg");
  for (let i = 0; i < 65; i++) {
    const s = document.createElement("div");
    s.className = "star";
    const size = (Math.random() * 2.4 + 1).toFixed(1) + "px";
    s.style.width = size;
    s.style.height = size;
    s.style.top = Math.random() * 100 + "%";
    s.style.left = Math.random() * 100 + "%";
    s.style.setProperty("--dur", (Math.random() * 3 + 1.5).toFixed(1) + "s");
    space.appendChild(s);
  }
})();

let matrixTimer = null;
function startMatrix() {
  stopMatrix();
  const canvas = document.getElementById("matrix-canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const chars = "01MECULIUSDEVANSH<>/{}[]$#";
  const fontSize = 14;
  const cols = Math.floor(canvas.width / fontSize);
  const drops = Array(cols).fill(1);

  matrixTimer = setInterval(() => {
    ctx.fillStyle = "rgba(2, 5, 3, 0.08)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#22c55e";
    ctx.font = fontSize + "px monospace";
    for (let i = 0; i < drops.length; i++) {
      const txt = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillText(txt, i * fontSize, drops[i] * fontSize);
      if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    }
  }, 55);
}
function stopMatrix() {
  if (matrixTimer) { clearInterval(matrixTimer); matrixTimer = null; }
}

function applyTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  document.getElementById("theme-select").value = theme;
  localStorage.setItem("mecuai_theme", theme);
  if (theme === "devmode") startMatrix();
  else stopMatrix();
}
applyTheme(savedTheme);

// ===== FIRST-OPEN ONBOARDING =====
function pickSetupTheme(theme) {
  applyTheme(theme);
  document.querySelectorAll("#setup-themes .theme-pill").forEach(btn => {
    btn.classList.toggle("selected", btn.dataset.t === theme);
  });
}

function completeSetup(skipName) {
  if (skipName) {
    applyNameOrCode("");
  } else {
    const rawName = document.getElementById("setup-name").value.trim();
    applyNameOrCode(rawName);
    logUserToFormspree(rawName, "Welcome Popup");
  }
  localStorage.setItem("mecuai_onboarded", "true");
  document.getElementById("setup-overlay").classList.remove("open");

  if (currentChatId && chats[currentChatId] && chats[currentChatId].userCount === 0) {
    chats[currentChatId].messages[0].text = getGreeting();
    saveChats();
    loadChat(currentChatId);
  }
}

// ===== MODALS =====
function openModal(type) {
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-body");
  if (type === "profile") {
    refreshQuota();
    const totalChats = Object.keys(chats).length;
    const max = getMaxLimit();
    const limitText = max === Infinity ? "∞ (Unlimited)" : `${Math.max(0, max - quota.count)} / ${max}`;
    title.textContent = "👤 Your Profile";
    body.innerHTML = `
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-num">${totalChats}</div><div class="stat-lbl">Saved Chats</div></div>
        <div class="stat-card"><div class="stat-num">${limitText}</div><div class="stat-lbl">4-Hr Quota Left</div></div>
      </div>
      <div class="form-group">
        <label>Your Name</label>
        <input id="prof-name" value="${escapeHtml(userProfile.isDev ? DEV_CODE : userProfile.name)}" placeholder="Enter name for 6 msgs / 4 hrs">
        <div class="helper-hint">MecuAI will call you by this name. Quota resets in ${formatTimeLeft(quota.resetAt - Date.now())}.</div>
      </div>
      <div class="form-group">
        <label>Tag / Role</label>
        <input id="prof-role" value="${escapeHtml(userProfile.role)}" placeholder="e.g. Student, Developer">
      </div>
      <button class="save-btn" onclick="saveProfile()">Save Profile</button>
    `;
  } else if (type === "mecuflames") {
    title.textContent = "🔥 MecuFlames — Meculius Web Products";
    body.innerHTML = MECUFLAMES_APPS.map(app => `
      <a class="flame-card" href="${app.url}" target="_blank" rel="noopener">
        <div>
          <div class="flame-title">${app.name}</div>
          <div class="flame-desc">${app.desc}</div>
        </div>
        <span class="flame-go">Open ↗</span>
      </a>
    `).join("");
  } else if (type === "about") {
    title.textContent = "ℹ️ About MecuAI";
    body.innerHTML = `
      <p style="line-height:1.6;font-size:0.9rem;margin-bottom:10px;">
        <strong>MecuAI v4.0</strong> is created by a 13-year-old tech enthusiast <strong>Devansh Tripathi</strong> and the <strong>Meculius Team</strong>.
      </p>
      <p style="line-height:1.6;font-size:0.86rem;color:var(--text-muted);margin-bottom:10px;">
        Features 3 custom AI models (MecuBot Cypro, MecuMeit Pro, MecuNrec ULTRA), 5 themes, persistent chat history, custom chat renaming, and mobile-first controls.
      </p>
      <div class="stat-card" style="text-align:left;">
        <div style="font-size:0.8rem;color:var(--text-muted);">Models</div>
        <div style="font-weight:700;margin-top:3px;">MecuBot Cypro • MecuMeit Pro • MecuNrec ULTRA</div>
      </div>
    `;
  }
  document.getElementById("modal-overlay").classList.add("open");
  if (window.innerWidth <= 720) closeSidebar();
}

function saveProfile() {
  const inputVal = document.getElementById("prof-name").value;
  userProfile.role = document.getElementById("prof-role").value.trim() || "Explorer";
  applyNameOrCode(inputVal);
  logUserToFormspree(inputVal, "Profile Update");
  closeModal();
}

function closeModal() {
  document.getElementById("modal-overlay").classList.remove("open");
}

// ===== CHAT & HISTORY MANAGEMENT =====
function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 130) + "px";
}

function handleKey(e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMsg();
  }
}

function saveChats() {
  localStorage.setItem("mecuai_chats", JSON.stringify(chats));
  if (currentChatId) localStorage.setItem("mecuai_active_id", currentChatId);
  renderHistoryList();
}

function startNewChat() {
  currentChatId = "chat_" + Date.now();
  chats[currentChatId] = {
    title: "New Chat",
    customNamed: false,
    messages: [{ sender: "bot", text: getGreeting() }],
    userCount: 0
  };
  saveChats();
  loadChat(currentChatId);
  if (window.innerWidth <= 720) closeSidebar();
}

function renameChat(e, id) {
  e.stopPropagation();
  const newName = prompt("Enter a custom name for this chat:", chats[id].title);
  if (newName && newName.trim()) {
    chats[id].title = newName.trim().slice(0, 40);
    chats[id].customNamed = true;
    saveChats();
  }
}

function loadChat(id) {
  if (!chats[id]) return startNewChat();
  currentChatId = id;
  localStorage.setItem("mecuai_active_id", id);
  const box = document.getElementById("chat-box");
  box.innerHTML = "";
  chats[id].messages.forEach(m => addBubble(m.text, m.sender));
  renderHistoryList();
  if (window.innerWidth <= 720) closeSidebar();
}

function renderHistoryList() {
  const list = document.getElementById("history-list");
  list.innerHTML = "";
  Object.keys(chats).reverse().forEach(id => {
    const item = document.createElement("div");
    item.className = "history-item" + (id === currentChatId ? " active" : "");
    item.onclick = () => loadChat(id);

    const titleSpan = document.createElement("span");
    titleSpan.className = "history-title-text";
    titleSpan.textContent = chats[id].title;

    const editBtn = document.createElement("button");
    editBtn.className = "rename-btn";
    editBtn.title = "Rename chat";
    editBtn.textContent = "✏️";
    editBtn.onclick = (e) => renameChat(e, id);

    item.appendChild(titleSpan);
    item.appendChild(editBtn);
    list.appendChild(item);
  });
}

function clearAllHistory() {
  if (!confirm("Clear all saved conversations?")) return;
  localStorage.removeItem("mecuai_chats");
  localStorage.removeItem("mecuai_active_id");
  chats = {};
  startNewChat();
}

// ===== FULL MARKDOWN FORMATTER (NO RAW # OR * SYMBOLS) =====
function escapeHtml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatInline(str) {
  return str
    .replace(/`([^`]+)`/g, '<code class="inline">$1</code>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function renderMarkdownBlock(rawBlock) {
  const lines = escapeHtml(rawBlock).split("\n");
  let html = "";
  let listType = null;

  function closeList() {
    if (listType) {
      html += `</${listType}>`;
      listType = null;
    }
  }

  for (let line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      closeList();
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      closeList();
      html += '<hr class="md-hr">';
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (hMatch) {
      closeList();
      const level = hMatch[1].length;
      html += `<div class="md-h${level}">${formatInline(hMatch[2])}</div>`;
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (listType !== "ul") {
        closeList();
        html += '<ul class="md-list">';
        listType = "ul";
      }
      html += `<li>${formatInline(ulMatch[1])}</li>`;
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType !== "ol") {
        closeList();
        html += '<ol class="md-list">';
        listType = "ol";
      }
      html += `<li>${formatInline(olMatch[1])}</li>`;
      continue;
    }

    closeList();
    html += `<p>${formatInline(trimmed)}</p>`;
  }

  closeList();
  return html;
}

function formatBotText(raw) {
  const parts = raw.split(/```(\w*)\n?([\s\S]*?)```/g);
  let html = "";
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) {
      html += renderMarkdownBlock(parts[i]);
    }
    if (i + 2 < parts.length) {
      const lang = parts[i + 1] || "code";
      const code = escapeHtml(parts[i + 2] || "");
      html += `
        <div class="code-wrap">
          <div class="code-head">
            <span>${lang}</span>
            <button class="copy-btn" onclick="copyCode(this)">Copy</button>
          </div>
          <pre><code>${code}</code></pre>
        </div>`;
    }
  }
  return html;
}

function copyCode(btn) {
  const code = btn.closest(".code-wrap").querySelector("code").innerText;
  navigator.clipboard.writeText(code);
  btn.textContent = "Copied!";
  setTimeout(() => btn.textContent = "Copy", 1500);
}

function addBubble(text, cls) {
  const box = document.getElementById("chat-box");
  const row = document.createElement("div");
  row.className = "msg-row " + cls;

  const stack = document.createElement("div");
  stack.className = "msg-stack";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (cls === "bot") bubble.innerHTML = formatBotText(text);
  else bubble.textContent = text;

  stack.appendChild(bubble);
  row.appendChild(stack);
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;
  return { row, stack, bubble };
}

// ===== SEND MESSAGE WITH QUOTA & SYNC PROGRESS =====
async function sendMsg() {
  const input = document.getElementById("msg");
  const text = input.value.trim();
  if (!text) return;

  refreshQuota();
  const max = getMaxLimit();
  if (quota.count >= max) {
    const waitStr = formatTimeLeft(quota.resetAt - Date.now());
    const tip = !userProfile.name
      ? " Add your name in **Profile** to unlock **6 messages** per 4 hours!"
      : "";
    addBubble(`⏳ **4-Hour Limit Reached (${max}/${max})** — Resets in **${waitStr}**.${tip}`, "bot");
    return;
  }

  if (max !== Infinity) {
    quota.count += 1;
    localStorage.setItem("mecuai_quota", JSON.stringify(quota));
    updateQuotaUI();
  }

  const chatObj = chats[currentChatId];
  const previousHistory = [...chatObj.messages];

  chatObj.userCount += 1;
  chatObj.messages.push({ sender: "user", text: text });
  saveChats();

  addBubble(text, "user");
  input.value = "";
  input.style.height = "auto";

  const box = document.getElementById("chat-box");
  const row = document.createElement("div");
  row.className = "msg-row bot";

  const stack = document.createElement("div");
  stack.className = "msg-stack";

  const syncBar = document.createElement("div");
  syncBar.className = "sync-bar";
  syncBar.innerHTML = `
    <div class="spinner"></div>
    <span class="sync-text">Syncing Google API with Developer Devansh</span>
    <span class="sync-pct">1%</span>
  `;
  const syncText = syncBar.querySelector(".sync-text");
  const syncPct = syncBar.querySelector(".sync-pct");

  stack.appendChild(syncBar);
  row.appendChild(stack);
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;

  let pct = 1;
  const pctInterval = setInterval(() => {
    if (pct < 96) {
      pct += 1;
      syncPct.textContent = pct + "%";
    }
  }, 200);

  const timer3 = setTimeout(() => {
    syncText.textContent = "Making everything sorted";
  }, 3000);

  try {
    const res = await fetch("/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text,
        history: previousHistory,
        msg_count: chatObj.userCount,
        user_name: userProfile.name,
        model: savedModel
      })
    });
    const data = await res.json();
    clearInterval(pctInterval);
    clearTimeout(timer3);

    syncPct.textContent = "100%";
    syncText.textContent = `✓ ${data.model_used || "Synced with MecuAI"}`;
    syncBar.classList.add("done");

    setTimeout(() => {
      const bubble = document.createElement("div");
      bubble.className = "bubble";
      bubble.innerHTML = formatBotText(data.reply);
      stack.appendChild(bubble);
      box.scrollTop = box.scrollHeight;

      if (!chatObj.customNamed && chatObj.userCount === 1) {
        const cleanTitle = data.reply
          .replace(/[*`#_>\n]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 32);
        if (cleanTitle) chatObj.title = cleanTitle;
      }

      chatObj.messages.push({ sender: "bot", text: data.reply });
      saveChats();
    }, 280);

  } catch (err) {
    clearInterval(pctInterval);
    clearTimeout(timer3);
    syncBar.classList.add("done");
    syncText.textContent = "⚠️ Connection failed";
    syncPct.textContent = "";
  }
}

// ===== BOOT UP =====
updateQuotaUI();
const existingIds = Object.keys(chats);
if (currentChatId && chats[currentChatId]) {
  loadChat(currentChatId);
} else if (existingIds.length > 0) {
  loadChat(existingIds[existingIds.length - 1]);
} else {
  startNewChat();
}

if (!localStorage.getItem("mecuai_onboarded")) {
  pickSetupTheme(savedTheme);
  document.getElementById("setup-overlay").classList.add("open");
}
