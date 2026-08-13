import { CloudStore } from "./cloud.js";

const $ = (id) => document.getElementById(id);
const els = Object.fromEntries([
  "homeView", "gameView", "gameCanvas", "quickStartButton", "missionStartButton", "navPlayButton", "openRoomButton", "createRoomButton", "roomDialog", "roomChoice", "roomLobby", "makeRoomButton", "joinRoomForm", "roomCodeInput", "roomCodeText", "copyRoomButton", "shareRoomButton", "roomStartButton", "leaveRoomButton", "lobbyPlayers", "lobbyCount", "lobbyHint", "profileDialog", "profileForm", "profileButton", "navProfileButton", "nicknameInput", "avatarInput", "profilePreview", "profileInitial", "headerAvatar", "headerInitial", "profileMessage", "emailInput", "emailLinkButton", "cloudAccountText", "syncStatus", "bestScore", "escapeCount", "playCount", "missionProgress", "rankingList", "refreshRankingButton", "shareGameButton", "installButton", "gameRole", "gameTimer", "gameScore", "roomBadge", "roomCodeBadge", "roomPlayerCount", "gameNotice", "touchStick", "touchKnob", "mapButton", "mapCount", "boostButton", "leaveGameButton", "resultDialog", "resultKicker", "resultTitle", "resultSummary", "resultScore", "playAgainButton", "resultHomeButton", "toast",
].map((id) => [id, $(id)]));

const STORAGE_KEY = "mirotag-player-v1";
const RECORDS_KEY = "mirotag-records-v1";
const DEVICE_KEY = "mirotag-device-v1";
const COLORS = ["#a7f432", "#66d9ff", "#ff6b74", "#c49aff", "#ffc857"];
const cloud = new CloudStore(window.MIROTAG_CONFIG || {});
const deviceId = localStorage.getItem(DEVICE_KEY) || crypto.randomUUID();
localStorage.setItem(DEVICE_KEY, deviceId);

let profile = load(STORAGE_KEY, { nickname: "새로운 러너", avatarUrl: "", color: COLORS[0] });
let records = load(RECORDS_KEY, []);
let pendingAvatarFile = null;
let installPrompt = null;
let room = null;
let roomCode = "";
let isRoomHost = false;
let roomPlayers = [];
let lastGameMode = "practice";
let toastTimer = 0;

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? structuredClone(fallback); }
  catch { return structuredClone(fallback); }
}

function saveProfileLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

function initials(name) {
  const characters = [...String(name || "나").trim()];
  const korean = characters.some((character) => /[가-힣]/.test(character));
  return characters.slice(0, korean ? 1 : 2).join("").toUpperCase();
}

function setAvatar(image, fallback, url, name) {
  fallback.textContent = initials(name);
  if (url) {
    image.src = url;
    image.hidden = false;
    fallback.hidden = true;
    image.onerror = () => { image.hidden = true; fallback.hidden = false; };
  } else {
    image.hidden = true;
    fallback.hidden = false;
  }
}

function renderProfile() {
  setAvatar(els.headerAvatar, els.headerInitial, profile.avatarUrl, profile.nickname);
  setAvatar(els.profilePreview, els.profileInitial, profile.avatarUrl, profile.nickname);
  els.nicknameInput.value = profile.nickname;
  const color = document.querySelector(`input[name="playerColor"][value="${profile.color}"]`) || document.querySelector("input[name='playerColor']");
  color.checked = true;
  els.headerInitial.parentElement.style.background = profile.color;
  renderStats();
}

function renderStats() {
  const best = records.reduce((max, item) => Math.max(max, Number(item.score) || 0), 0);
  const escapes = records.filter((item) => item.result === "escaped").length;
  els.bestScore.textContent = best.toLocaleString("ko-KR");
  els.escapeCount.textContent = String(escapes);
  els.playCount.textContent = String(records.length);
  els.missionProgress.textContent = escapes ? "100" : "0";
  els.missionProgress.parentElement.setAttribute("aria-valuenow", escapes ? "100" : "0");
}

function toast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add("show");
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2500);
}

function showDialog(dialog) {
  if (!dialog.open) dialog.showModal();
}

function closeDialog(dialog) {
  if (dialog.open) dialog.close();
}

async function resizeAvatar(file) {
  if (!file.type.match(/^image\/(png|jpeg|webp)$/) || file.size > 5 * 1024 * 1024) throw new Error("PNG, JPG, WEBP 이미지를 5MB 이하로 선택해 주세요.");
  const bitmap = await createImageBitmap(file);
  const size = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 384;
  canvas.getContext("2d").drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 384, 384);
  bitmap.close();
  return canvas.toDataURL("image/webp", .82);
}

async function saveProfile(event) {
  event.preventDefault();
  const nickname = els.nicknameInput.value.trim();
  if (nickname.length < 2 || nickname.length > 12) {
    els.profileMessage.textContent = "닉네임은 2~12자로 입력해 주세요.";
    return;
  }
  const color = new FormData(els.profileForm).get("playerColor") || COLORS[0];
  els.profileMessage.textContent = "저장하는 중…";
  try {
    let avatarUrl = profile.avatarUrl;
    if (pendingAvatarFile && cloud.user) avatarUrl = await cloud.uploadAvatar(pendingAvatarFile);
    else if (pendingAvatarFile) avatarUrl = await resizeAvatar(pendingAvatarFile);
    profile = { nickname, color, avatarUrl };
    saveProfileLocal();
    if (cloud.user) await cloud.saveProfile(profile);
    pendingAvatarFile = null;
    renderProfile();
    closeDialog(els.profileDialog);
    toast("프로필을 저장했어요.");
  } catch (error) {
    els.profileMessage.textContent = error.message || "프로필을 저장하지 못했어요.";
  }
}

function openProfile() {
  renderProfile();
  els.profileMessage.textContent = "";
  showDialog(els.profileDialog);
}

async function initCloud() {
  if (!cloud.configured) {
    els.syncStatus.querySelector("span").textContent = "이 기기에 저장 중";
    els.cloudAccountText.textContent = "관리자가 클라우드를 연결하면 PC와 모바일 기록을 이어갈 수 있어요.";
    return;
  }
  els.syncStatus.querySelector("span").textContent = "연결 중";
  try {
    await cloud.connect();
    els.syncStatus.classList.add("cloud");
    els.syncStatus.querySelector("span").textContent = "클라우드 동기화";
    els.cloudAccountText.textContent = cloud.user?.is_anonymous ? "이메일을 연결하면 다른 기기에서도 같은 기록을 이어갈 수 있어요." : "이 계정은 다른 기기에서도 이어서 사용할 수 있어요.";
    const remote = await cloud.loadProfile();
    if (remote) {
      profile = { nickname: remote.nickname, avatarUrl: remote.avatar_url || "", color: remote.player_color || COLORS[0] };
      saveProfileLocal();
      renderProfile();
    } else {
      await cloud.saveProfile(profile);
    }
    await syncCloudRecords();
    await renderRanking();
  } catch (error) {
    els.syncStatus.classList.remove("cloud");
    els.syncStatus.querySelector("span").textContent = "오프라인 저장";
    toast("클라우드에 연결하지 못해 이 기기에 저장합니다.");
  }
}

async function syncCloudRecords() {
  const remoteRecords = await cloud.loadRecords();
  const known = new Map(remoteRecords.map((record) => [record.id, record]));
  for (const record of records) {
    if (!known.has(record.id)) {
      try {
        await cloud.recordGame(record);
        known.set(record.id, { ...record, synced: true });
      } catch {}
    }
  }
  records = [...known.values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 100);
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  renderStats();
}

async function renderRanking() {
  els.rankingList.innerHTML = '<li class="ranking-empty">랭킹을 불러오는 중…</li>';
  let ranking = [];
  if (cloud.user) {
    try { ranking = await cloud.leaderboard(); }
    catch { ranking = []; }
  }
  if (!ranking.length) {
    const best = records.reduce((max, item) => Math.max(max, item.score), 0);
    ranking = best ? [{ nickname: profile.nickname, avatar_url: profile.avatarUrl, player_color: profile.color, best_score: best, total_games: records.length }] : [];
  }
  if (!ranking.length) {
    els.rankingList.innerHTML = '<li class="ranking-empty">아직 기록이 없어요. 첫 번째 러너가 되어 보세요!</li>';
    return;
  }
  els.rankingList.replaceChildren(...ranking.map((item) => {
    const li = document.createElement("li");
    li.className = "ranking-item";
    const avatar = document.createElement("span");
    avatar.className = "rank-avatar";
    avatar.style.background = item.player_color || COLORS[0];
    if (item.avatar_url) {
      const image = document.createElement("img");
      image.src = item.avatar_url;
      image.alt = "";
      avatar.append(image);
    } else avatar.textContent = initials(item.nickname);
    const name = document.createElement("span");
    name.className = "rank-name";
    const strong = document.createElement("strong");
    strong.textContent = item.nickname;
    const small = document.createElement("small");
    small.textContent = `${item.total_games || 0}판 플레이`;
    name.append(strong, small);
    const score = document.createElement("strong");
    score.className = "rank-score";
    score.textContent = Number(item.best_score || 0).toLocaleString("ko-KR");
    li.append(avatar, name, score);
    return li;
  }));
}

class LocalRoom {
  constructor(code, ownProfile, handlers) {
    this.id = crypto.randomUUID();
    this.profile = ownProfile;
    this.handlers = handlers;
    this.players = new Map();
    this.channel = new BroadcastChannel(`mirotag-${code}`);
    this.channel.onmessage = ({ data }) => this.receive(data);
    this.timer = setInterval(() => this.announce(), 1500);
    this.announce();
    setTimeout(() => handlers.onReady?.(), 30);
  }
  announce() {
    this.players.set(this.id, { id: this.id, ...this.profile, seen: Date.now() });
    this.channel.postMessage({ type: "presence", id: this.id, profile: this.profile });
    const cutoff = Date.now() - 4500;
    for (const [id, player] of this.players) if (player.seen < cutoff) this.players.delete(id);
    this.handlers.onPlayers?.(Object.fromEntries([...this.players].map(([id, player]) => [id, [player]])));
  }
  receive(message) {
    if (message.type === "presence") {
      this.players.set(message.id, { id: message.id, ...message.profile, seen: Date.now() });
      this.handlers.onPlayers?.(Object.fromEntries([...this.players].map(([id, player]) => [id, [player]])));
    }
    if (message.type === "game") this.handlers.onEvent?.(message.payload);
  }
  send(payload) { this.channel.postMessage({ type: "game", payload }); this.handlers.onEvent?.(payload); }
  leave() { clearInterval(this.timer); this.channel.close(); }
}

function normalizePresence(state) {
  return Object.values(state).flat().map((player) => ({
    id: player.id || crypto.randomUUID(),
    nickname: player.nickname || "러너",
    avatarUrl: player.avatarUrl || "",
    color: player.color || COLORS[0],
    joinedAt: player.joinedAt || Date.now(),
  })).sort((a, b) => a.joinedAt - b.joinedAt).slice(0, 8);
}

function roomHandlers() {
  return {
    onReady: () => toast("친구방에 들어왔어요."),
    onPlayers: (state) => {
      roomPlayers = normalizePresence(state);
      renderLobby();
      if (game.running) updateRemotePlayers(roomPlayers);
    },
    onEvent: (event) => {
      if (!event || event.sender === room?.id) return;
      if (event.kind === "start") startGame({ mode: "room", seed: event.seed, role: event.roles?.[room.id] || "runner" });
      if (event.kind === "move") receiveRemoteMove(event);
      if (event.kind === "tag" && event.target === room?.id) finishGame("tagged");
      if (event.kind === "finish" && game.running) announce(`${event.nickname}님이 탈출했어요!`);
    },
  };
}

function makeRoomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const a = letters[Math.floor(Math.random() * letters.length)];
  const b = letters[Math.floor(Math.random() * letters.length)];
  return `${a}${b}${Math.floor(1000 + Math.random() * 9000)}`;
}

function openRoomDialog() {
  els.roomChoice.hidden = false;
  els.roomLobby.hidden = true;
  showDialog(els.roomDialog);
}

function connectRoom(code, host) {
  if (room) room.leave();
  roomCode = code.toUpperCase();
  isRoomHost = host;
  const handlers = roomHandlers();
  room = cloud.user ? cloud.joinRoom(roomCode, profile, handlers) : new LocalRoom(roomCode, profile, handlers);
  if (!room) room = new LocalRoom(roomCode, profile, handlers);
  els.roomChoice.hidden = true;
  els.roomLobby.hidden = false;
  els.roomCodeText.textContent = roomCode;
  els.roomStartButton.textContent = host ? "게임 시작" : "방장을 기다리는 중";
  els.roomStartButton.disabled = !host;
  renderLobby();
}

function renderLobby() {
  els.lobbyCount.textContent = `${roomPlayers.length || 1} / 8`;
  els.lobbyPlayers.replaceChildren(...(roomPlayers.length ? roomPlayers : [{ id: room?.id, ...profile }]).map((player, index) => {
    const li = document.createElement("li");
    li.className = "lobby-player";
    const avatar = document.createElement("i");
    avatar.style.setProperty("--player-color", player.color || COLORS[0]);
    if (player.avatarUrl) {
      const image = document.createElement("img");
      image.src = player.avatarUrl;
      image.alt = "";
      avatar.append(image);
    } else avatar.textContent = initials(player.nickname);
    const name = document.createElement("span");
    name.textContent = player.nickname;
    li.append(avatar, name);
    if (index === 0) {
      const badge = document.createElement("small");
      badge.textContent = "방장";
      li.append(badge);
    }
    return li;
  }));
  els.lobbyHint.textContent = roomPlayers.length > 1 ? "모두 준비됐다면 게임을 시작하세요!" : "친구가 들어오면 자동으로 나타나요. 혼자 시작하면 AI 연습이 됩니다.";
}

function leaveRoom() {
  room?.leave();
  room = null;
  roomCode = "";
  roomPlayers = [];
  isRoomHost = false;
  closeDialog(els.roomDialog);
}

const ctx = els.gameCanvas.getContext("2d", { alpha: false });
const game = {
  running: false,
  mode: "practice",
  role: "runner",
  seed: "practice",
  cols: 31,
  rows: 31,
  tile: 58,
  maze: [],
  player: { x: 0, y: 0, radius: 16 },
  enemy: { x: 0, y: 0, radius: 18, path: [], pathAt: 0 },
  exit: { x: 0, y: 0 },
  camera: { x: 0, y: 0 },
  input: { x: 0, y: 0 },
  keys: new Set(),
  remote: new Map(),
  score: 0,
  duration: 120,
  timeLeft: 120,
  startedAt: 0,
  lastFrame: 0,
  boostUntil: 0,
  boostReadyAt: 0,
  mapUntil: 0,
  mapUses: 2,
  lastNetworkAt: 0,
  frameId: 0,
};

function hashSeed(text) {
  let hash = 2166136261;
  for (const char of String(text)) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}

function randomFactory(seed) {
  let value = seed >>> 0;
  return () => { value += 0x6D2B79F5; let t = value; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function buildMaze(seedText) {
  const random = randomFactory(hashSeed(seedText));
  const maze = Array.from({ length: game.rows }, () => Array(game.cols).fill(1));
  const stack = [[1, 1]];
  maze[1][1] = 0;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const directions = [[2, 0], [-2, 0], [0, 2], [0, -2]].sort(() => random() - .5);
    const next = directions.find(([dx, dy]) => x + dx > 0 && y + dy > 0 && x + dx < game.cols - 1 && y + dy < game.rows - 1 && maze[y + dy][x + dx] === 1);
    if (!next) { stack.pop(); continue; }
    const [dx, dy] = next;
    maze[y + dy / 2][x + dx / 2] = 0;
    maze[y + dy][x + dx] = 0;
    stack.push([x + dx, y + dy]);
  }
  for (let i = 0; i < 72; i += 1) {
    const x = 1 + Math.floor(random() * (game.cols - 2));
    const y = 1 + Math.floor(random() * (game.rows - 2));
    if ((x % 2 || y % 2) && random() > .35) maze[y][x] = 0;
  }
  maze[game.rows - 2][game.cols - 2] = 0;
  maze[game.rows - 2][game.cols - 3] = 0;
  maze[game.rows - 3][game.cols - 2] = 0;
  return maze;
}

function cellCenter(cellX, cellY) {
  return { x: (cellX + .5) * game.tile, y: (cellY + .5) * game.tile };
}

function isWallAt(x, y) {
  const col = Math.floor(x / game.tile);
  const row = Math.floor(y / game.tile);
  return row < 0 || col < 0 || row >= game.rows || col >= game.cols || game.maze[row][col] === 1;
}

function canMove(x, y, radius) {
  const inset = radius * .72;
  return !isWallAt(x - inset, y - inset) && !isWallAt(x + inset, y - inset) && !isWallAt(x - inset, y + inset) && !isWallAt(x + inset, y + inset);
}

function moveActor(actor, dx, dy) {
  if (canMove(actor.x + dx, actor.y, actor.radius)) actor.x += dx;
  if (canMove(actor.x, actor.y + dy, actor.radius)) actor.y += dy;
}

function findPath(from, to) {
  const start = [Math.floor(from.x / game.tile), Math.floor(from.y / game.tile)];
  const goal = [Math.floor(to.x / game.tile), Math.floor(to.y / game.tile)];
  const queue = [start];
  const previous = new Map([[start.join(","), null]]);
  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index];
    if (x === goal[0] && y === goal[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = `${nx},${ny}`;
      if (nx >= 0 && ny >= 0 && nx < game.cols && ny < game.rows && game.maze[ny][nx] === 0 && !previous.has(key)) {
        previous.set(key, [x, y]);
        queue.push([nx, ny]);
      }
    }
  }
  const path = [];
  let current = goal;
  while (current && current.join(",") !== start.join(",")) {
    path.push(cellCenter(current[0], current[1]));
    current = previous.get(current.join(","));
  }
  return path.reverse();
}

function showGame() {
  document.body.classList.add("game-active");
  els.homeView.hidden = true;
  els.gameView.hidden = false;
  resizeCanvas();
}

function hideGame() {
  game.running = false;
  cancelAnimationFrame(game.frameId);
  document.body.classList.remove("game-active");
  els.gameView.hidden = true;
  els.homeView.hidden = false;
  renderStats();
  renderRanking();
}

function startGame({ mode = "practice", seed = `${Date.now()}`, role = "runner" } = {}) {
  closeDialog(els.roomDialog);
  closeDialog(els.resultDialog);
  lastGameMode = mode;
  game.mode = mode;
  game.role = role;
  game.seed = seed;
  game.maze = buildMaze(seed);
  game.player = { ...cellCenter(role === "tagger" ? game.cols - 2 : 1, role === "tagger" ? game.rows - 2 : 1), radius: 16 };
  game.enemy = { ...cellCenter(game.cols - 2, game.rows - 2), radius: 18, path: [], pathAt: 0 };
  game.exit = cellCenter(game.cols - 2, game.rows - 2);
  game.remote.clear();
  game.score = 0;
  game.timeLeft = game.duration;
  game.startedAt = performance.now();
  game.lastFrame = performance.now();
  game.boostUntil = 0;
  game.boostReadyAt = 0;
  game.mapUses = 2;
  game.mapUntil = 0;
  game.running = true;
  els.gameRole.textContent = role === "tagger" ? "추격자" : "도망자";
  els.gameRole.style.color = role === "tagger" ? "var(--coral)" : "var(--lime)";
  els.mapCount.textContent = "2";
  els.roomBadge.hidden = mode !== "room";
  els.roomCodeBadge.textContent = roomCode;
  els.roomPlayerCount.textContent = `${Math.max(roomPlayers.length, 1)}명`;
  showGame();
  announce(role === "tagger" ? "모든 도망자를 태그하세요!" : "추격자를 피해 출구를 찾으세요!");
  game.frameId = requestAnimationFrame(frame);
}

function announce(message) {
  els.gameNotice.textContent = message;
  els.gameNotice.style.opacity = "1";
  clearTimeout(announce.timer);
  announce.timer = setTimeout(() => { els.gameNotice.style.opacity = "0"; }, 1800);
}

function updateRemotePlayers(players) {
  const valid = new Set(players.map((item) => item.id));
  for (const [id] of game.remote) if (!valid.has(id)) game.remote.delete(id);
  for (const player of players) {
    if (player.id !== room?.id) {
      const existing = game.remote.get(player.id) || { x: game.exit.x, y: game.exit.y };
      game.remote.set(player.id, { ...existing, ...player });
    }
  }
}

function receiveRemoteMove(event) {
  if (!game.running || event.sender === room?.id) return;
  const current = game.remote.get(event.sender) || { nickname: event.nickname, color: event.color, avatarUrl: event.avatarUrl };
  game.remote.set(event.sender, { ...current, x: event.x, y: event.y, role: event.role, seen: performance.now() });
}

function updateGame(delta, now) {
  let inputX = game.input.x + (game.keys.has("ArrowRight") || game.keys.has("d") ? 1 : 0) - (game.keys.has("ArrowLeft") || game.keys.has("a") ? 1 : 0);
  let inputY = game.input.y + (game.keys.has("ArrowDown") || game.keys.has("s") ? 1 : 0) - (game.keys.has("ArrowUp") || game.keys.has("w") ? 1 : 0);
  const length = Math.hypot(inputX, inputY) || 1;
  inputX /= length;
  inputY /= length;
  const boosted = now < game.boostUntil;
  const speed = (boosted ? 300 : 205) * delta;
  moveActor(game.player, inputX * speed, inputY * speed);

  if (game.mode !== "room" || game.remote.size === 0) {
    if (now - game.enemy.pathAt > 430) {
      game.enemy.path = findPath(game.enemy, game.player);
      game.enemy.pathAt = now;
    }
    const target = game.enemy.path[0];
    if (target) {
      const dx = target.x - game.enemy.x;
      const dy = target.y - game.enemy.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance < 8) game.enemy.path.shift();
      moveActor(game.enemy, dx / distance * 156 * delta, dy / distance * 156 * delta);
    }
    if (game.role === "runner" && Math.hypot(game.player.x - game.enemy.x, game.player.y - game.enemy.y) < 31) finishGame("tagged");
  }

  if (game.mode === "room") {
    if (now - game.lastNetworkAt > 65) {
      room?.send({ kind: "move", sender: room.id, x: game.player.x, y: game.player.y, role: game.role, nickname: profile.nickname, color: profile.color, avatarUrl: profile.avatarUrl });
      game.lastNetworkAt = now;
    }
    if (game.role === "tagger") {
      for (const [id, remote] of game.remote) {
        if (remote.role !== "tagger" && Math.hypot(game.player.x - remote.x, game.player.y - remote.y) < 34) {
          room?.send({ kind: "tag", sender: room.id, target: id });
          game.score += 500;
          game.remote.delete(id);
          announce(`${remote.nickname || "도망자"} 태그 성공!`);
        }
      }
    }
  }

  if (game.role === "runner" && Math.hypot(game.player.x - game.exit.x, game.player.y - game.exit.y) < 31) finishGame("escaped");
  game.timeLeft = Math.max(0, game.duration - (now - game.startedAt) / 1000);
  if (game.timeLeft <= 0) finishGame(game.role === "tagger" ? "tagger-time" : "timeout");
  game.score = Math.max(game.score, Math.floor((game.duration - game.timeLeft) * 2));
  els.gameScore.textContent = game.score.toLocaleString("ko-KR");
  const minutes = Math.floor(game.timeLeft / 60);
  const seconds = Math.floor(game.timeLeft % 60);
  els.gameTimer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function drawRoundedRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawCharacter(actor, color, isTagger, avatarUrl, name) {
  const x = actor.x - game.camera.x;
  const y = actor.y - game.camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = "rgb(0 0 0 / 45%)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = color;
  drawRoundedRect(-16, -15, 32, 38, 13);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = isTagger ? "#ff6b74" : "#f1f6ed";
  ctx.beginPath();
  ctx.arc(0, -18, 15, 0, Math.PI * 2);
  ctx.fill();
  const image = avatarUrl ? imageFor(avatarUrl) : null;
  if (image?.complete && image.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -18, 12, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(image, -12, -30, 24, 24);
    ctx.restore();
  } else {
    ctx.fillStyle = isTagger ? "#4a151a" : "#122016";
    ctx.font = "900 9px Nunito";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials(name), 0, -18);
  }
  if (isTagger) {
    ctx.strokeStyle = "#ffd4d7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -18, 20, -.1, Math.PI * 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

const imageCache = new Map();
function imageFor(url) {
  if (!imageCache.has(url)) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    imageCache.set(url, image);
  }
  return imageCache.get(url);
}

function drawGame() {
  const width = els.gameCanvas.clientWidth;
  const height = els.gameCanvas.clientHeight;
  game.camera.x += (game.player.x - width / 2 - game.camera.x) * .12;
  game.camera.y += (game.player.y - height / 2 - game.camera.y) * .12;
  game.camera.x = Math.max(0, Math.min(game.camera.x, game.cols * game.tile - width));
  game.camera.y = Math.max(0, Math.min(game.camera.y, game.rows * game.tile - height));
  ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
  ctx.fillStyle = "#06110b";
  ctx.fillRect(0, 0, width, height);
  const showMap = performance.now() < game.mapUntil;
  const startCol = showMap ? 0 : Math.max(0, Math.floor(game.camera.x / game.tile) - 1);
  const endCol = showMap ? game.cols : Math.min(game.cols, Math.ceil((game.camera.x + width) / game.tile) + 1);
  const startRow = showMap ? 0 : Math.max(0, Math.floor(game.camera.y / game.tile) - 1);
  const endRow = showMap ? game.rows : Math.min(game.rows, Math.ceil((game.camera.y + height) / game.tile) + 1);
  for (let row = startRow; row < endRow; row += 1) {
    for (let col = startCol; col < endCol; col += 1) {
      const x = col * game.tile - game.camera.x;
      const y = row * game.tile - game.camera.y;
      if (game.maze[row][col]) {
        ctx.fillStyle = (row + col) % 3 === 0 ? "#142c1d" : "#102519";
        ctx.fillRect(x, y, game.tile + .5, game.tile + .5);
        ctx.fillStyle = "rgb(167 244 50 / 5%)";
        ctx.fillRect(x, y, game.tile, 2);
        ctx.fillRect(x, y, 2, game.tile);
      } else {
        ctx.fillStyle = (row + col) % 2 ? "#07150d" : "#08180f";
        ctx.fillRect(x, y, game.tile + .5, game.tile + .5);
        ctx.fillStyle = "rgb(255 255 255 / 2%)";
        ctx.fillRect(x + game.tile / 2, y + game.tile / 2, 2, 2);
      }
    }
  }
  const exitX = game.exit.x - game.camera.x;
  const exitY = game.exit.y - game.camera.y;
  const pulse = 20 + Math.sin(performance.now() / 180) * 4;
  ctx.strokeStyle = "#a7f432";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(exitX, exitY, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgb(167 244 50 / 17%)";
  ctx.beginPath();
  ctx.arc(exitX, exitY, pulse - 3, 0, Math.PI * 2);
  ctx.fill();
  if (game.mode !== "room" || game.remote.size === 0) drawCharacter(game.enemy, "#ff6b74", true, "", "술래");
  for (const remote of game.remote.values()) drawCharacter(remote, remote.color || COLORS[1], remote.role === "tagger", remote.avatarUrl, remote.nickname);
  drawCharacter(game.player, profile.color, game.role === "tagger", profile.avatarUrl, profile.nickname);
  if (!showMap) {
    const gradient = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * .20, width / 2, height / 2, Math.max(width, height) * .72);
    gradient.addColorStop(0, "rgb(0 0 0 / 0%)");
    gradient.addColorStop(.68, "rgb(0 4 2 / 20%)");
    gradient.addColorStop(1, "rgb(0 4 2 / 70%)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
}

function frame(now) {
  if (!game.running) return;
  const delta = Math.min(.034, (now - game.lastFrame) / 1000);
  game.lastFrame = now;
  updateGame(delta, now);
  drawGame();
  game.frameId = requestAnimationFrame(frame);
}

async function finishGame(result) {
  if (!game.running) return;
  game.running = false;
  cancelAnimationFrame(game.frameId);
  const escaped = result === "escaped";
  const taggerWin = result === "tagger-time";
  const score = Math.max(0, game.score + (escaped ? 1000 + Math.floor(game.timeLeft * 10) : taggerWin ? 800 : 0));
  const record = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), mode: game.mode, role: game.role, result, score, durationMs: Math.round(performance.now() - game.startedAt), roomCode, synced: false };
  records = [record, ...records].slice(0, 100);
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  cloud.recordGame(record).then(() => {
    record.synced = true;
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  }).catch(() => toast("기록은 이 기기에 저장했고, 연결되면 다시 동기화해요."));
  if (escaped && game.mode === "room") room?.send({ kind: "finish", sender: room.id, nickname: profile.nickname });
  els.resultKicker.textContent = escaped ? "ESCAPED!" : taggerWin ? "TAGGER WINS" : result === "tagged" ? "TAGGED!" : "TIME OVER";
  els.resultTitle.textContent = escaped ? "멋지게 탈출했어요" : taggerWin ? "미로를 완벽히 지켰어요" : result === "tagged" ? "술래에게 잡혔어요" : "시간이 끝났어요";
  els.resultSummary.textContent = escaped ? `${Math.ceil(game.duration - game.timeLeft)}초 만에 출구에 도착했습니다.` : "길을 익혔으니 다음 판은 더 멀리 갈 수 있어요.";
  els.resultScore.textContent = `+${score.toLocaleString("ko-KR")}`;
  showDialog(els.resultDialog);
}

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const rect = els.gameCanvas.getBoundingClientRect();
  els.gameCanvas.width = Math.max(1, Math.round(rect.width * ratio));
  els.gameCanvas.height = Math.max(1, Math.round(rect.height * ratio));
}

function setStick(clientX, clientY) {
  const rect = els.touchStick.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const max = rect.width * .32;
  let dx = clientX - centerX;
  let dy = clientY - centerY;
  const distance = Math.hypot(dx, dy);
  if (distance > max) { dx = dx / distance * max; dy = dy / distance * max; }
  game.input.x = dx / max;
  game.input.y = dy / max;
  els.touchKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}

function resetStick() {
  game.input.x = 0;
  game.input.y = 0;
  els.touchKnob.style.transform = "translate(-50%, -50%)";
}

function shareData(title, text, url = location.href) {
  if (navigator.share) return navigator.share({ title, text, url }).catch(() => {});
  return navigator.clipboard.writeText(`${text} ${url}`).then(() => toast("공유 내용을 복사했어요."));
}

els.quickStartButton.addEventListener("click", () => startGame());
els.missionStartButton.addEventListener("click", () => startGame({ mode: "mission", seed: new Date().toISOString().slice(0, 10) }));
els.navPlayButton.addEventListener("click", () => startGame());
els.openRoomButton.addEventListener("click", openRoomDialog);
els.createRoomButton.addEventListener("click", openRoomDialog);
els.makeRoomButton.addEventListener("click", () => connectRoom(makeRoomCode(), true));
els.joinRoomForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const code = els.roomCodeInput.value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,6}$/.test(code)) return toast("방 코드 4~6자를 확인해 주세요.");
  connectRoom(code, false);
});
els.roomStartButton.addEventListener("click", () => {
  const players = roomPlayers.length ? roomPlayers : [{ id: room.id, ...profile }];
  const roles = Object.fromEntries(players.map((player, index) => [player.id, players.length > 1 && index === 0 ? "tagger" : "runner"]));
  const payload = { kind: "start", sender: room.id, seed: `${roomCode}-${Date.now()}`, roles };
  room.send(payload);
  startGame({ mode: "room", seed: payload.seed, role: roles[room.id] || "runner" });
});
els.leaveRoomButton.addEventListener("click", leaveRoom);
els.copyRoomButton.addEventListener("click", () => navigator.clipboard.writeText(roomCode).then(() => toast("방 코드를 복사했어요.")));
els.shareRoomButton.addEventListener("click", () => shareData("미로태그 친구방", `미로태그 방 코드 ${roomCode}로 들어와!`));
els.shareGameButton.addEventListener("click", () => shareData("미로태그", "친구들과 모바일 미로 술래잡기 한 판 할래?"));
els.profileButton.addEventListener("click", openProfile);
els.navProfileButton.addEventListener("click", openProfile);
els.profileForm.addEventListener("submit", saveProfile);
els.avatarInput.addEventListener("change", async () => {
  const file = els.avatarInput.files?.[0];
  if (!file) return;
  try {
    pendingAvatarFile = file;
    const preview = await resizeAvatar(file);
    setAvatar(els.profilePreview, els.profileInitial, preview, els.nicknameInput.value || profile.nickname);
    els.profileMessage.textContent = "이미지를 선택했어요. 저장 버튼을 눌러 완료하세요.";
  } catch (error) { els.profileMessage.textContent = error.message; }
});
els.emailLinkButton.addEventListener("click", async () => {
  if (!cloud.user) return toast("관리자가 클라우드를 연결한 뒤 사용할 수 있어요.");
  const email = els.emailInput.value.trim();
  if (!email) return toast("이메일을 입력해 주세요.");
  els.emailLinkButton.disabled = true;
  try { await cloud.sendMagicLink(email); els.profileMessage.textContent = "인증 메일을 보냈어요. 메일의 링크를 열어 주세요."; }
  catch (error) { els.profileMessage.textContent = error.message || "인증 메일을 보내지 못했어요."; }
  finally { els.emailLinkButton.disabled = false; }
});
els.refreshRankingButton.addEventListener("click", renderRanking);
els.leaveGameButton.addEventListener("click", () => { if (game.running) finishGame("left"); else hideGame(); });
els.resultHomeButton.addEventListener("click", () => { closeDialog(els.resultDialog); hideGame(); });
els.playAgainButton.addEventListener("click", () => startGame({ mode: lastGameMode, seed: `${roomCode || "again"}-${Date.now()}`, role: game.role }));
els.mapButton.addEventListener("click", () => {
  if (!game.running || game.mapUses <= 0) return;
  game.mapUses -= 1;
  game.mapUntil = performance.now() + 2100;
  els.mapCount.textContent = String(game.mapUses);
  announce("2초 동안 전체 미로가 보여요!");
});
els.boostButton.addEventListener("click", () => {
  const now = performance.now();
  if (now < game.boostReadyAt) return announce("질주가 충전 중이에요.");
  game.boostUntil = now + 900;
  game.boostReadyAt = now + 4200;
  announce("질주!");
});
els.touchStick.addEventListener("pointerdown", (event) => { els.touchStick.setPointerCapture(event.pointerId); setStick(event.clientX, event.clientY); });
els.touchStick.addEventListener("pointermove", (event) => { if (els.touchStick.hasPointerCapture(event.pointerId)) setStick(event.clientX, event.clientY); });
els.touchStick.addEventListener("pointerup", resetStick);
els.touchStick.addEventListener("pointercancel", resetStick);
window.addEventListener("keydown", (event) => { game.keys.add(event.key); if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault(); });
window.addEventListener("keyup", (event) => game.keys.delete(event.key));
window.addEventListener("resize", resizeCanvas);
document.addEventListener("visibilitychange", () => { if (document.hidden && game.running) game.lastFrame = performance.now(); });
document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => closeDialog(button.closest("dialog"))));
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installPrompt = event; els.installButton.hidden = false; });
els.installButton.addEventListener("click", async () => { await installPrompt?.prompt(); installPrompt = null; els.installButton.hidden = true; });

if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js").catch(() => {});
renderProfile();
renderRanking();
initCloud();
