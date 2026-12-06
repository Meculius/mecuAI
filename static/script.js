const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const DEV_CODE = "devmecu";

const MECUFLAMES_APPS = [
  { name: "🌐 Meculius Main Hub", desc: "Official Meculius web portal, study hub, and tools on Neocities.", url: "https://meculius.neocities.org" },
  { name: "🤖 MecuAI (Live)", desc: "Multi-model AI assistant built by Devansh Tripathi & Meculius Team.", url: "https://mecubot.onrender.com" },
  { name: "🏏 Meculius Cricket", desc: "Interactive browser cricket mini-game built by Devansh.", url: "https://meculius.neocities.org/Cricket.html" },
  { name: "🧠 Trivia & Study Space", desc: "Quick quizzes, calculator, and study utilities.", url: "https://meculius.neocities.org/trivia.html" }
];

const STARTER_PROMPTS = [
  { icon: "💻", title: "Write Python Code", prompt: "Write a clean Python program with comments for binary search." },
  { icon: "⚡", title: "Explain Simply", prompt: "Explain how quantum computers work in simple, crystal-clear points." },
  { icon: "🧮", title: "Math Step-by-Step", prompt: "Solve and explain a tricky quadratic equation step by step." },
  { icon: "🚀", title: "Project Ideas", prompt: "Give me 5 cool web app ideas I can build using HTML, CSS, and JavaScript." }
];

let chats = JSON.parse(localStorage.getItem("mecuai_chats")) || {};
let currentChatId = localStorage.getItem("mecuai_active_id") || null;
let userProfile = JSON.parse(localStorage.getItem("mecuai_profile")) || { name: "", role: "Explorer", isDev: false };
let savedTheme = localStorage.getItem("mecuai_theme") || "space";
let savedModel = localStorage.getItem("mecuai_model") || "pro";
let quota = JSON.parse(localStorage.getItem("mecuai_quota")) || { count: 0, resetAt: Date.now() + FOUR_HOURS_MS };
let activeAbortController = null;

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

// ===== SIDEBAR OPEN / CLOSE =====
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
    pill.textContent = `${left}/${max} left`; pill.className = "quota-pill"; } }  function formatTimeLeft(ms) { const totalMins = Math.max(1, Math.ceil(ms / 60000)); const h = Math.floor(totalMins / 60); const m = totalMins \% 60; return h > 0 ? `${h}h ${m}m` : `${m}m`;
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
  if (skipName) applyNameOrCode("");
  else applyNameOrCode(document.getElementById("setup-name").value);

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
    const limitText = max === Infinity ? "∞ (Unlimited)" : `${Math.max(0, max - quota.count)} /${max}`;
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
        <strong>MecuAI v4.2</strong> is created by a 13-year-old tech enthusiast <strong>Devansh Tripathi</strong> and the <strong>Meculius Team</strong>.
      </p>
      <p style="line-height:1.6;font-size:0.86rem;color:var(--text-muted);margin-bottom:10px;">
        Features real-time word-by-word streaming, 3 AI models (MecuBot Cypro, MecuMeit Pro, MecuNrec ULTRA), voice read-aloud, smart follow-up chips, 5 themes, and persistent chat history.
      </p>
      <div class="stat-card" style="text-align:left;">
        <div style="font-size:0.8rem;color:var(--text-muted);">Live Endpoint</div>
        <div style="font-weight:700;margin-top:3px;">mecubot.onrender.com</div>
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

function renderStarterChips(box) {
  const grid = document.createElement("div");
  grid.className = "starter-grid";
  grid.id = "starter-grid";
  grid.innerHTML = STARTER_PROMPTS.map(item => `
    <button class="starter-card" onclick="useQuickPrompt(${JSON.stringify(item.prompt).replace(/"/g, '&quot;')})">
      <div class="starter-icon">${item.icon}</div>
      <div class="starter-title">${item.title}</div>
      <div class="starter-sub">${item.prompt}</div>
    </button>
  `).join("");
  box.appendChild(grid);
}

function useQuickPrompt(promptText) {
  const input = document.getElementById("msg");
  input.value = promptText;
  sendMsg();
}

function loadChat(id) {
  if (!chats[id]) return startNewChat();
  currentChatId = id;
  localStorage.setItem("mecuai_active_id", id);
  const box = document.getElementById("chat-box");
  box.innerHTML = "";
  chats[id].messages.forEach((m, idx) => {
    const isLastBot = m.sender === "bot" && idx === chats[id].messages.length - 1 && idx > 0;
    addBubble(m.text, m.sender, {
      meta: m.meta || null,
      showActions: m.sender === "bot" && idx > 0,
      showFollowups: isLastBot
    });
  });
  if (chats[id].userCount === 0) {
    renderStarterChips(box);
  }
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

// ===== FULL MARKDOWN FORMATTER (WITH TABLES & BLOCKQUOTES) =====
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
  let tableRows = [];

  function closeList() {
    if (listType) {
      html += `</${listType}>`;
      listType = null;
    }
  }

  function flushTable() {
    if (tableRows.length === 0) return;
    html += '<div class="table-wrap"><table class="md-table">';
    tableRows.forEach((row, rIdx) => {
      const cells = row.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      if (rIdx === 1 && cells.every(c => /^:?-{2,}:?$/.test(c))) return;
      const tag = rIdx === 0 ? "th" : "td";
      html += "<tr>" + cells.map(c => `<${tag}>${formatInline(c)}</${tag}>`).join("") + "</tr>";
    });
    html += "</table></div>";
    tableRows = [];
  }

  for (let line of lines) {
    const trimmed = line.trim();

    if (/^\|.+\|$/.test(trimmed)) {
      closeList();
      tableRows.push(trimmed);
      continue;
    } else {
      flushTable();
    }

    if (!trimmed) {
      closeList();
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      closeList();
      html += '<hr class="md-hr">';
      continue;
    }

    if (trimmed.startsWith("&gt; ")) {
      closeList();
      html += `<blockquote class="md-quote">${formatInline(trimmed.slice(5))}</blockquote>`;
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
  flushTable();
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

// ===== INTERACTIVE MESSAGE ACTIONS (COPY, SPEAK, REGENERATE, FOLLOW-UPS) =====
function copyFullReply(btn, rawText) {
  navigator.clipboard.writeText(rawText);
  const old = btn.innerHTML;
  btn.innerHTML = "✓ Copied";
  setTimeout(() => btn.innerHTML = old, 1500);
}

function speakReply(btn, rawText) {
  if (!("speechSynthesis" in window)) return;
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    btn.innerHTML = "🔊 Listen";
    return;
  }
  const clean = rawText.replace(/```[\s\S]*?```/g, " code block ").replace(/[*`#_>|]/g, "");
  const utter = new SpeechSynthesisUtterance(clean);
  utter.rate = 1.03;
  btn.innerHTML = "⏹ Stop";
  utter.onend = () => { btn.innerHTML = "🔊 Listen"; };
  window.speechSynthesis.speak(utter);
}

function regenerateLastReply() {
  const chatObj = chats[currentChatId];
  if (!chatObj || chatObj.messages.length < 2) return;
  if (chatObj.messages[chatObj.messages.length - 1].sender === "bot") {
    chatObj.messages.pop();
  }
  const lastUser = chatObj.messages.pop();
  if (!lastUser) return;
  chatObj.userCount = Math.max(0, chatObj.userCount - 1);
  saveChats();
  loadChat(currentChatId);
  sendMsg(lastUser.text);
}

function getSmartFollowups(replyText) {
  const hasCode = replyText.includes("```");
  if (hasCode) {
    return ["Explain this code line-by-line", "Optimize & handle edge cases", "Convert to another language"];
  }
  if (replyText.length > 550) {
    return ["Summarize in 3 short bullets", "Give a real-world example", "Quiz me on this topic"];
  }
  return ["Explain in deeper detail", "Give a practical example", "What should I learn next?"];
}

function attachBotExtras(stack, rawText, metaText, showFollowups) {
  const actions = document.createElement("div");
  actions.className = "msg-actions";

  const copyBtn = document.createElement("button");
  copyBtn.className = "act-btn";
  copyBtn.innerHTML = "📋 Copy";
  copyBtn.onclick = () => copyFullReply(copyBtn, rawText);

  const speakBtn = document.createElement("button");
  speakBtn.className = "act-btn";
  speakBtn.innerHTML = "🔊 Listen";
  speakBtn.onclick = () => speakReply(speakBtn, rawText);

  const regenBtn = document.createElement("button");
  regenBtn.className = "act-btn";
  regenBtn.innerHTML = "🔄 Regenerate";
  regenBtn.onclick = regenerateLastReply;

  actions.appendChild(copyBtn);
  actions.appendChild(speakBtn);
  actions.appendChild(regenBtn);

  if (metaText) {
    const metaSpan = document.createElement("span");
    metaSpan.className = "reply-meta";
    metaSpan.textContent = metaText;
    actions.appendChild(metaSpan);
  }

  stack.appendChild(actions);

  if (showFollowups) {
    document.querySelectorAll(".followup-row").forEach(el => el.remove());
    const fRow = document.createElement("div");
    fRow.className = "followup-row";
    getSmartFollowups(rawText).forEach(q => {
      const chip = document.createElement("button");
      chip.className = "followup-chip";
      chip.textContent = "✨ " + q;
      chip.onclick = () => useQuickPrompt(q);
      fRow.appendChild(chip);
    });
    stack.appendChild(fRow);
  }
}

function addBubble(text, cls, opts = {}) {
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
  if (cls === "bot" && opts.showActions) {
    attachBotExtras(stack, text, opts.meta || "", opts.showFollowups);
  }
  row.appendChild(stack);
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;
  return { row, stack, bubble };
}

function stopStreaming() {
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
}

function setSendBtnMode(isStreaming) {
  const btn = document.getElementById("send-btn");
  if (isStreaming) {
    btn.textContent = "■";
    btn.title = "Stop generating";
    btn.classList.add("stop-mode");
    btn.onclick = stopStreaming;
  } else {
    btn.textContent = "↑";
    btn.title = "Send message";
    btn.classList.remove("stop-mode");
    btn.onclick = () => sendMsg();
  }
}

// ===== SEND MESSAGE WITH REAL-TIME STREAMING =====
async function sendMsg(overrideText = null) {
  const input = document.getElementById("msg");
  const text = (overrideText !== null ? overrideText : input.value).trim();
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

  const starterGrid = document.getElementById("starter-grid");
  if (starterGrid) starterGrid.remove();

  const chatObj = chats[currentChatId];
  const previousHistory = [...chatObj.messages];

  chatObj.userCount += 1;
  chatObj.messages.push({ sender: "user", text: text });
  saveChats();

  addBubble(text, "user");
  if (overrideText === null) {
    input.value = "";
    input.style.height = "auto";
  }

  const box = document.getElementById("chat-box");
  const row = document.createElement("div");
  row.className = "msg-row bot";

  const stack = document.createElement("div");
  stack.className = "msg-stack";

  const syncBar = document.createElement("div");
  syncBar.className = "sync-bar";
  syncBar.innerHTML = `
    <div class="spinner"></div>
    <span class="sync-text">Connecting to MecuBot Engine...</span>
    <span class="sync-pct">⚡</span>
  `;
  const syncText = syncBar.querySelector(".sync-text");
  const syncPct = syncBar.querySelector(".sync-pct");

  stack.appendChild(syncBar);
  row.appendChild(stack);
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;

  const startTime = performance.now();
  activeAbortController = new AbortController();
  setSendBtnMode(true);

  let fullReply = "";
  let modelUsed = "";
  let bubble = null;

  try {
    const res = await fetch("/ask_stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: activeAbortController.signal,
      body: JSON.stringify({
        message: text,
        history: previousHistory,
        msg_count: chatObj.userCount,
        user_name: userProfile.name,
        model: savedModel
      })
    });

    if (!res.ok) throw new Error("HTTP " + res.status);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n\n");
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const evt = JSON.parse(line.slice(6));

        if (evt.meta) {
          modelUsed = evt.meta.model;
          syncText.textContent = `Streaming via ${modelUsed}...`;
          syncPct.textContent = "LIVE";
        } else if (evt.chunk) {
          if (!bubble) {
            bubble = document.createElement("div");
            bubble.className = "bubble";
            stack.appendChild(bubble);
          }
          fullReply += evt.chunk;
          bubble.innerHTML = formatBotText(fullReply) + '<span class="stream-cursor">▋</span>';
          box.scrollTop = box.scrollHeight;
        } else if (evt.error) {
          throw new Error(evt.error);
        }
      }
    }

    const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
    const wordCount = fullReply.trim().split(/\s+/).filter(Boolean).length;
    const metaSummary = `${elapsed}s • ${wordCount} words`;

    syncBar.classList.add("done");
    syncText.textContent = `✓ ${modelUsed || "MecuAI"}`;
    syncPct.textContent = `${elapsed}s`;

    if (bubble) {
      bubble.innerHTML = formatBotText(fullReply);
      attachBotExtras(stack, fullReply, metaSummary, true);
    }

    if (!chatObj.customNamed && chatObj.userCount === 1 && fullReply) {
      const cleanTitle = fullReply
        .replace(/[*`#_>\n]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 32);
      if (cleanTitle) chatObj.title = cleanTitle;
    }

    chatObj.messages.push({ sender: "bot", text: fullReply, meta: metaSummary });
    saveChats();

  } catch (err) {
    if (err.name === "AbortError") {
      syncBar.classList.add("done");
      syncText.textContent = `⏹ Stopped (${modelUsed || "MecuAI"})`;
      syncPct.textContent = "";
      if (bubble && fullReply) {
        bubble.innerHTML = formatBotText(fullReply);
        attachBotExtras(stack, fullReply, "Stopped", false);
        chatObj.messages.push({ sender: "bot", text: fullReply, meta: "Stopped" });
        saveChats();
      }
    } else {
      if (max !== Infinity && quota.count > 0) {
        quota.count -= 1;
        localStorage.setItem("mecuai_quota", JSON.stringify(quota));
        updateQuotaUI();
      }
      syncBar.classList.add("done");
      syncText.textContent = err.message.startsWith("⚠️")
        ? err.message
        : "⚠️ Server waking up — please tap Send again in 5s";
      syncPct.textContent = "";
    }
  } finally {
    activeAbortController = null;
    setSendBtnMode(false);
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
