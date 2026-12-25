// TikFinity Local Events API (ws://127.0.0.1:21213/) integration for Miku Starcloud Overlays
(function () {
  const params = new URLSearchParams(location.search);
  const port = params.get('port') || '21213';
  const demoMode = params.get('demo') === '1';
  const debugMode = params.get('debug') === '1';
  const resetGoal = params.get('reset') === '1';

  const storageKey = 'miku_tikfinity_goal_v1';
  let saved = {};
  try {
    if (!resetGoal) {
      saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    } else {
      localStorage.removeItem(storageKey);
    }
  } catch (_) {}

  const paramGoal = params.has('goal') ? parseInt(params.get('goal'), 10) : null;
  const paramFollowers = params.has('followers') ? parseInt(params.get('followers'), 10) : null;

  const state = {
    goalTitle: params.get('goalTitle') || 'META DE SEGUIDORES',
    goal: (paramGoal && paramGoal > 0) ? paramGoal : (saved.goal || 100),
    followers: (paramFollowers !== null && !isNaN(paramFollowers)) ? paramFollowers : (saved.followers || 0),
    likes: 0,
    shares: 0,
    connected: false
  };

  function saveState() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        followers: state.followers,
        goal: state.goal
      }));
    } catch (_) {}
  }

  // Inject styles for the interactive Goal Bar, Toast & Chat messages
  const style = document.createElement('style');
  style.textContent = `
    .miku-goal-wrap {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 10px;
      padding: 8px 16px;
      border-radius: 14px;
      background: rgba(8, 24, 46, 0.52);
      border: 1px solid rgba(108, 238, 255, 0.25);
    }
    .miku-goal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
    }
    .miku-goal-title {
      color: #6CEEFF;
      text-shadow: 0 0 12px rgba(44, 197, 216, 0.65);
    }
    .miku-goal-numbers {
      color: #FFFFFF;
      font-variant-numeric: tabular-nums;
    }
    .miku-goal-numbers span.sep {
      color: #FF3B53;
      margin: 0 4px;
    }
    .miku-goal-track {
      position: relative;
      width: 100%;
      height: 26px;
      border-radius: 999px;
      background: rgba(6, 16, 32, 0.9);
      border: 1.5px solid rgba(108, 238, 255, 0.30);
      overflow: hidden;
    }
    .miku-goal-fill {
      height: 100%;
      width: 0%;
      border-radius: 999px;
      background: linear-gradient(90deg, #2CC5D8, #6CEEFF, #FF3B53, #2CC5D8);
      background-size: 220% 100%;
      animation: mikuGoalShimmer 3s linear infinite;
      box-shadow: 0 0 18px rgba(44, 197, 216, 0.75);
      transition: width 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .miku-goal-fill.bump {
      filter: brightness(1.35);
    }
    @keyframes mikuGoalShimmer {
      0% { background-position: 0% 0%; }
      100% { background-position: 220% 0%; }
    }
    .miku-cta-pulse {
      transform: scale(1.06) !important;
      filter: brightness(1.35) !important;
      transition: transform 0.18s ease, filter 0.18s ease;
    }
    .miku-toast {
      position: absolute;
      left: 50%;
      top: 742px;
      transform: translateX(-50%) translateY(-10px);
      z-index: 20;
      padding: 10px 24px;
      border-radius: 999px;
      background: rgba(8, 24, 46, 0.94);
      border: 2px solid #6CEEFF;
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.45), 0 0 22px rgba(44, 197, 216, 0.55);
      color: #FFFFFF;
      font-size: 19px;
      font-weight: 800;
      letter-spacing: 0.8px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.25s ease, transform 0.25s ease;
      white-space: nowrap;
    }
    .miku-toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
    .miku-toast.pink { border-color: #FF3B53; box-shadow: 0 8px 26px rgba(0, 0, 0, 0.45), 0 0 22px rgba(255, 59, 83, 0.55); }
    .miku-chat-feed {
      position: absolute;
      inset: 12px 16px;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      gap: 8px;
      overflow: hidden;
    }
    .miku-chat-msg {
      padding: 8px 14px;
      border-radius: 12px;
      background: rgba(8, 24, 46, 0.65);
      border-left: 3px solid #2CC5D8;
      font-size: 20px;
      line-height: 1.3;
      color: #F4FFFF;
      animation: chatIn 0.25s ease;
      word-break: break-word;
    }
    .miku-chat-user {
      color: #6CEEFF;
      font-weight: 800;
      margin-right: 8px;
    }
    @keyframes chatIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .tikfinity-debug {
      position: absolute;
      top: 6px;
      right: 32px;
      z-index: 30;
      font-size: 12px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(8, 24, 46, 0.9);
      border: 1px solid rgba(108, 238, 255, 0.4);
      color: #A6F0FF;
    }
  `;
  document.head.appendChild(style);

  const goalWidgetUrl = params.get('goalWidget') || '';
  const alertWidgetUrl = params.get('alertWidget') || '';

  const stage = document.querySelector('.stage') || document.body;

  // Optional full-screen transparent TikFinity Alerts / My Actions widget
  if (alertWidgetUrl) {
    const alertFrame = document.createElement('iframe');
    alertFrame.src = alertWidgetUrl;
    alertFrame.allowTransparency = 'true';
    alertFrame.style.cssText = 'position:absolute;inset:0;width:1080px;height:1920px;border:0;background:transparent;pointer-events:none;z-index:25;';
    stage.appendChild(alertFrame);
  }

  // Build Goal UI inside #goal-slot-area (or embed TikFinity Goal Widget if goalWidgetUrl is provided)
  const goalSlot = document.getElementById('goal-slot-area');
  let goalTitleEl, goalCurrentEl, goalTargetEl, goalFillEl;
  if (goalSlot && goalWidgetUrl) {
    goalSlot.style.cssText = 'width:100%;height:100%;border-radius:14px;overflow:hidden;border:0;background:transparent;';
    goalSlot.innerHTML = '';
    const goalFrame = document.createElement('iframe');
    goalFrame.src = goalWidgetUrl;
    goalFrame.allowTransparency = 'true';
    goalFrame.style.cssText = 'width:100%;height:100%;border:0;background:transparent;';
    goalSlot.appendChild(goalFrame);
  } else if (goalSlot) {
    goalSlot.className = 'miku-goal-wrap';
    goalSlot.innerHTML = `
      <div class="miku-goal-header">
        <span class="miku-goal-title" id="tf-goal-title"></span>
        <span class="miku-goal-numbers">
          <span id="tf-goal-current">0</span><span class="sep">/</span><span id="tf-goal-target">100</span>
        </span>
      </div>
      <div class="miku-goal-track">
        <div class="miku-goal-fill" id="tf-goal-fill"></div>
      </div>
    `;
    goalTitleEl = document.getElementById('tf-goal-title');
    goalCurrentEl = document.getElementById('tf-goal-current');
    goalTargetEl = document.getElementById('tf-goal-target');
    goalFillEl = document.getElementById('tf-goal-fill');
  }

  // Toast element
  const toastEl = document.createElement('div');
  toastEl.className = 'miku-toast';
  stage.appendChild(toastEl);
  let toastTimer = null;

  function showToast(text, pink) {
    toastEl.textContent = text;
    toastEl.className = 'miku-toast show' + (pink ? ' pink' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 3200);
  }

  // Chat feed inside .chat-inner (if present on overlay-gameplay.html)
  const chatInner = document.querySelector('.chat-inner');
  let chatFeedEl = null;
  if (chatInner) {
    chatFeedEl = document.createElement('div');
    chatFeedEl.className = 'miku-chat-feed';
    chatInner.appendChild(chatFeedEl);
  }

  function pushChat(user, comment) {
    if (!chatFeedEl || !comment) return;
    const item = document.createElement('div');
    item.className = 'miku-chat-msg';
    const u = document.createElement('span');
    u.className = 'miku-chat-user';
    u.textContent = user + ':';
    const t = document.createElement('span');
    t.textContent = comment;
    item.appendChild(u);
    item.appendChild(t);
    chatFeedEl.appendChild(item);
    while (chatFeedEl.children.length > 10) {
      chatFeedEl.removeChild(chatFeedEl.firstChild);
    }
  }

  function pulseButton(selector) {
    const btn = document.querySelector(selector);
    if (!btn) return;
    btn.classList.add('miku-cta-pulse');
    setTimeout(() => btn.classList.remove('miku-cta-pulse'), 450);
  }

  function renderGoal(bump) {
    if (!goalSlot || !goalTitleEl) return;
    const pct = Math.min(100, Math.max(0, (state.followers / Math.max(1, state.goal)) * 100));
    const reached = state.followers >= state.goal;
    goalTitleEl.textContent = reached ? `★ ${state.goalTitle} BATIDA!` : `✦ ${state.goalTitle}`;
    goalCurrentEl.textContent = state.followers.toLocaleString('pt-BR');
    goalTargetEl.textContent = state.goal.toLocaleString('pt-BR');
    goalFillEl.style.width = pct.toFixed(1) + '%';
    if (bump) {
      goalFillEl.classList.add('bump');
      setTimeout(() => goalFillEl.classList.remove('bump'), 450);
    }
  }

  renderGoal(false);

  // Debug badge
  let debugEl = null;
  if (debugMode) {
    debugEl = document.createElement('div');
    debugEl.className = 'tikfinity-debug';
    debugEl.textContent = demoMode ? 'TikFinity: MODO DEMO' : `TikFinity: conectando (:${port})...`;
    stage.appendChild(debugEl);
  }

  function setDebug(txt) {
    if (debugEl) debugEl.textContent = txt;
  }

  function handleEvent(eventName, data) {
    const d = data || {};
    const name = d.nickname || d.uniqueId || d.username || 'Viewer';
    switch (eventName) {
      case 'follow': {
        state.followers += 1;
        saveState();
        renderGoal(true);
        pulseButton('.cta-row .cta-btn:nth-child(1)');
        showToast(`✦ Novo seguidor: ${name}!`, false);
        break;
      }
      case 'like': {
        const count = Number(d.likeCount || 1);
        state.likes += count;
        pulseButton('.cta-row .cta-btn:nth-child(2)');
        break;
      }
      case 'share': {
        state.shares += 1;
        pulseButton('.cta-row .cta-btn:nth-child(3)');
        showToast(`↗ ${name} compartilhou a live!`, false);
        break;
      }
      case 'gift': {
        const giftName = d.giftName || 'Presente';
        const repeat = Number(d.repeatCount || 1);
        showToast(`♥ ${name} enviou ${repeat}x ${giftName}!`, true);
        break;
      }
      case 'subscribe':
      case 'superfan': {
        showToast(`★ ${name} virou inscrito!`, true);
        break;
      }
      case 'chat': {
        pushChat(name, d.comment || d.message || '');
        break;
      }
    }
  }

  // Expose helper for manual testing in console
  window.MikuTikFinity = {
    setGoal: (followers, goal) => {
      if (typeof followers === 'number') state.followers = followers;
      if (typeof goal === 'number' && goal > 0) state.goal = goal;
      saveState();
      renderGoal(true);
    },
    trigger: handleEvent
  };

  if (demoMode) {
    const demoNames = ['Akemi', 'MikuFan01', 'Yara', 'Kaito_BR', 'LukaChan', 'Ren_02'];
    const demoMsgs = ['Amei a overlay!', 'Salve!!', 'Miku rainha ♥', 'Bongo cat mt fofo', 'Bora bater a meta!'];
    setInterval(() => {
      const n = demoNames[Math.floor(Math.random() * demoNames.length)];
      const r = Math.random();
      if (r < 0.40) {
        handleEvent('follow', { nickname: n });
      } else if (r < 0.70) {
        handleEvent('like', { nickname: n, likeCount: 5 });
      } else if (r < 0.85) {
        handleEvent('chat', { nickname: n, comment: demoMsgs[Math.floor(Math.random() * demoMsgs.length)] });
      } else {
        handleEvent('share', { nickname: n });
      }
    }, 2800);
    return;
  }

  // Connect to TikFinity Desktop local WebSocket
  function connect() {
    let ws;
    try {
      ws = new WebSocket(`ws://127.0.0.1:${port}/`);
    } catch (e) {
      setDebug('TikFinity: erro ao abrir WS');
      setTimeout(connect, 3000);
      return;
    }

    ws.onopen = () => {
      state.connected = true;
      setDebug(`TikFinity: Conectado (:${port})`);
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg && msg.event) {
          handleEvent(msg.event, msg.data);
        }
      } catch (_) {}
    };

    ws.onclose = () => {
      state.connected = false;
      setDebug(`TikFinity: reconectando (:${port})...`);
      setTimeout(connect, 2500);
    };

    ws.onerror = () => {
      try { ws.close(); } catch (_) {}
    };
  }

  connect();
})();
