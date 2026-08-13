const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const els = {
  mode: document.getElementById("modeLabel"),
  state: document.getElementById("stateLabel"),
  maps: document.getElementById("mapCountLabel"),
  runners: document.getElementById("runnerLabel"),
  timer: document.getElementById("timerLabel"),
  points: document.getElementById("pointLabel"),
  message: document.getElementById("message"),
  account: document.getElementById("accountButton"),
  start: document.getElementById("startButton"),
  reset: document.getElementById("resetButton"),
  map: document.getElementById("mapButton"),
  help: document.getElementById("helpButton"),
  ranking: document.getElementById("rankingButton"),
  shop: document.getElementById("shopButton"),
  admin: document.getElementById("adminButton"),
  modePanel: document.getElementById("modePanel"),
  playerTag: document.getElementById("playerTag"),
  playerMeta: document.getElementById("playerMeta"),
  role: document.getElementById("roleLabel"),
  danger: document.getElementById("dangerLabel"),
  exitDirection: document.getElementById("exitDirectionLabel"),
  ping: document.getElementById("pingButton"),
  emote: document.getElementById("emoteButton"),
  focus: document.getElementById("focusButton"),
  chatLog: document.getElementById("chatLog"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),
  touchStick: document.getElementById("touchStick"),
  touchKnob: document.getElementById("touchKnob"),
  backdrop: document.getElementById("modalBackdrop"),
  helpModal: document.getElementById("helpModal"),
  accountModal: document.getElementById("accountModal"),
  rankingModal: document.getElementById("rankingModal"),
  adminModal: document.getElementById("adminModal"),
  adminLoginModal: document.getElementById("adminLoginModal"),
  shopModal: document.getElementById("shopModal"),
  rankingList: document.getElementById("rankingList"),
  shopList: document.getElementById("shopList"),
  myRequests: document.getElementById("myRequests"),
  adminRequests: document.getElementById("adminRequests"),
  signupForm: document.getElementById("signupForm"),
  loginForm: document.getElementById("loginForm"),
  logout: document.getElementById("logoutButton"),
  adminLoginForm: document.getElementById("adminLoginForm"),
  adminLogout: document.getElementById("adminLogoutButton"),
  adminSession: document.getElementById("adminSessionLabel"),
  adminCredentialForm: document.getElementById("adminCredentialForm"),
  adminForm: document.getElementById("adminForm"),
  resetAdmin: document.getElementById("resetAdminButton"),
  productForm: document.getElementById("productForm"),
};

const defaultSettings = {
  version: 3,
  cols: 81,
  rows: 55,
  players: 18,
  timeLimit: 240,
  mapViews: 3,
  mapRevealMs: 2100,
  stickSide: "right",
  taggerSpeed: 146,
};

const defaultAdmin = { id: "admin", password: "admin1234" };

const defaultProducts = [
  { id: "avatar-shadow", name: "섀도우 러너", cost: 120, type: "avatar", method: "instant", description: "어둠 속에서 윤곽이 선명한 고급 아바타." },
  { id: "item-focus", name: "집중 스캐너", cost: 80, type: "item", method: "instant", description: "한 판에서 주변 확인 도구를 강화하는 아이템." },
  { id: "gift-card", name: "기프트카드 신청", cost: 500, type: "gift", method: "approval", description: "운영자 승인 후 연락처/메일 확인을 거쳐 지급." },
];

const modes = {
  practice: {
    label: "연습",
    message: "연습모드입니다. 술래 없이 어둠 속에서 출구 감각을 익히세요.",
    extraPlayers: 0,
    tagger: false,
    points: false,
  },
  ai: {
    label: "AI전",
    message: "AI 술래전입니다. 술래는 출구를 향해 움직이다가 가까운 도망자를 추적합니다.",
    extraPlayers: 0,
    tagger: true,
    points: true,
  },
  survival: {
    label: "생존",
    message: "생존전입니다. 더 많은 도망자와 빠른 술래가 등장합니다.",
    extraPlayers: 10,
    tagger: true,
    speedBonus: 26,
    points: true,
  },
  pvp: {
    label: "PvP",
    message: "사람 대 사람 모드 준비 화면입니다. 현재는 로컬 AI로 규칙을 시뮬레이션합니다.",
    extraPlayers: 6,
    tagger: true,
    speedBonus: 12,
    points: true,
  },
};

const avatarStyles = {
  scout: { body: "#36d487", face: "#eafff4", label: "정찰자" },
  runner: { body: "#7ea1ff", face: "#eef3ff", label: "러너" },
  guard: { body: "#f3bd45", face: "#1b1304", label: "가드" },
  bot: { body: "#8ea0aa", face: "#f3f7f6", label: "도망자" },
  tagger: { body: "#ff5f6e", face: "#fff0f1", label: "술래" },
};

let settings = loadJson("mazeTagSettings", defaultSettings);
if (settings.version !== defaultSettings.version) {
  settings = structuredClone(defaultSettings);
  saveSettings();
}
let users = loadJson("mazeTagUsers", []);
let adminAccount = loadJson("mazeTagAdmin", defaultAdmin);
let adminLoggedIn = localStorage.getItem("mazeTagAdminSession") === "yes";
let products = loadJson("mazeTagProducts", defaultProducts);
let requests = loadJson("mazeTagRequests", []);
let currentUserId = localStorage.getItem("mazeTagCurrentUser") || "";
let currentUser = users.find((user) => user.id === currentUserId) || null;
let selectedMode = localStorage.getItem("mazeTagMode") || "practice";

let cols = settings.cols;
let rows = settings.rows;
let tile = 28;
let world = { w: cols * tile, h: rows * tile };
let view = { w: 1280, h: 720 };
let maze = [];
let visited = [];
let player;
let tagger;
let portal;
let bots = [];
let camera = { x: 0, y: 0 };
let running = false;
let mapViews = settings.mapViews;
let mapFlash = 0;
let escapeRank = 1;
let timeLeft = settings.timeLimit;
let lastTick = performance.now();
let touchVector = { x: 0, y: 0 };
let keys = new Set();

function loadJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === "object" ? value : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function saveUsers() {
  localStorage.setItem("mazeTagUsers", JSON.stringify(users));
}

function saveSettings() {
  localStorage.setItem("mazeTagSettings", JSON.stringify(settings));
}

function saveAdmin() {
  localStorage.setItem("mazeTagAdmin", JSON.stringify(adminAccount));
}

function saveProducts() {
  localStorage.setItem("mazeTagProducts", JSON.stringify(products));
}

function saveRequests() {
  localStorage.setItem("mazeTagRequests", JSON.stringify(requests));
}

function makeOdd(value) {
  const int = Math.max(5, Math.floor(Number(value) || 5));
  return int % 2 === 0 ? int + 1 : int;
}

function makeGrid() {
  cols = makeOdd(settings.cols);
  rows = makeOdd(settings.rows);
  world = { w: cols * tile, h: rows * tile };
  maze = Array.from({ length: rows }, () => Array(cols).fill(1));
  visited = Array.from({ length: rows }, () => Array(cols).fill(false));

  const stack = [{ x: 1, y: 1 }];
  maze[1][1] = 0;

  while (stack.length) {
    const current = stack[stack.length - 1];
    const dirs = shuffle([
      { x: 2, y: 0 },
      { x: -2, y: 0 },
      { x: 0, y: 2 },
      { x: 0, y: -2 },
    ]);
    const next = dirs
      .map((d) => ({ x: current.x + d.x, y: current.y + d.y, bx: current.x + d.x / 2, by: current.y + d.y / 2 }))
      .find((p) => p.x > 0 && p.x < cols - 1 && p.y > 0 && p.y < rows - 1 && maze[p.y][p.x] === 1);

    if (!next) {
      stack.pop();
      continue;
    }

    maze[next.by][next.bx] = 0;
    maze[next.y][next.x] = 0;
    stack.push({ x: next.x, y: next.y });
  }

  const extraPaths = Math.floor((cols * rows) / 18);
  for (let i = 0; i < extraPaths; i += 1) {
    const x = 1 + Math.floor(Math.random() * (cols - 2));
    const y = 1 + Math.floor(Math.random() * (rows - 2));
    if (x % 2 === 1 || y % 2 === 1) maze[y][x] = 0;
  }
}

function shuffle(items) {
  return items.sort(() => Math.random() - 0.5);
}

function cellCenter(x, y) {
  return { x: x * tile + tile / 2, y: y * tile + tile / 2 };
}

function randomFloor(farFrom) {
  const floors = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (maze[y][x] !== 0) continue;
      const c = cellCenter(x, y);
      const distance = farFrom ? Math.hypot(c.x - farFrom.x, c.y - farFrom.y) : 9999;
      if (distance > Math.min(world.w, world.h) * 0.28) floors.push({ x, y, ...c });
    }
  }
  return floors[Math.floor(Math.random() * floors.length)] || cellCenter(1, 1);
}

function centralFloor() {
  const floors = [];
  for (let y = Math.floor(rows * 0.25); y < Math.floor(rows * 0.75); y += 1) {
    for (let x = Math.floor(cols * 0.25); x < Math.floor(cols * 0.75); x += 1) {
      if (maze[y][x] === 0) floors.push({ x, y, ...cellCenter(x, y) });
    }
  }
  return floors[Math.floor(Math.random() * floors.length)] || randomFloor();
}

function newGame() {
  const mode = modes[selectedMode] || modes.practice;
  makeGrid();
  const spawn = centralFloor();

  player = {
    ...spawn,
    id: "U01",
    name: currentUser ? currentUser.id : "Guest",
    avatar: currentUser ? currentUser.avatar : "scout",
    r: 10,
    speed: 170,
    dir: 0,
    escaped: false,
  };

  portal = randomFloor(player);
  tagger = null;
  if (mode.tagger) {
    const tagSpot = randomFloor(portal);
    tagger = {
      x: tagSpot.x,
      y: tagSpot.y,
      id: "TAG",
      name: selectedMode === "pvp" ? "Player T" : "술래",
      avatar: "tagger",
      r: 11,
      speed: Number(settings.taggerSpeed) + (mode.speedBonus || 0),
      dir: 0,
      path: [],
      pathTimer: 0,
    };
  }

  const botCount = mode.tagger ? Math.max(0, settings.players + (mode.extraPlayers || 0) - 1) : 0;
  bots = Array.from({ length: botCount }, (_, index) => {
    const spot = randomFloor(portal);
    return {
      id: `U${String(index + 2).padStart(2, "0")}`,
      name: selectedMode === "pvp" ? `Player ${index + 2}` : `AI ${index + 2}`,
      avatar: "bot",
      x: spot.x,
      y: spot.y,
      r: 9,
      speed: 82 + Math.random() * 40,
      dir: 0,
      path: [],
      pathTimer: 0,
      escaped: false,
      caught: false,
    };
  });

  running = false;
  mapViews = settings.mapViews;
  mapFlash = 0;
  escapeRank = 1;
  timeLeft = settings.timeLimit;
  revealAround(player.x, player.y, 1);
  applyStickSide();
  els.modePanel.classList.remove("hidden");
  updateModeCards();
  updateHud("대기");
  showMessage(mode.message);
  addChat("시스템", `${mode.label} 모드가 준비되었습니다.`, true);
}

function startGame() {
  if (player.escaped) newGame();
  running = true;
  lastTick = performance.now();
  els.modePanel.classList.add("hidden");
  showMessage("현재 위치 주변과 이동 방향 전방만 보입니다. 전체지도는 필요할 때만 사용하세요.");
  addChat("시스템", "게임이 시작되었습니다.", true);
}

function update(dt) {
  if (!running) return;
  timeLeft = Math.max(0, timeLeft - dt);
  if (timeLeft <= 0) {
    running = false;
    showMessage("제한시간 종료. 새 미로로 다시 도전하세요.");
  }

  const input = getInput();
  if (input.x || input.y) {
    const len = Math.hypot(input.x, input.y) || 1;
    player.dir = Math.atan2(input.y, input.x);
    moveCircle(player, (input.x / len) * player.speed * dt, (input.y / len) * player.speed * dt);
  }

  revealAround(player.x, player.y, 1);
  moveTagger(dt);
  moveBots(dt);
  resolveRules();
  updateHud(running ? "진행" : undefined);
}

function getInput() {
  let x = touchVector.x;
  let y = touchVector.y;
  if (keys.has("arrowleft") || keys.has("a")) x -= 1;
  if (keys.has("arrowright") || keys.has("d")) x += 1;
  if (keys.has("arrowup") || keys.has("w")) y -= 1;
  if (keys.has("arrowdown") || keys.has("s")) y += 1;
  return { x, y };
}

function moveCircle(actor, dx, dy) {
  tryMove(actor, dx, 0);
  tryMove(actor, 0, dy);
}

function tryMove(actor, dx, dy) {
  const nx = actor.x + dx;
  const ny = actor.y + dy;
  const check = [
    [nx - actor.r, ny - actor.r],
    [nx + actor.r, ny - actor.r],
    [nx - actor.r, ny + actor.r],
    [nx + actor.r, ny + actor.r],
  ];
  if (check.every(([x, y]) => !isWallPixel(x, y))) {
    actor.x = nx;
    actor.y = ny;
  }
}

function isWallPixel(x, y) {
  const cx = Math.floor(x / tile);
  const cy = Math.floor(y / tile);
  return cx < 0 || cy < 0 || cx >= cols || cy >= rows || maze[cy][cx] === 1;
}

function moveTagger(dt) {
  if (!tagger) return;
  const target = Math.hypot(player.x - portal.x, player.y - portal.y) < 320 ? player : portal;
  followPath(tagger, target, tagger.speed * dt, 0.35);
}

function moveBots(dt) {
  bots.forEach((bot) => {
    if (bot.escaped || bot.caught) return;
    followPath(bot, portal, bot.speed * dt, 0.75);
  });
}

function followPath(actor, target, distance, refreshSeconds) {
  actor.pathTimer -= Math.min(0.05, distance / Math.max(1, actor.speed));
  if (!actor.path || actor.path.length === 0 || actor.pathTimer <= 0) {
    actor.path = findPath(actor, target);
    actor.pathTimer = refreshSeconds;
  }

  const next = actor.path[0];
  if (!next) return;
  const targetPoint = cellCenter(next.x, next.y);
  const dx = targetPoint.x - actor.x;
  const dy = targetPoint.y - actor.y;
  const len = Math.hypot(dx, dy) || 1;
  actor.dir = Math.atan2(dy, dx);
  if (len < 4) {
    actor.path.shift();
    return;
  }
  moveCircle(actor, (dx / len) * Math.min(distance, len), (dy / len) * Math.min(distance, len));
}

function findPath(fromActor, toActor) {
  const start = pixelToCell(fromActor.x, fromActor.y);
  const goal = pixelToCell(toActor.x, toActor.y);
  if (!isFloor(start.x, start.y) || !isFloor(goal.x, goal.y)) return [];

  const queue = [start];
  const seen = new Set([cellKey(start.x, start.y)]);
  const cameFrom = new Map();
  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  while (queue.length) {
    const current = queue.shift();
    if (current.x === goal.x && current.y === goal.y) break;
    dirs.forEach((dir) => {
      const nx = current.x + dir.x;
      const ny = current.y + dir.y;
      const key = cellKey(nx, ny);
      if (seen.has(key) || !isFloor(nx, ny)) return;
      seen.add(key);
      cameFrom.set(key, current);
      queue.push({ x: nx, y: ny });
    });
  }

  const path = [];
  let cursor = goal;
  let guard = cols * rows;
  while (guard > 0 && !(cursor.x === start.x && cursor.y === start.y)) {
    path.push(cursor);
    const prev = cameFrom.get(cellKey(cursor.x, cursor.y));
    if (!prev) return [];
    cursor = prev;
    guard -= 1;
  }
  path.reverse();
  return path.slice(0, 16);
}

function pixelToCell(x, y) {
  return { x: clamp(Math.floor(x / tile), 0, cols - 1), y: clamp(Math.floor(y / tile), 0, rows - 1) };
}

function isFloor(x, y) {
  return x >= 0 && y >= 0 && x < cols && y < rows && maze[y][x] === 0;
}

function cellKey(x, y) {
  return `${x},${y}`;
}

function resolveRules() {
  if (tagger) {
    bots.forEach((bot) => {
      if (!bot.caught && !bot.escaped && Math.hypot(bot.x - tagger.x, bot.y - tagger.y) < bot.r + tagger.r + 4) {
        bot.caught = true;
        award(4);
      }
      if (!bot.escaped && !bot.caught && Math.hypot(bot.x - portal.x, bot.y - portal.y) < 24) {
        bot.escaped = true;
        escapeRank += 1;
      }
    });

    if (!player.escaped && Math.hypot(player.x - tagger.x, player.y - tagger.y) < player.r + tagger.r + 3) {
      running = false;
      showMessage("술래에게 잡혔습니다. 다시 시도하거나 연습모드로 동선을 익혀보세요.");
      addChat("시스템", "술래에게 잡혔습니다.", true);
    }
  }

  if (!player.escaped && Math.hypot(player.x - portal.x, player.y - portal.y) < 26) {
    player.escaped = true;
    running = false;
    const base = selectedMode === "practice" ? 0 : Math.max(20, 140 - (escapeRank - 1) * 8);
    award(base);
    showMessage(base ? `${escapeRank}번째 탈출. ${currentUser ? `${base}P가 저장되었습니다.` : "게스트는 포인트가 저장되지 않습니다."}` : "연습모드 탈출 성공. 포인트 없이 감각만 익히는 모드입니다.");
    addChat("시스템", `${escapeRank}번째 탈출 성공.`, true);
  }
}

function award(value) {
  if (!currentUser || value <= 0) return;
  currentUser.points = (currentUser.points || 0) + value;
  currentUser.games = (currentUser.games || 0) + 1;
  users = users.map((user) => (user.id === currentUser.id ? currentUser : user));
  saveUsers();
}

function revealAround(x, y, radius) {
  const cx = Math.floor(x / tile);
  const cy = Math.floor(y / tile);
  for (let yy = cy - radius; yy <= cy + radius; yy += 1) {
    for (let xx = cx - radius; xx <= cx + radius; xx += 1) {
      if (yy >= 0 && xx >= 0 && yy < rows && xx < cols && Math.hypot(xx - cx, yy - cy) <= radius) {
        visited[yy][xx] = true;
      }
    }
  }
}

function useMap() {
  if (mapViews <= 0) return;
  mapViews -= 1;
  mapFlash = settings.mapRevealMs;
  showMessage(`전체지도 표시 중입니다. 내 위치와 출구가 함께 보입니다. 출구는 ${directionToPortal()} 방향입니다.`);
  addChat("시스템", `전체지도 사용. 남은 횟수 ${mapViews}회.`, true);
  updateHud();
}

function directionToPortal() {
  const dx = portal.x - player.x;
  const dy = portal.y - player.y;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "동쪽" : "서쪽";
  return dy > 0 ? "남쪽" : "북쪽";
}

function draw() {
  resizeCanvas();
  ctx.clearRect(0, 0, view.w, view.h);

  if (mapFlash > 0) {
    drawFullMapView();
    return;
  }

  camera.x = clamp(player.x - view.w / 2, 0, Math.max(0, world.w - view.w));
  camera.y = clamp(player.y - view.h / 2, 0, Math.max(0, world.h - view.h));
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  ctx.fillStyle = "#000000";
  ctx.fillRect(camera.x, camera.y, view.w, view.h);
  ctx.save();
  applyVisibilityClip();
  drawWorld();
  ctx.restore();
  ctx.restore();
}

function drawWorld() {
  drawMaze();
  drawPortal();
  drawActors();
}

function drawFullMapView() {
  const pad = 28;
  const scale = Math.min((view.w - pad * 2) / world.w, (view.h - pad * 2) / world.h);
  const ox = (view.w - world.w * scale) / 2;
  const oy = (view.h - world.h * scale) / 2;

  ctx.fillStyle = "#030606";
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  drawMaze();
  drawMapMarker(portal.x, portal.y, "#4fd1ff", "출구");
  if (tagger) drawMapMarker(tagger.x, tagger.y, "#ff5f6e", "술래");
  drawMapMarker(player.x, player.y, "#36d487", "내 위치");
  ctx.restore();

  ctx.fillStyle = "rgba(7, 11, 10, 0.86)";
  ctx.fillRect(18, 18, 250, 58);
  ctx.fillStyle = "#f2f7f3";
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("전체지도", 32, 30);
  ctx.font = "12px Arial";
  ctx.fillStyle = "#9fb0aa";
  ctx.fillText("내 위치와 출구 확인 전용 화면", 32, 52);
}

function drawMapMarker(x, y, color, label) {
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(label, x, y - 26);
}

function drawMaze() {
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      ctx.fillStyle = maze[y][x] ? "#263430" : "#101916";
      ctx.fillRect(x * tile, y * tile, tile, tile);
      if (maze[y][x]) {
        ctx.fillStyle = "#344641";
        ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
      }
    }
  }
}

function drawPortal() {
  const pulse = 19 + Math.sin(performance.now() / 130) * 4;
  ctx.beginPath();
  ctx.arc(portal.x, portal.y, pulse, 0, Math.PI * 2);
  ctx.fillStyle = "#4fd1ff";
  ctx.fill();
  ctx.strokeStyle = "#f3bd45";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#061315";
  ctx.font = "bold 11px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", portal.x, portal.y);
}

function drawActors() {
  bots.forEach((bot) => {
    if (!bot.escaped && !bot.caught) drawAvatar(bot);
  });
  if (tagger) drawAvatar(tagger);
  drawAvatar(player, true);
}

function drawAvatar(actor, isPlayer = false) {
  const style = avatarStyles[actor.avatar] || avatarStyles.bot;
  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.rotate(actor.dir || 0);

  ctx.beginPath();
  ctx.roundRect(-actor.r, -actor.r * 0.9, actor.r * 2, actor.r * 1.8, 7);
  ctx.fillStyle = style.body;
  ctx.fill();
  ctx.lineWidth = isPlayer ? 3 : 2;
  ctx.strokeStyle = isPlayer ? "#ffffff" : "rgba(0,0,0,.35)";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(actor.r + 10, 0);
  ctx.lineTo(actor.r - 2, -6);
  ctx.lineTo(actor.r - 2, 6);
  ctx.closePath();
  ctx.fillStyle = style.face;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 10px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(actor.id, actor.x, actor.y + 1);
  ctx.font = "11px Arial";
  ctx.fillStyle = actor.avatar === "tagger" ? "#ffb9bf" : "#d9e7e1";
  ctx.fillText(actor.name, actor.x, actor.y - actor.r - 12);
}

function applyVisibilityClip() {
  ctx.beginPath();
  const playerCell = pixelToCell(player.x, player.y);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!visited[y][x]) continue;
      if (Math.hypot(x - playerCell.x, y - playerCell.y) > 5) continue;
      ctx.rect(x * tile, y * tile, tile, tile);
    }
  }

  ctx.moveTo(player.x + 58, player.y);
  ctx.arc(player.x, player.y, 58, 0, Math.PI * 2);

  ctx.moveTo(player.x, player.y);
  ctx.arc(player.x, player.y, 128, player.dir - 0.25, player.dir + 0.25);
  ctx.closePath();
  ctx.clip();
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.floor(rect.width * dpr));
  const h = Math.max(1, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  view = { w: rect.width, h: rect.height };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function updateHud(forcedState) {
  const mode = modes[selectedMode] || modes.practice;
  if (forcedState) els.state.textContent = forcedState;
  els.mode.textContent = mode.label;
  els.maps.textContent = `${mapViews}회`;
  els.runners.textContent = `${1 + bots.filter((bot) => !bot.caught && !bot.escaped).length}명`;
  els.timer.textContent = `${Math.ceil(timeLeft)}초`;
  els.points.textContent = currentUser ? `${currentUser.points || 0}P` : "게스트";
  els.account.textContent = currentUser ? currentUser.id : "회원가입/로그인";
  els.playerTag.textContent = player.id;
  els.playerMeta.textContent = currentUser ? `${avatarStyles[currentUser.avatar].label} · ${currentUser.id}` : "게스트 플레이";
  els.role.textContent = tagger ? "도망자" : "탐험자";
  els.exitDirection.textContent = directionToPortal();
  updateDangerLabel();
  els.map.disabled = mapViews <= 0;
}

function updateDangerLabel() {
  els.danger.classList.remove("danger", "warn");
  if (!tagger) {
    els.danger.textContent = "없음";
    return;
  }
  const distance = Math.hypot(player.x - tagger.x, player.y - tagger.y);
  if (distance < 180) {
    els.danger.textContent = "위험";
    els.danger.classList.add("danger");
  } else if (distance < 360) {
    els.danger.textContent = "주의";
    els.danger.classList.add("warn");
  } else {
    els.danger.textContent = "안전";
  }
}

function showMessage(text) {
  els.message.textContent = text;
}

function addChat(name, text, system = false) {
  if (!els.chatLog) return;
  const line = document.createElement("div");
  line.className = `chat-line${system ? " system" : ""}`;
  line.textContent = system ? text : `${name}: ${text}`;
  els.chatLog.appendChild(line);
  els.chatLog.scrollTop = els.chatLog.scrollHeight;
}

function handleChat(event) {
  event.preventDefault();
  const text = els.chatInput.value.trim();
  if (!text) return;
  addChat(currentUser ? currentUser.id : "Guest", text);
  els.chatInput.value = "";
}

function ping() {
  const text = `핑: ${directionToPortal()} 방향에 출구 단서가 있습니다.`;
  showMessage(text);
  addChat(currentUser ? currentUser.id : "Guest", text);
}

function emote() {
  const text = selectedMode === "practice" ? "신호: 연습 중입니다." : "신호: 술래 주의, 주변을 확인하세요.";
  showMessage(text);
  addChat(currentUser ? currentUser.id : "Guest", text);
}

function focusView() {
  revealAround(player.x, player.y, 3);
  showMessage("집중: 현재 위치 주변을 조금 더 넓게 확인했습니다.");
}

function setMode(modeName) {
  selectedMode = modeName;
  localStorage.setItem("mazeTagMode", selectedMode);
  newGame();
}

function updateModeCards() {
  document.querySelectorAll(".mode-card").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === selectedMode);
  });
}

function openModal(modal) {
  [els.helpModal, els.accountModal, els.rankingModal, els.adminModal, els.adminLoginModal, els.shopModal].forEach((item) => {
    item.hidden = item !== modal;
  });
  els.backdrop.hidden = false;
  if (modal === els.rankingModal) renderRanking();
  if (modal === els.adminModal) fillAdminForm();
  if (modal === els.adminModal) renderAdminRequests();
  if (modal === els.shopModal) renderShop();
}

function closeModals() {
  els.backdrop.hidden = true;
  [els.helpModal, els.accountModal, els.rankingModal, els.adminModal, els.adminLoginModal, els.shopModal].forEach((item) => {
    item.hidden = true;
  });
}

function renderRanking() {
  const ranked = [...users].sort((a, b) => (b.points || 0) - (a.points || 0));
  els.rankingList.innerHTML = "";
  if (!ranked.length) {
    const empty = document.createElement("li");
    empty.append(makeText("span", "-"), makeText("span", "등록된 회원이 없습니다."), makeText("strong", "0P"));
    els.rankingList.appendChild(empty);
    return;
  }
  ranked.forEach((user, index) => {
    const li = document.createElement("li");
    const profile = document.createElement("span");
    profile.append(document.createTextNode(user.id), document.createElement("br"), makeText("small", `${user.email} · ${user.phone}`));
    li.append(makeText("span", String(index + 1)), profile, makeText("strong", `${user.points || 0}P`));
    els.rankingList.appendChild(li);
  });
}

function renderShop() {
  els.shopList.innerHTML = "";
  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "shop-card";
    const header = document.createElement("header");
    const title = makeText("h3", product.name);
    const cost = makeText("span", `${product.cost}P`);
    cost.className = "cost";
    header.append(title, cost);
    const desc = makeText("p", product.description);
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.append(makePill(product.type), makePill(product.method));
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = product.method === "instant" ? "교환" : "신청";
    button.addEventListener("click", () => requestProduct(product.id));
    card.append(header, desc, meta, button);
    els.shopList.appendChild(card);
  });
  renderMyRequests();
}

function makePill(text) {
  const pill = makeText("span", text);
  pill.className = "pill";
  return pill;
}

function renderMyRequests() {
  els.myRequests.innerHTML = "";
  if (!currentUser) {
    els.myRequests.append(makeText("div", "회원 로그인 후 신청 내역을 볼 수 있습니다."));
    return;
  }
  const mine = requests.filter((request) => request.userId === currentUser.id);
  if (!mine.length) {
    els.myRequests.append(makeText("div", "아직 신청 내역이 없습니다."));
    return;
  }
  mine.forEach((request) => els.myRequests.appendChild(renderRequestRow(request)));
}

function renderAdminRequests() {
  els.adminRequests.innerHTML = "";
  if (!requests.length) {
    els.adminRequests.append(makeText("div", "접수된 상품 신청이 없습니다."));
    return;
  }
  requests.slice().reverse().forEach((request) => els.adminRequests.appendChild(renderRequestRow(request, true)));
}

function renderRequestRow(request, admin = false) {
  const row = document.createElement("div");
  row.className = "request-row";
  const product = products.find((item) => item.id === request.productId);
  row.append(
    makeText("strong", product ? product.name : request.productId),
    document.createElement("br"),
    document.createTextNode(`${request.userId} · ${request.status} · ${new Date(request.createdAt).toLocaleString()}`)
  );
  if (admin && request.status === "대기") {
    const approve = document.createElement("button");
    approve.type = "button";
    approve.textContent = "승인";
    approve.addEventListener("click", () => updateRequestStatus(request.id, "승인"));
    const reject = document.createElement("button");
    reject.type = "button";
    reject.textContent = "반려";
    reject.className = "secondary-button";
    reject.addEventListener("click", () => updateRequestStatus(request.id, "반려"));
    row.append(document.createElement("br"), approve, reject);
  }
  return row;
}

function requestProduct(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;
  if (!currentUser) {
    showMessage("상품 신청은 회원 로그인 후 가능합니다.");
    openModal(els.accountModal);
    return;
  }
  if ((currentUser.points || 0) < product.cost) {
    showMessage("포인트가 부족합니다.");
    return;
  }
  currentUser.points -= product.cost;
  users = users.map((user) => (user.id === currentUser.id ? currentUser : user));
  saveUsers();
  const status = product.method === "instant" ? "지급완료" : "대기";
  requests.push({ id: `REQ-${Date.now()}`, productId, userId: currentUser.id, status, createdAt: Date.now() });
  saveRequests();
  renderShop();
  updateHud();
  showMessage(`${product.name} ${product.method === "instant" ? "교환 완료" : "신청 완료"}.`);
}

function updateRequestStatus(requestId, status) {
  requests = requests.map((request) => (request.id === requestId ? { ...request, status } : request));
  saveRequests();
  renderAdminRequests();
}

function makeText(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function handleSignup(event) {
  event.preventDefault();
  const id = document.getElementById("signupId").value.trim();
  const password = document.getElementById("signupPassword").value;
  const email = document.getElementById("signupEmail").value.trim();
  const phone = document.getElementById("signupPhone").value.trim();
  const avatar = document.getElementById("signupAvatar").value;
  if (!id || !password || !email || !phone) return;
  if (users.some((user) => user.id === id)) {
    showMessage("이미 존재하는 아이디입니다.");
    return;
  }
  currentUser = { id, password, email, phone, avatar, points: 150, games: 0 };
  users.push(currentUser);
  currentUserId = id;
  localStorage.setItem("mazeTagCurrentUser", id);
  saveUsers();
  closeModals();
  newGame();
  showMessage(`${id} 회원가입 완료. 이제 탈출 포인트가 저장됩니다.`);
}

function handleLogin(event) {
  event.preventDefault();
  const id = document.getElementById("loginId").value.trim();
  const password = document.getElementById("loginPassword").value;
  const user = users.find((item) => item.id === id && item.password === password);
  if (!user) {
    showMessage("아이디 또는 비밀번호가 맞지 않습니다.");
    return;
  }
  currentUser = user;
  currentUserId = id;
  localStorage.setItem("mazeTagCurrentUser", id);
  closeModals();
  newGame();
  showMessage(`${id} 회원으로 로그인했습니다.`);
}

function logout() {
  currentUser = null;
  currentUserId = "";
  localStorage.removeItem("mazeTagCurrentUser");
  closeModals();
  newGame();
  showMessage("게스트 모드입니다. 플레이는 가능하지만 포인트는 저장되지 않습니다.");
}

function openAdmin() {
  if (adminLoggedIn) openModal(els.adminModal);
  else openModal(els.adminLoginModal);
}

function handleAdminLogin(event) {
  event.preventDefault();
  const id = document.getElementById("adminLoginId").value.trim();
  const password = document.getElementById("adminLoginPassword").value;
  if (id !== adminAccount.id || password !== adminAccount.password) {
    showMessage("관리자 아이디 또는 비밀번호가 맞지 않습니다.");
    return;
  }
  adminLoggedIn = true;
  localStorage.setItem("mazeTagAdminSession", "yes");
  openModal(els.adminModal);
}

function adminLogout() {
  adminLoggedIn = false;
  localStorage.removeItem("mazeTagAdminSession");
  closeModals();
  showMessage("관리자 접속을 종료했습니다.");
}

function handleAdminCredential(event) {
  event.preventDefault();
  const id = document.getElementById("adminNewId").value.trim();
  const password = document.getElementById("adminNewPassword").value;
  if (!id || password.length < 6) {
    showMessage("관리자 비밀번호는 6자 이상으로 설정하세요.");
    return;
  }
  adminAccount = { id, password };
  saveAdmin();
  adminLoggedIn = false;
  localStorage.removeItem("mazeTagAdminSession");
  closeModals();
  showMessage("관리자 계정이 변경되었습니다. 새 계정으로 다시 로그인하세요.");
}

function fillAdminForm() {
  els.adminSession.textContent = `${adminAccount.id} 관리자 접속 중`;
  document.getElementById("adminNewId").value = adminAccount.id;
  document.getElementById("adminNewPassword").value = "";
  document.getElementById("adminCols").value = settings.cols;
  document.getElementById("adminRows").value = settings.rows;
  document.getElementById("adminPlayers").value = settings.players;
  document.getElementById("adminTimeLimit").value = settings.timeLimit;
  document.getElementById("adminMapViews").value = settings.mapViews;
  document.getElementById("adminMapRevealMs").value = settings.mapRevealMs;
  document.getElementById("adminStickSide").value = settings.stickSide;
  document.getElementById("adminTaggerSpeed").value = settings.taggerSpeed;
}

function handleAdmin(event) {
  event.preventDefault();
  settings = {
    version: defaultSettings.version,
    cols: makeOdd(document.getElementById("adminCols").value),
    rows: makeOdd(document.getElementById("adminRows").value),
    players: Number(document.getElementById("adminPlayers").value),
    timeLimit: Number(document.getElementById("adminTimeLimit").value),
    mapViews: Number(document.getElementById("adminMapViews").value),
    mapRevealMs: Number(document.getElementById("adminMapRevealMs").value),
    stickSide: document.getElementById("adminStickSide").value,
    taggerSpeed: Number(document.getElementById("adminTaggerSpeed").value),
  };
  saveSettings();
  closeModals();
  newGame();
}

function resetAdminDefaults() {
  settings = structuredClone(defaultSettings);
  saveSettings();
  fillAdminForm();
  newGame();
}

function handleProduct(event) {
  event.preventDefault();
  const name = document.getElementById("productName").value.trim();
  const cost = Number(document.getElementById("productCost").value);
  const type = document.getElementById("productType").value;
  const method = document.getElementById("productMethod").value;
  const description = document.getElementById("productDescription").value.trim();
  if (!name || !description || Number.isNaN(cost)) return;
  products.push({ id: `product-${Date.now()}`, name, cost, type, method, description });
  saveProducts();
  els.productForm.reset();
  showMessage("상점 상품이 추가되었습니다.");
}

function applyStickSide() {
  els.touchStick.classList.toggle("left", settings.stickSide === "left");
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTick) / 1000);
  lastTick = now;
  mapFlash = Math.max(0, mapFlash - dt * 1000);
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
  if (event.key.toLowerCase() === "m") useMap();
  if (event.key === "Escape") closeModals();
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

document.querySelectorAll(".mode-card").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

els.start.addEventListener("click", startGame);
els.reset.addEventListener("click", newGame);
els.map.addEventListener("click", useMap);
els.help.addEventListener("click", () => openModal(els.helpModal));
els.ranking.addEventListener("click", () => openModal(els.rankingModal));
els.shop.addEventListener("click", () => openModal(els.shopModal));
els.admin.addEventListener("click", openAdmin);
els.account.addEventListener("click", () => openModal(els.accountModal));
els.signupForm.addEventListener("submit", handleSignup);
els.loginForm.addEventListener("submit", handleLogin);
els.logout.addEventListener("click", logout);
els.adminLoginForm.addEventListener("submit", handleAdminLogin);
els.adminLogout.addEventListener("click", adminLogout);
els.adminCredentialForm.addEventListener("submit", handleAdminCredential);
els.adminForm.addEventListener("submit", handleAdmin);
els.resetAdmin.addEventListener("click", resetAdminDefaults);
els.productForm.addEventListener("submit", handleProduct);
els.chatForm.addEventListener("submit", handleChat);
els.ping.addEventListener("click", ping);
els.emote.addEventListener("click", emote);
els.focus.addEventListener("click", focusView);
document.querySelectorAll(".close-modal").forEach((button) => button.addEventListener("click", closeModals));
els.backdrop.addEventListener("click", (event) => {
  if (event.target === els.backdrop) closeModals();
});

els.touchStick.addEventListener("pointerdown", handleStick);
els.touchStick.addEventListener("pointermove", handleStick);
els.touchStick.addEventListener("pointerup", clearStick);
els.touchStick.addEventListener("pointercancel", clearStick);

function handleStick(event) {
  els.touchStick.setPointerCapture(event.pointerId);
  const rect = els.touchStick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = event.clientX - cx;
  const dy = event.clientY - cy;
  const len = Math.min(44, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const x = Math.cos(angle) * len;
  const y = Math.sin(angle) * len;
  touchVector = { x: x / 44, y: y / 44 };
  els.touchKnob.style.transform = `translate(${x}px, ${y}px)`;
}

function clearStick() {
  touchVector = { x: 0, y: 0 };
  els.touchKnob.style.transform = "translate(0, 0)";
}

newGame();
requestAnimationFrame(loop);
