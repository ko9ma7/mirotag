import { CloudStore } from "./cloud.js";
import { MAPS, rolePlan } from "./game-rules.js";
import { PAINTS, PRODUCTS, PRODUCT_BY_ID, SKILL_NAMES, paintCss } from "./catalog.js";

const $ = (id) => document.getElementById(id);
const els = Object.fromEntries([
  "homeView", "gameView", "gameCanvas", "quickStartButton", "missionStartButton", "navPlayButton", "openRoomButton", "createRoomButton", "roomDialog", "roomChoice", "roomLobby", "makeRoomButton", "joinRoomForm", "roomCodeInput", "roomCodeText", "copyRoomButton", "shareRoomButton", "roomStartButton", "leaveRoomButton", "lobbyPlayers", "lobbyCount", "lobbyHint", "profileDialog", "profileForm", "profileButton", "navProfileButton", "nicknameInput", "avatarInput", "profilePreview", "profileInitial", "headerAvatar", "headerInitial", "profileMessage", "emailInput", "emailLinkButton", "cloudAccountText", "syncStatus", "bestScore", "escapeCount", "playCount", "missionProgress", "rankingList", "refreshRankingButton", "shareGameButton", "installButton", "gameRole", "gameTimer", "gameScore", "roomBadge", "roomCodeBadge", "roomPlayerCount", "gameNotice", "touchStick", "touchKnob", "mapButton", "mapCount", "boostButton", "leaveGameButton", "resultDialog", "resultKicker", "resultTitle", "resultSummary", "resultScore", "resultPoints", "playAgainButton", "resultHomeButton", "toast", "modeDialog", "modeForm", "practiceSizeOptions", "practiceRoleSelect", "practiceSummary", "roomSizeOptions", "walletButton", "walletPoints", "openShopButton", "navShopButton", "shopDialog", "shopPoints", "shopList", "shopSearchInput", "shopCatalogCount", "skillButton", "skillLabel", "skillCount",
].map((id) => [id, $(id)]));

const STORAGE_KEY = "mirotag-player-v1";
const RECORDS_KEY = "mirotag-records-v1";
const DEVICE_KEY = "mirotag-device-v1";
const ECONOMY_KEY = "mirotag-economy-v1";
const SETTINGS_KEY = "mirotag-settings-v2";
const FREE_COLORS = ["#a7f432", "#66d9ff", "#ff6b74", "#c49aff", "#ffc857"];
const cloud = new CloudStore(window.MIROTAG_CONFIG || {});
const deviceId = localStorage.getItem(DEVICE_KEY) || crypto.randomUUID();
localStorage.setItem(DEVICE_KEY, deviceId);

let profile = load(STORAGE_KEY, { nickname: "새로운 러너", avatarUrl: "", color: FREE_COLORS[0] });
let records = load(RECORDS_KEY, []);
let economy = load(ECONOMY_KEY, null);
if (!economy) economy = { balance: records.reduce((sum, record) => sum + Math.floor((record.score || 0) * .15), 0), owned: [], equipped: { runner: "", tagger: "", color: "" }, updatedAt: new Date().toISOString() };
economy.owned ||= [];
economy.equipped = { runner: "", tagger: "", color: "", ...(economy.equipped || {}) };
let settings = load(SETTINGS_KEY, { practiceSize: "medium", roomSize: "large", practiceRole: "runner" });
let pendingAvatarFile = null;
let installPrompt = null;
let room = null;
let roomCode = "";
let isRoomHost = false;
let roomPlayers = [];
let lastSetup = null;
let toastTimer = 0;
let shopTab = "runner";

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? structuredClone(fallback); }
  catch { return structuredClone(fallback); }
}

function saveProfileLocal() { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); }
function saveEconomy() { economy.updatedAt = new Date().toISOString(); localStorage.setItem(ECONOMY_KEY, JSON.stringify(economy)); renderWallet(); cloud.saveEconomy(economy).catch(() => {}); }
function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }

function initials(name) {
  const characters = [...String(name || "나").trim()];
  return characters.slice(0, characters.some((character) => /[가-힣]/.test(character)) ? 1 : 2).join("").toUpperCase();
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
  if (color) color.checked = true;
  els.headerInitial.parentElement.style.background = paintCss(PRODUCT_BY_ID[economy.equipped.color]) || profile.color;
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

function renderWallet() {
  els.walletPoints.textContent = economy.balance.toLocaleString("ko-KR");
  els.shopPoints.textContent = economy.balance.toLocaleString("ko-KR");
}

function toast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add("show");
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2500);
}

function showDialog(dialog) { if (!dialog.open) dialog.showModal(); }
function closeDialog(dialog) { if (dialog.open) dialog.close(); }

function renderSizeOptions(host, name, selected) {
  host.replaceChildren(...Object.values(MAPS).map((map) => {
    const label = document.createElement("label");
    label.className = "size-option";
    const input = document.createElement("input");
    input.type = "radio";
    input.name = name;
    input.value = map.id;
    input.checked = map.id === selected;
    const span = document.createElement("span");
    const strong = document.createElement("strong");
    strong.textContent = `${map.name} · ${map.capacity}명`;
    const small = document.createElement("small");
    small.textContent = `${map.cols}×${map.rows} · 술래 ${map.taggers}명 · ${Math.floor(map.duration / 60)}분대`;
    span.append(strong, small);
    label.append(input, span);
    return label;
  }));
}

function updatePracticeSummary() {
  const map = MAPS[document.querySelector('input[name="practiceSize"]:checked')?.value || settings.practiceSize];
  const role = els.practiceRoleSelect.value;
  els.practiceSummary.innerHTML = `<strong>${map.name} 랜덤 미로</strong><br>나를 포함해 ${map.capacity}명, 술래 ${map.taggers}명으로 시작하며 나머지 ${map.capacity - 1}자리는 AI가 채웁니다. 내 역할: ${role === "runner" ? "도망자" : role === "tagger" ? "술래" : "무작위"}`;
}

function openModeDialog() {
  renderSizeOptions(els.practiceSizeOptions, "practiceSize", settings.practiceSize);
  els.practiceRoleSelect.value = settings.practiceRole;
  updatePracticeSummary();
  showDialog(els.modeDialog);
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
  if (nickname.length < 2 || nickname.length > 12) return void (els.profileMessage.textContent = "닉네임은 2~12자로 입력해 주세요.");
  const color = new FormData(els.profileForm).get("playerColor") || FREE_COLORS[0];
  els.profileMessage.textContent = "저장하는 중…";
  try {
    let avatarUrl = profile.avatarUrl;
    if (pendingAvatarFile && cloud.user) avatarUrl = await cloud.uploadAvatar(pendingAvatarFile);
    else if (pendingAvatarFile) avatarUrl = await resizeAvatar(pendingAvatarFile);
    profile = { nickname, color, avatarUrl };
    economy.equipped.color = "";
    saveEconomy();
    saveProfileLocal();
    if (cloud.user) await cloud.saveProfile(profile);
    pendingAvatarFile = null;
    renderProfile();
    closeDialog(els.profileDialog);
    toast("프로필을 저장했어요.");
  } catch (error) { els.profileMessage.textContent = error.message || "프로필을 저장하지 못했어요."; }
}

function openProfile() { renderProfile(); els.profileMessage.textContent = ""; showDialog(els.profileDialog); }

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
      profile = { nickname: remote.nickname, avatarUrl: remote.avatar_url || "", color: remote.player_color || FREE_COLORS[0] };
      saveProfileLocal();
      renderProfile();
    } else await cloud.saveProfile(profile);
    const remoteEconomy = await cloud.loadEconomy();
    if (remoteEconomy && new Date(remoteEconomy.updatedAt || 0) > new Date(economy.updatedAt || 0)) { economy = remoteEconomy; localStorage.setItem(ECONOMY_KEY, JSON.stringify(economy)); renderWallet(); }
    else await cloud.saveEconomy(economy);
    await syncCloudRecords();
    await renderRanking();
  } catch {
    els.syncStatus.classList.remove("cloud");
    els.syncStatus.querySelector("span").textContent = "오프라인 저장";
    toast("클라우드에 연결하지 못해 이 기기에 저장합니다.");
  }
}

async function syncCloudRecords() {
  const remoteRecords = await cloud.loadRecords();
  const known = new Map(remoteRecords.map((record) => [record.id, record]));
  for (const record of records) if (!known.has(record.id)) {
    try { await cloud.recordGame(record); known.set(record.id, { ...record, synced: true }); } catch {}
  }
  records = [...known.values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 100);
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  renderStats();
}

async function renderRanking() {
  els.rankingList.innerHTML = '<li class="ranking-empty">랭킹을 불러오는 중…</li>';
  let ranking = [];
  if (cloud.user) try { ranking = await cloud.leaderboard(); } catch {}
  if (!ranking.length) {
    const best = records.reduce((max, item) => Math.max(max, item.score), 0);
    ranking = best ? [{ nickname: profile.nickname, avatar_url: profile.avatarUrl, player_color: profile.color, best_score: best, total_games: records.length }] : [];
  }
  if (!ranking.length) return void (els.rankingList.innerHTML = '<li class="ranking-empty">아직 기록이 없어요. 첫 번째 러너가 되어 보세요!</li>');
  els.rankingList.replaceChildren(...ranking.map((item) => {
    const li = document.createElement("li");
    li.className = "ranking-item";
    const avatar = document.createElement("span");
    avatar.className = "rank-avatar";
    avatar.style.background = item.player_color || FREE_COLORS[0];
    if (item.avatar_url) { const image = document.createElement("img"); image.src = item.avatar_url; image.alt = ""; avatar.append(image); }
    else avatar.textContent = initials(item.nickname);
    const name = document.createElement("span");
    name.className = "rank-name";
    const strong = document.createElement("strong"); strong.textContent = item.nickname;
    const small = document.createElement("small"); small.textContent = `${item.total_games || 0}판 플레이`;
    name.append(strong, small);
    const score = document.createElement("strong"); score.className = "rank-score"; score.textContent = Number(item.best_score || 0).toLocaleString("ko-KR");
    li.append(avatar, name, score);
    return li;
  }));
}

function openShop(tab = shopTab) { shopTab = tab; renderShop(); showDialog(els.shopDialog); }

function renderShop() {
  renderWallet();
  document.querySelectorAll("[data-shop-tab]").forEach((button) => button.classList.toggle("active", button.dataset.shopTab === shopTab));
  const query = els.shopSearchInput.value.trim().toLocaleLowerCase("ko-KR");
  const products = PRODUCTS.filter((product) => product.type === shopTab && `${product.name} ${product.description}`.toLocaleLowerCase("ko-KR").includes(query));
  els.shopCatalogCount.textContent = `${products.length}개 상품`;
  els.shopList.classList.toggle("paint-grid", shopTab === "color");
  els.shopList.replaceChildren(...products.map((product) => {
    const article = document.createElement("article"); article.className = `shop-item ${product.type === "color" ? "paint-item" : ""}`;
    const icon = document.createElement("span"); icon.className = `shop-item-icon ${product.type === "color" ? `paint-preview ${product.style}` : ""}`; icon.style.setProperty("--item-color", product.type === "color" ? paintCss(product) : product.type === "tagger" ? "#ff6b74" : "#a7f432"); icon.textContent = product.type === "color" ? "" : product.type === "tagger" ? "T" : "R";
    const copy = document.createElement("div"); copy.className = "shop-item-copy";
    const name = document.createElement("strong"); name.textContent = product.name;
    const description = document.createElement("p"); description.textContent = product.description;
    const button = document.createElement("button"); button.type = "button";
    const owned = economy.owned.includes(product.id);
    const equipped = economy.equipped[product.type] === product.id;
    button.textContent = owned ? (equipped ? "사용 중" : product.type === "color" ? "페인트 사용" : "장착하기") : `${product.price.toLocaleString("ko-KR")}P 구매`;
    if (owned) button.classList.add("owned");
    if (equipped) button.classList.add("equipped");
    button.addEventListener("click", () => buyOrEquip(product));
    copy.append(name, description, button); article.append(icon, copy); return article;
  }));
}

function buyOrEquip(product) {
  if (!economy.owned.includes(product.id)) {
    if (economy.balance < product.price) return toast(`${(product.price - economy.balance).toLocaleString("ko-KR")}P가 더 필요해요.`);
    economy.balance -= product.price;
    economy.owned.push(product.id);
    toast(`${product.name}을 구매했어요!`);
  }
  if (product.type === "color") { economy.equipped.color = product.id; profile.color = product.colors[0]; saveProfileLocal(); renderProfile(); }
  else economy.equipped[product.type] = product.id;
  saveEconomy();
  renderShop();
}

class LocalRoom {
  constructor(code, ownProfile, handlers) {
    this.id = crypto.randomUUID(); this.profile = ownProfile; this.handlers = handlers; this.players = new Map(); this.channel = new BroadcastChannel(`mirotag-${code}`);
    this.channel.onmessage = ({ data }) => this.receive(data);
    this.timer = setInterval(() => this.announce(), 1500);
    this.announce(); setTimeout(() => handlers.onReady?.(), 30);
  }
  announce() {
    this.players.set(this.id, { id: this.id, ...this.profile, seen: Date.now() });
    this.channel.postMessage({ type: "presence", id: this.id, profile: this.profile });
    const cutoff = Date.now() - 4500;
    for (const [id, player] of this.players) if (player.seen < cutoff) this.players.delete(id);
    this.handlers.onPlayers?.(Object.fromEntries([...this.players].map(([id, player]) => [id, [player]])));
  }
  receive(message) {
    if (message.type === "presence") { this.players.set(message.id, { id: message.id, ...message.profile, seen: Date.now() }); this.handlers.onPlayers?.(Object.fromEntries([...this.players].map(([id, player]) => [id, [player]]))); }
    if (message.type === "game") this.handlers.onEvent?.(message.payload);
  }
  send(payload) { this.channel.postMessage({ type: "game", payload }); }
  leave() { clearInterval(this.timer); this.channel.close(); }
}

function normalizePresence(state) {
  return Object.values(state).flat().map((player) => ({ id: player.id || crypto.randomUUID(), nickname: player.nickname || "러너", avatarUrl: player.avatarUrl || "", color: player.color || FREE_COLORS[0], paintId: player.paintId || "", joinedAt: player.joinedAt || Date.now() })).sort((a, b) => a.joinedAt - b.joinedAt).slice(0, 12);
}

function roomHandlers() {
  return {
    onReady: () => toast("친구방에 들어왔어요."),
    onPlayers: (state) => { roomPlayers = normalizePresence(state); renderLobby(); if (game.running) updateRemotePlayers(roomPlayers); },
    onEvent: (event) => {
      if (!event || event.sender === room?.id) return;
      if (event.kind === "start") startGame({ ...event.setup, role: event.setup.roles[room.id] || "runner" });
      if (event.kind === "move") receiveRemoteMove(event);
      if (event.kind === "tag" && event.target === room?.id) receiveTag();
      if (event.kind === "skill") receiveSkill(event);
      if (event.kind === "finish" && game.running) announce(`${event.nickname}님이 탈출했어요!`);
    },
  };
}

function makeRoomCode() { const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; return `${letters[Math.floor(Math.random() * letters.length)]}${letters[Math.floor(Math.random() * letters.length)]}${Math.floor(1000 + Math.random() * 9000)}`; }

function openRoomDialog() {
  renderSizeOptions(els.roomSizeOptions, "roomSize", settings.roomSize);
  els.roomChoice.hidden = false; els.roomLobby.hidden = true; showDialog(els.roomDialog);
}

function connectRoom(code, host) {
  if (room) room.leave();
  roomCode = code.toUpperCase(); isRoomHost = host;
  const handlers = roomHandlers();
  const roomProfile = { ...profile, paintId: economy.equipped.color };
  room = cloud.user ? cloud.joinRoom(roomCode, roomProfile, handlers) : new LocalRoom(roomCode, roomProfile, handlers);
  if (!room) room = new LocalRoom(roomCode, roomProfile, handlers);
  els.roomChoice.hidden = true; els.roomLobby.hidden = false; els.roomCodeText.textContent = roomCode;
  els.roomStartButton.textContent = host ? "AI를 채워 게임 시작" : "방장을 기다리는 중"; els.roomStartButton.disabled = !host; renderLobby();
}

function renderLobby() {
  const map = MAPS[settings.roomSize];
  els.lobbyCount.textContent = `${roomPlayers.length || 1} / ${map.capacity}`;
  const humans = roomPlayers.length ? roomPlayers : [{ id: room?.id, ...profile }];
  const displayPlayers = [...humans, ...Array.from({ length: Math.max(0, map.capacity - humans.length) }, (_, index) => ({ id: `preview-ai-${index}`, nickname: `AI ${index + 1}`, color: index < map.taggers - 1 ? "#ff6b74" : "#8da598", ai: true }))];
  els.lobbyPlayers.replaceChildren(...displayPlayers.map((player, index) => {
    const li = document.createElement("li"); li.className = "lobby-player";
    const avatar = document.createElement("i"); avatar.style.setProperty("--player-color", player.color || FREE_COLORS[0]); avatar.textContent = initials(player.nickname);
    const name = document.createElement("span"); name.textContent = player.nickname;
    li.append(avatar, name);
    const badge = document.createElement("small"); badge.textContent = player.ai ? "AI" : index === 0 ? "방장·술래" : "친구"; li.append(badge);
    return li;
  }));
  els.lobbyHint.textContent = `${map.name} ${map.capacity}명 경기 · 실제 ${humans.length}명 + AI ${Math.max(0, map.capacity - humans.length)}명 · 술래 ${map.taggers}명`;
}

function leaveRoom() { room?.leave(); room = null; roomCode = ""; roomPlayers = []; isRoomHost = false; closeDialog(els.roomDialog); }

function makeSetup({ mode, mapId, role, humans = [] }) {
  const map = MAPS[mapId];
  const roles = {};
  let resolvedRole = role === "random" ? (Math.random() < map.taggers / map.capacity ? "tagger" : "runner") : role;
  let roster = [];
  if (mode === "room") {
    const limitedHumans = humans.slice(0, map.capacity);
    const humanTaggers = rolePlan(map, limitedHumans.length).humanTaggers;
    limitedHumans.forEach((human, index) => { roles[human.id] = index < humanTaggers ? "tagger" : "runner"; roster.push({ ...human, role: roles[human.id], ai: false }); });
    const needed = map.capacity - limitedHumans.length;
    const missingTaggers = Math.max(0, map.taggers - limitedHumans.filter((human) => roles[human.id] === "tagger").length);
    for (let index = 0; index < needed; index += 1) roster.push({ id: `ai-${index}`, nickname: `AI ${index + 1}`, color: index < missingTaggers ? "#ff6b74" : FREE_COLORS[(index + 1) % FREE_COLORS.length], role: index < missingTaggers ? "tagger" : "runner", ai: true });
  } else {
    roles[deviceId] = resolvedRole;
    roster.push({ id: deviceId, ...profile, paintId: economy.equipped.color, role: resolvedRole, ai: false });
    let taggersNeeded = map.taggers - (resolvedRole === "tagger" ? 1 : 0);
    for (let index = 0; index < map.capacity - 1; index += 1) {
      const aiRole = taggersNeeded > 0 ? "tagger" : "runner";
      if (aiRole === "tagger") taggersNeeded -= 1;
      roster.push({ id: `ai-${index}`, nickname: aiRole === "tagger" ? `AI 술래 ${index + 1}` : `AI 러너 ${index + 1}`, color: aiRole === "tagger" ? "#ff6b74" : FREE_COLORS[(index + 1) % FREE_COLORS.length], role: aiRole, ai: true });
    }
  }
  return { mode, mapId, seed: `${mode}-${mapId}-${Date.now()}-${crypto.randomUUID()}`, role: resolvedRole, roles, roster };
}

const ctx = els.gameCanvas.getContext("2d", { alpha: false });
const game = {
  running: false, mode: "practice", mapId: "medium", role: "runner", seed: "", cols: 31, rows: 31, tile: 58, maze: [], floors: [], player: { x: 0, y: 0, radius: 16 }, ais: [], exit: { x: 0, y: 0 }, camera: { x: 0, y: 0 }, input: { x: 0, y: 0 }, keys: new Set(), remote: new Map(), score: 0, duration: 140, timeLeft: 140, startedAt: 0, lastFrame: 0, safeUntil: 0, boostUntil: 0, boostReadyAt: 0, playerStunnedUntil: 0, playerSlowUntil: 0, mapUntil: 0, mapUses: 3, skillUsed: false, shieldActive: false, shieldCharges: 0, shieldUntil: 0, guardianReady: false, invulnerableUntil: 0, scanUntil: 0, scentUntil: 0, camouflageUntil: 0, skillLockedUntil: 0, mapLockedUntil: 0, exitLockedUntil: 0, aiTaggerBoostUntil: 0, markedUntil: 0, playerHistory: [], historyAt: 0, decoy: null, lastNetworkAt: 0, frameId: 0,
};

function hashSeed(text) { let hash = 2166136261; for (const char of String(text)) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); } return hash >>> 0; }
function randomFactory(seed) { let value = seed >>> 0; return () => { value += 0x6D2B79F5; let t = value; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function buildMaze(seedText) {
  const random = randomFactory(hashSeed(seedText));
  const maze = Array.from({ length: game.rows }, () => Array(game.cols).fill(1));
  const stack = [[1, 1]]; maze[1][1] = 0;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const directions = [[2, 0], [-2, 0], [0, 2], [0, -2]].sort(() => random() - .5);
    const next = directions.find(([dx, dy]) => x + dx > 0 && y + dy > 0 && x + dx < game.cols - 1 && y + dy < game.rows - 1 && maze[y + dy][x + dx] === 1);
    if (!next) { stack.pop(); continue; }
    const [dx, dy] = next; maze[y + dy / 2][x + dx / 2] = 0; maze[y + dy][x + dx] = 0; stack.push([x + dx, y + dy]);
  }
  const openings = Math.floor(game.cols * game.rows / 14);
  for (let index = 0; index < openings; index += 1) {
    const x = 1 + Math.floor(random() * (game.cols - 2)); const y = 1 + Math.floor(random() * (game.rows - 2));
    if ((x % 2 || y % 2) && random() > .3) maze[y][x] = 0;
  }
  maze[game.rows - 2][game.cols - 2] = 0; maze[game.rows - 2][game.cols - 3] = 0; maze[game.rows - 3][game.cols - 2] = 0;
  return maze;
}

function cellCenter(cellX, cellY) { return { x: (cellX + .5) * game.tile, y: (cellY + .5) * game.tile }; }
function isWallAt(x, y) { const col = Math.floor(x / game.tile); const row = Math.floor(y / game.tile); return row < 0 || col < 0 || row >= game.rows || col >= game.cols || game.maze[row][col] === 1; }
function canMove(x, y, radius) { const inset = radius * .72; return !isWallAt(x - inset, y - inset) && !isWallAt(x + inset, y - inset) && !isWallAt(x - inset, y + inset) && !isWallAt(x + inset, y + inset); }
function moveActor(actor, dx, dy) {
  const beforeX = actor.x; const beforeY = actor.y;
  if (canMove(actor.x + dx, actor.y, actor.radius)) actor.x += dx;
  if (canMove(actor.x, actor.y + dy, actor.radius)) actor.y += dy;
  const movedX = actor.x - beforeX; const movedY = actor.y - beforeY; const distance = Math.hypot(movedX, movedY);
  if (distance > .05) {
    actor.facingX = movedX / distance; actor.facingY = movedY / distance;
    actor.stride = (actor.stride || 0) + distance * .19; actor.lastMovedAt = performance.now();
  }
}

function findPath(from, to) {
  const start = [Math.floor(from.x / game.tile), Math.floor(from.y / game.tile)]; const goal = [Math.floor(to.x / game.tile), Math.floor(to.y / game.tile)];
  const queue = [start]; const previous = new Map([[start.join(","), null]]);
  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index]; if (x === goal[0] && y === goal[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx; const ny = y + dy; const key = `${nx},${ny}`;
      if (nx >= 0 && ny >= 0 && nx < game.cols && ny < game.rows && game.maze[ny][nx] === 0 && !previous.has(key)) { previous.set(key, [x, y]); queue.push([nx, ny]); }
    }
  }
  const path = []; let current = goal;
  while (current && current.join(",") !== start.join(",")) { path.push(cellCenter(current[0], current[1])); current = previous.get(current.join(",")); }
  return path.reverse();
}

function chooseSpawns(roster) {
  const runners = roster.filter((member) => member.role === "runner"); const taggers = roster.filter((member) => member.role === "tagger");
  const runnerCells = game.floors.filter(([x, y]) => x + y < (game.cols + game.rows) * .7).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const taggerCells = game.floors.filter(([x, y]) => x + y > (game.cols + game.rows) * .8 && x + y < (game.cols + game.rows) * 1.55 && Math.abs(x - (game.cols - 2)) + Math.abs(y - (game.rows - 2)) > game.cols * .35).sort((a, b) => Math.abs(a[0] - game.cols * .6) + Math.abs(a[1] - game.rows * .6) - (Math.abs(b[0] - game.cols * .6) + Math.abs(b[1] - game.rows * .6)));
  const positions = new Map();
  runners.forEach((member, index) => positions.set(member.id, cellCenter(...(runnerCells[index * 3] || runnerCells[index] || [1, 1]))));
  taggers.forEach((member, index) => positions.set(member.id, cellCenter(...(taggerCells[index * 3] || taggerCells[index] || [Math.floor(game.cols / 2), Math.floor(game.rows / 2)]))));
  return positions;
}

function showGame() { document.body.classList.add("game-active"); els.homeView.hidden = true; els.gameView.hidden = false; resizeCanvas(); }
function hideGame() { game.running = false; cancelAnimationFrame(game.frameId); document.body.classList.remove("game-active"); els.gameView.hidden = true; els.homeView.hidden = false; renderStats(); renderRanking(); }

function startGame(setup) {
  closeDialog(els.modeDialog); closeDialog(els.roomDialog); closeDialog(els.resultDialog);
  const map = MAPS[setup.mapId]; lastSetup = structuredClone(setup);
  Object.assign(game, { mode: setup.mode, mapId: setup.mapId, role: setup.role, seed: setup.seed, cols: map.cols, rows: map.rows, duration: map.duration, timeLeft: map.duration, score: 0, mapUses: map.mapUses, skillUsed: false, shieldActive: false, shieldCharges: 0, shieldUntil: 0, guardianReady: false, invulnerableUntil: 0, scanUntil: 0, scentUntil: 0, camouflageUntil: 0, skillLockedUntil: 0, mapLockedUntil: 0, exitLockedUntil: 0, aiTaggerBoostUntil: 0, markedUntil: 0, playerHistory: [], historyAt: 0, decoy: null });
  game.maze = buildMaze(setup.seed); game.floors = [];
  for (let y = 1; y < game.rows - 1; y += 1) for (let x = 1; x < game.cols - 1; x += 1) if (game.maze[y][x] === 0) game.floors.push([x, y]);
  game.exit = cellCenter(game.cols - 2, game.rows - 2);
  const positions = chooseSpawns(setup.roster);
  const ownId = setup.mode === "room" ? room?.id : deviceId;
  const own = setup.roster.find((member) => member.id === ownId) || setup.roster.find((member) => !member.ai) || setup.roster[0];
  game.role = own.role; game.player = { ...positions.get(own.id), radius: 16, active: true, role: own.role, facingX: 0, facingY: 1, stride: 0, lastMovedAt: 0 };
  game.ais = setup.roster.filter((member) => member.ai).map((member) => ({ ...member, ...positions.get(member.id), radius: member.role === "tagger" ? 18 : 16, active: true, path: [], pathAt: 0, stunnedUntil: 0, slowUntil: 0, facingX: 0, facingY: 1, stride: 0, lastMovedAt: 0 }));
  game.remote.clear(); game.startedAt = performance.now(); game.lastFrame = game.startedAt; game.safeUntil = game.startedAt + 5000; game.boostUntil = 0; game.boostReadyAt = 0; game.playerStunnedUntil = 0; game.playerSlowUntil = 0; game.mapUntil = 0; game.running = true;
  els.gameRole.textContent = game.role === "tagger" ? "술래" : "도망자"; els.gameRole.style.color = game.role === "tagger" ? "var(--coral)" : "var(--lime)";
  els.mapCount.textContent = String(game.mapUses); els.roomBadge.hidden = setup.mode !== "room"; els.roomCodeBadge.textContent = roomCode; els.roomPlayerCount.textContent = `${setup.roster.length}명`;
  const skill = economy.equipped[game.role]; els.skillLabel.textContent = skill ? SKILL_NAMES[skill].replace(/ .*/, "") : "스킬 없음"; els.skillCount.textContent = skill ? "1" : "0"; els.skillButton.disabled = !skill;
  showGame(); announce(game.role === "tagger" ? "도망자에게 5초의 도망 시간이 주어집니다!" : "5초 보호 중! 술래가 움직이기 전에 달리세요!"); game.frameId = requestAnimationFrame(frame);
}

function announce(message) { els.gameNotice.textContent = message; els.gameNotice.style.opacity = "1"; clearTimeout(announce.timer); announce.timer = setTimeout(() => { els.gameNotice.style.opacity = "0"; }, 1800); }
function updateRemotePlayers(players) { const valid = new Set(players.map((item) => item.id)); for (const [id] of game.remote) if (!valid.has(id)) game.remote.delete(id); for (const player of players) if (player.id !== room?.id) { const existing = game.remote.get(player.id) || { x: game.exit.x, y: game.exit.y, active: true }; game.remote.set(player.id, { ...existing, ...player }); } }
function receiveRemoteMove(event) {
  if (!game.running || event.sender === room?.id) return;
  const current = game.remote.get(event.sender) || {};
  const movedX = event.x - (current.x ?? event.x); const movedY = event.y - (current.y ?? event.y); const distance = Math.hypot(movedX, movedY);
  game.remote.set(event.sender, { ...current, x: event.x, y: event.y, role: event.role, nickname: event.nickname, color: event.color, paintId: event.paintId || "", avatarUrl: event.avatarUrl, active: event.active, seen: performance.now(), facingX: distance > .05 ? movedX / distance : current.facingX || 0, facingY: distance > .05 ? movedY / distance : current.facingY || 1, stride: (current.stride || 0) + distance * .19, lastMovedAt: distance > .05 ? performance.now() : current.lastMovedAt || 0 });
  if (!isRoomHost && event.ai) for (const snapshot of event.ai) {
    const actor = game.ais.find((item) => item.id === snapshot.id);
    if (actor) Object.assign(actor, snapshot);
  }
}

function opposingActors(role) {
  const actors = game.ais.filter((actor) => actor.active && actor.role !== role);
  if (game.player.active && game.player.role !== role && !(role === "tagger" && performance.now() < game.camouflageUntil)) actors.push(game.player);
  for (const remote of game.remote.values()) if (remote.active !== false && remote.role !== role) actors.push(remote);
  if (role === "tagger" && game.decoy && performance.now() < game.decoy.until) actors.push(game.decoy);
  return actors;
}

function updateAi(actor, delta, now) {
  if (!actor.active || now < actor.stunnedUntil || (actor.role === "tagger" && now < game.safeUntil)) return;
  const targets = actor.role === "runner" ? [game.exit] : opposingActors("tagger");
  if (!targets.length) return;
  const target = targets.reduce((closest, item) => Math.hypot(actor.x - item.x, actor.y - item.y) < Math.hypot(actor.x - closest.x, actor.y - closest.y) ? item : closest, targets[0]);
  if (now - actor.pathAt > 600 || !actor.path.length) { actor.path = findPath(actor, target); actor.pathAt = now; }
  const waypoint = actor.path[0]; if (!waypoint) return;
  const dx = waypoint.x - actor.x; const dy = waypoint.y - actor.y; const distance = Math.hypot(dx, dy) || 1;
  if (distance < 8) actor.path.shift();
  const base = actor.role === "tagger" ? 158 : 176; const teamBoost = actor.role === "tagger" && now < game.aiTaggerBoostUntil || now < (actor.boostUntil || 0) ? 1.5 : 1; const speed = base * teamBoost * (now < actor.slowUntil ? .52 : 1) * delta;
  moveActor(actor, dx / distance * speed, dy / distance * speed);
}

function receiveTag() {
  const now = performance.now(); if (now < game.safeUntil || now < game.invulnerableUntil) return;
  if (game.guardianReady && Math.hypot(game.player.x - game.exit.x, game.player.y - game.exit.y) < game.tile * 6) { game.guardianReady = false; game.invulnerableUntil = now + 3000; announce("출구 가디언이 태그를 막았어요!"); return; }
  if (game.shieldCharges > 0 && now < game.shieldUntil) { game.shieldCharges -= 1; game.shieldActive = game.shieldCharges > 0; game.invulnerableUntil = now + 2500; announce(`실드가 태그를 막았어요! ${game.shieldCharges ? `${game.shieldCharges}회 남음` : ""}`); return; }
  finishGame("tagged");
}

function resolveCollisions(now) {
  const taggers = game.ais.filter((actor) => actor.active && actor.role === "tagger"); const runners = game.ais.filter((actor) => actor.active && actor.role === "runner");
  if (game.role === "runner" && game.player.active && now >= game.safeUntil && taggers.some((tagger) => Math.hypot(game.player.x - tagger.x, game.player.y - tagger.y) < 33)) receiveTag();
  if (game.role === "runner" && now >= game.safeUntil) for (const remote of game.remote.values()) if (remote.active !== false && remote.role === "tagger" && Math.hypot(game.player.x - remote.x, game.player.y - remote.y) < 34) receiveTag();
  if (game.role === "tagger" && now >= game.safeUntil) for (const runner of runners) if (Math.hypot(game.player.x - runner.x, game.player.y - runner.y) < 33) { runner.active = false; game.score += 450; announce(`${runner.nickname} 태그 성공!`); }
  if (game.role === "tagger" && now >= game.safeUntil) for (const [id, remote] of game.remote) if (remote.active !== false && remote.role === "runner" && Math.hypot(game.player.x - remote.x, game.player.y - remote.y) < 34) { remote.active = false; game.score += 500; room?.send({ kind: "tag", sender: room.id, target: id }); announce(`${remote.nickname || "도망자"} 태그 성공!`); }
  for (const tagger of taggers) for (const runner of runners) if (runner.active && now >= game.safeUntil && Math.hypot(tagger.x - runner.x, tagger.y - runner.y) < 31) runner.active = false;
  if (now >= game.exitLockedUntil) for (const runner of runners) if (runner.active && Math.hypot(runner.x - game.exit.x, runner.y - game.exit.y) < 30) runner.active = false;
  if (game.role === "runner" && now >= game.exitLockedUntil && Math.hypot(game.player.x - game.exit.x, game.player.y - game.exit.y) < 31) finishGame("escaped");
  const remainingRunners = opposingActors("tagger").filter((actor) => actor.role === "runner" && actor.active !== false);
  if (game.role === "tagger" && !remainingRunners.length) finishGame("tagger-win");
}

function updateGame(delta, now) {
  let inputX = game.input.x + (game.keys.has("ArrowRight") || game.keys.has("d") ? 1 : 0) - (game.keys.has("ArrowLeft") || game.keys.has("a") ? 1 : 0);
  let inputY = game.input.y + (game.keys.has("ArrowDown") || game.keys.has("s") ? 1 : 0) - (game.keys.has("ArrowUp") || game.keys.has("w") ? 1 : 0);
  const length = Math.hypot(inputX, inputY) || 1; inputX /= length; inputY /= length;
  const locked = (game.role === "tagger" && now < game.safeUntil) || now < game.playerStunnedUntil;
  if (!locked) { const speed = (now < game.boostUntil ? 300 : 205) * (now < game.playerSlowUntil ? .52 : 1) * delta; moveActor(game.player, inputX * speed, inputY * speed); }
  if (now - game.historyAt > 120) { game.playerHistory.push({ x: game.player.x, y: game.player.y, at: now }); game.playerHistory = game.playerHistory.filter((point) => now - point.at <= 4200); game.historyAt = now; }
  if (game.mode !== "room" || isRoomHost) game.ais.forEach((actor) => updateAi(actor, delta, now));
  resolveCollisions(now);
  if (game.mode === "room" && now - game.lastNetworkAt > 65) { room?.send({ kind: "move", sender: room.id, x: game.player.x, y: game.player.y, role: game.role, active: game.player.active, nickname: profile.nickname, color: profile.color, paintId: economy.equipped.color, avatarUrl: profile.avatarUrl, ai: isRoomHost ? game.ais.map(({ id, x, y, active, stunnedUntil, slowUntil, boostUntil }) => ({ id, x, y, active, stunnedUntil, slowUntil, boostUntil })) : undefined }); game.lastNetworkAt = now; }
  game.timeLeft = Math.max(0, game.duration - (now - game.startedAt) / 1000);
  if (game.timeLeft <= 0) finishGame(game.role === "tagger" ? "tagger-time" : "timeout");
  game.score = Math.max(game.score, Math.floor((game.duration - game.timeLeft) * 2));
  els.gameScore.textContent = game.score.toLocaleString("ko-KR");
  els.gameTimer.textContent = `${String(Math.floor(game.timeLeft / 60)).padStart(2, "0")}:${String(Math.floor(game.timeLeft % 60)).padStart(2, "0")}`;
  const equippedSkill = economy.equipped[game.role]; els.skillButton.disabled = !equippedSkill || game.skillUsed || now < game.skillLockedUntil;
  if (now < game.safeUntil) els.gameNotice.textContent = game.role === "tagger" ? `도망 시간 ${Math.ceil((game.safeUntil - now) / 1000)}초` : `보호 시간 ${Math.ceil((game.safeUntil - now) / 1000)}초`;
}

function drawRoundedRect(x, y, width, height, radius) { ctx.beginPath(); ctx.roundRect(x, y, width, height, radius); }
const imageCache = new Map();
const reduceGameMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function imageFor(url) { if (!imageCache.has(url)) { const image = new Image(); image.crossOrigin = "anonymous"; image.src = url; imageCache.set(url, image); } return imageCache.get(url); }

function canvasPaint(product, fallback) {
  if (!product?.colors?.length) return fallback;
  if (product.colors.length === 1) return product.colors[0];
  const gradient = ctx.createLinearGradient(-20, -32, 22, 30);
  const colors = product.style === "rainbow" ? [...product.colors.slice(Math.floor(performance.now() / 500) % product.colors.length), ...product.colors.slice(0, Math.floor(performance.now() / 500) % product.colors.length)] : product.colors;
  colors.forEach((color, index) => gradient.addColorStop(index / Math.max(1, colors.length - 1), color));
  return gradient;
}

function drawCharacter(actor, color, isTagger, avatarUrl, name, paintId = "", isLocal = false) {
  const now = performance.now(); const moving = now - (actor.lastMovedAt || 0) < 150; const motion = reduceGameMotion.matches ? 0 : moving ? 1 : 0;
  const stride = Math.sin(actor.stride || 0) * motion; const bounce = -Math.abs(Math.cos(actor.stride || 0)) * 2.2 * motion; const facingX = actor.facingX || 0; const facingY = actor.facingY ?? 1;
  const boosted = isLocal ? now < game.boostUntil : now < (actor.boostUntil || 0); const stunned = isLocal ? now < game.playerStunnedUntil : now < (actor.stunnedUntil || 0); const slowed = isLocal ? now < game.playerSlowUntil : now < (actor.slowUntil || 0);
  const shielded = isLocal && game.shieldCharges > 0 && now < game.shieldUntil; const invulnerable = isLocal && now < game.invulnerableUntil; const hidden = isLocal && now < game.camouflageUntil;
  const equippedPaint = PRODUCT_BY_ID[paintId]; const roleColor = isTagger ? "#ff6b74" : "#a7f432"; const x = actor.x - game.camera.x; const y = actor.y - game.camera.y;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = actor.active === false ? .2 : hidden ? .55 : 1;

  ctx.fillStyle = "rgb(0 0 0 / 42%)"; ctx.beginPath(); ctx.ellipse(facingX * -2, 25, moving ? 17 : 15, moving ? 7 : 6, 0, 0, Math.PI * 2); ctx.fill();
  if (boosted && motion) {
    ctx.strokeStyle = `${roleColor}aa`; ctx.lineCap = "round";
    for (let index = 0; index < 3; index += 1) { ctx.globalAlpha = .55 - index * .14; ctx.lineWidth = 4 - index; ctx.beginPath(); ctx.moveTo(-facingX * (21 + index * 8) - facingY * 7, -facingY * (21 + index * 8) + facingX * 7); ctx.lineTo(-facingX * (36 + index * 10) - facingY * 7, -facingY * (36 + index * 10) + facingX * 7); ctx.stroke(); }
    ctx.globalAlpha = hidden ? .55 : 1;
  }
  if (isLocal) { ctx.fillStyle = roleColor; ctx.beginPath(); ctx.moveTo(0, -52 + bounce); ctx.lineTo(-6, -43 + bounce); ctx.lineTo(6, -43 + bounce); ctx.closePath(); ctx.fill(); }

  ctx.translate(0, bounce); ctx.rotate(facingX * .09 + stride * .018);
  const bodyPaint = canvasPaint(equippedPaint, color);
  if (!isTagger) {
    ctx.strokeStyle = roleColor; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-9, -24); ctx.quadraticCurveTo(-20 - facingX * 5, -22 - facingY * 5, -25 - facingX * 12, -14 - facingY * 8 + stride * 3); ctx.stroke();
    ctx.fillStyle = roleColor; ctx.beginPath(); ctx.moveTo(-11, -27); ctx.lineTo(11, -27); ctx.lineTo(9, -22); ctx.lineTo(-9, -22); ctx.closePath(); ctx.fill();
  }

  ctx.strokeStyle = bodyPaint; ctx.lineCap = "round"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-8, 9); ctx.lineTo(-9 - stride * 5, 26 - Math.abs(stride) * 2); ctx.moveTo(8, 9); ctx.lineTo(9 + stride * 5, 26 - Math.abs(stride) * 2); ctx.stroke();
  ctx.strokeStyle = "#09130d"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-13 - stride * 5, 27 - Math.abs(stride) * 2); ctx.lineTo(-7 - stride * 5, 27 - Math.abs(stride) * 2); ctx.moveTo(7 + stride * 5, 27 - Math.abs(stride) * 2); ctx.lineTo(13 + stride * 5, 27 - Math.abs(stride) * 2); ctx.stroke();

  ctx.strokeStyle = bodyPaint; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-11, -8); ctx.lineTo(-17 - stride * 4, 8 + stride * 3); ctx.moveTo(11, -8); ctx.lineTo(17 + stride * 4, 8 - stride * 3); ctx.stroke();
  ctx.shadowColor = equippedPaint?.style === "neon" ? equippedPaint.colors[0] : "rgb(0 0 0 / 45%)"; ctx.shadowBlur = equippedPaint ? 19 : 12; ctx.shadowOffsetY = equippedPaint ? 0 : 5; ctx.fillStyle = bodyPaint; drawRoundedRect(-15, -14, 30, 34, 11); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgb(255 255 255 / 18%)"; drawRoundedRect(-10, -10, 6, 23, 3); ctx.fill();
  ctx.fillStyle = "rgb(2 10 5 / 62%)"; ctx.beginPath(); ctx.arc(0, 5, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = "900 8px Nunito"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(isTagger ? "T" : "R", 0, 5.5);

  ctx.fillStyle = isTagger ? "#ffe5e7" : "#f4f8ef"; ctx.strokeStyle = roleColor; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -20, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const image = avatarUrl ? imageFor(avatarUrl) : null;
  if (image?.complete && image.naturalWidth) { ctx.save(); ctx.beginPath(); ctx.arc(0, -20, 13.5, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(image, -13.5, -33.5, 27, 27); ctx.restore(); }
  else { ctx.fillStyle = isTagger ? "#54151c" : "#122016"; ctx.font = "900 10px Nunito"; ctx.fillText(initials(name), facingX * 1.5, -20 + facingY * 1.5); }

  if (isTagger) {
    ctx.strokeStyle = "#ff6b74"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-13, -26); ctx.quadraticCurveTo(0, -20 + facingY * 2, 13, -26); ctx.stroke();
    ctx.fillStyle = "#ffd95c"; ctx.beginPath(); ctx.arc(-7 + facingX * 2, -23 + facingY * 2, 2, 0, Math.PI * 2); ctx.arc(7 + facingX * 2, -23 + facingY * 2, 2, 0, Math.PI * 2); ctx.fill();
  }
  if (equippedPaint?.style === "sparkle" || equippedPaint?.style === "rainbow") { ctx.fillStyle = "#fff"; for (let index = 0; index < 4; index += 1) { const angle = reduceGameMotion.matches ? index * 1.7 : now / 600 + index * 1.7; ctx.globalAlpha = .45 + index * .12; ctx.beginPath(); ctx.arc(Math.cos(angle) * (21 + index), Math.sin(angle) * (25 + index), index % 2 ? 1.7 : 1, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = hidden ? .55 : 1; }
  ctx.restore();

  if (shielded || invulnerable) { ctx.save(); ctx.translate(x, y); const pulse = reduceGameMotion.matches ? 0 : Math.sin(now / 120) * 2; ctx.strokeStyle = shielded ? "#66d9ff" : "#f5ff89"; ctx.lineWidth = 3; ctx.globalAlpha = .65; ctx.beginPath(); ctx.arc(0, -3, 31 + pulse, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = .18; ctx.fillStyle = shielded ? "#66d9ff" : "#f5ff89"; ctx.beginPath(); ctx.arc(0, -3, 28 + pulse, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  if (stunned) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = "#ffe46b"; ctx.font = "900 13px Nunito"; ctx.textAlign = "center"; for (let index = 0; index < 3; index += 1) { const angle = (reduceGameMotion.matches ? 0 : now / 350) + index * Math.PI * 2 / 3; ctx.fillText("✦", Math.cos(angle) * 22, -43 + Math.sin(angle) * 6); } ctx.restore(); }
  if (slowed) { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = "#7ddcff"; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(0, 25, 20, 8, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  if (isLocal || avatarUrl) { ctx.save(); ctx.translate(x, y); const label = isLocal ? "나" : [...String(name || "친구")].slice(0, 6).join(""); ctx.font = "800 9px Nunito"; const width = Math.max(24, ctx.measureText(label).width + 12); ctx.fillStyle = "rgb(2 9 5 / 78%)"; drawRoundedRect(-width / 2, 34, width, 16, 8); ctx.fill(); ctx.fillStyle = "#f4f8ef"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, 0, 42); ctx.restore(); }
}

function drawExitGuide(width, height) {
  const target = game.role === "tagger" && performance.now() < game.scentUntil ? opposingActors("tagger").filter((actor) => actor.role === "runner").sort((a, b) => Math.hypot(a.x - game.player.x, a.y - game.player.y) - Math.hypot(b.x - game.player.x, b.y - game.player.y))[0] || game.exit : game.exit;
  const dx = target.x - game.player.x; const dy = target.y - game.player.y; const angle = Math.atan2(dy, dx); const radius = Math.min(width, height) * .34; const x = width / 2 + Math.cos(angle) * radius; const y = height / 2 + Math.sin(angle) * radius;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.fillStyle = "#a7f432"; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-5, 0); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.restore();
}

function drawMiniMap(width, height) {
  const padding = 18; const maxWidth = Math.min(width - padding * 2, 520); const maxHeight = Math.min(height - padding * 2, 620); const scale = Math.min(maxWidth / game.cols, maxHeight / game.rows); const mapWidth = game.cols * scale; const mapHeight = game.rows * scale; const left = (width - mapWidth) / 2; const top = (height - mapHeight) / 2;
  ctx.save(); ctx.fillStyle = "rgb(2 8 4 / 90%)"; ctx.fillRect(0, 0, width, height); ctx.fillStyle = "#173222";
  for (let row = 0; row < game.rows; row += 1) for (let col = 0; col < game.cols; col += 1) if (game.maze[row][col]) ctx.fillRect(left + col * scale, top + row * scale, Math.ceil(scale), Math.ceil(scale));
  const dot = (actor, color, radius = 4) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(left + actor.x / game.tile * scale, top + actor.y / game.tile * scale, radius, 0, Math.PI * 2); ctx.fill(); };
  const ownPaint = PRODUCT_BY_ID[economy.equipped.color]; dot(game.exit, "#a7f432", 7); dot(game.player, game.role === "tagger" ? "#ff6b74" : ownPaint?.colors?.[0] || profile.color, 6);
  game.ais.filter((actor) => actor.active).forEach((actor) => dot(actor, actor.role === "tagger" ? "#ff6b74" : actor.color, 4));
  for (const remote of game.remote.values()) if (remote.active !== false) dot(remote, remote.role === "tagger" ? "#ff6b74" : remote.color, 4);
  ctx.fillStyle = "#f5f8f1"; ctx.font = "800 12px Nunito"; ctx.textAlign = "center"; ctx.fillText(`${MAPS[game.mapId].name} 전체 지도 · 초록 원이 출구`, width / 2, Math.max(16, top - 9)); ctx.restore();
}

function drawGame() {
  const width = els.gameCanvas.clientWidth; const height = els.gameCanvas.clientHeight;
  game.camera.x += (game.player.x - width / 2 - game.camera.x) * .12; game.camera.y += (game.player.y - height / 2 - game.camera.y) * .12;
  game.camera.x = Math.max(0, Math.min(game.camera.x, game.cols * game.tile - width)); game.camera.y = Math.max(0, Math.min(game.camera.y, game.rows * game.tile - height));
  const scaleX = els.gameCanvas.width / Math.max(1, width); const scaleY = els.gameCanvas.height / Math.max(1, height);
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0); ctx.fillStyle = "#06110b"; ctx.fillRect(0, 0, width, height);
  const startCol = Math.max(0, Math.floor(game.camera.x / game.tile) - 1); const endCol = Math.min(game.cols, Math.ceil((game.camera.x + width) / game.tile) + 1); const startRow = Math.max(0, Math.floor(game.camera.y / game.tile) - 1); const endRow = Math.min(game.rows, Math.ceil((game.camera.y + height) / game.tile) + 1);
  for (let row = startRow; row < endRow; row += 1) for (let col = startCol; col < endCol; col += 1) {
    const x = col * game.tile - game.camera.x; const y = row * game.tile - game.camera.y;
    if (game.maze[row][col]) { ctx.fillStyle = (row + col) % 3 === 0 ? "#142c1d" : "#102519"; ctx.fillRect(x, y, game.tile + .5, game.tile + .5); ctx.fillStyle = "rgb(167 244 50 / 5%)"; ctx.fillRect(x, y, game.tile, 2); ctx.fillRect(x, y, 2, game.tile); }
    else { ctx.fillStyle = (row + col) % 2 ? "#07150d" : "#08180f"; ctx.fillRect(x, y, game.tile + .5, game.tile + .5); }
  }
  const exitX = game.exit.x - game.camera.x; const exitY = game.exit.y - game.camera.y; const pulse = 20 + Math.sin(performance.now() / 180) * 4;
  ctx.strokeStyle = "#a7f432"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(exitX, exitY, pulse, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = "rgb(167 244 50 / 17%)"; ctx.beginPath(); ctx.arc(exitX, exitY, pulse - 3, 0, Math.PI * 2); ctx.fill();
  game.ais.filter((actor) => actor.active).forEach((actor) => drawCharacter(actor, actor.color, actor.role === "tagger", "", actor.nickname, actor.paintId));
  for (const remote of game.remote.values()) if (remote.active !== false) drawCharacter(remote, remote.color || FREE_COLORS[1], remote.role === "tagger", remote.avatarUrl, remote.nickname, remote.paintId);
  if (game.decoy && performance.now() < game.decoy.until) { ctx.globalAlpha = .45; drawCharacter(game.decoy, profile.color, false, "", "분신", economy.equipped.color); ctx.globalAlpha = 1; }
  drawCharacter(game.player, profile.color, game.role === "tagger", profile.avatarUrl, profile.nickname, economy.equipped.color, true);
  const gradient = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * .2, width / 2, height / 2, Math.max(width, height) * .72); gradient.addColorStop(0, "rgb(0 0 0 / 0%)"); gradient.addColorStop(.68, "rgb(0 4 2 / 20%)"); gradient.addColorStop(1, "rgb(0 4 2 / 70%)"); ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
  if (game.role === "runner" || performance.now() < game.scanUntil || performance.now() < game.scentUntil) drawExitGuide(width, height);
  if (performance.now() < game.mapUntil) drawMiniMap(width, height);
}

function frame(now) { if (!game.running) return; const delta = Math.min(.034, (now - game.lastFrame) / 1000); game.lastFrame = now; updateGame(delta, now); drawGame(); game.frameId = requestAnimationFrame(frame); }

async function finishGame(result) {
  if (!game.running) return; game.running = false; cancelAnimationFrame(game.frameId);
  const escaped = result === "escaped"; const taggerWin = result === "tagger-time" || result === "tagger-win";
  const score = Math.max(0, game.score + (escaped ? 1000 + Math.floor(game.timeLeft * 10) : taggerWin ? 900 : 0)); const points = result === "left" ? 0 : Math.max(25, Math.floor(score * .15)); economy.balance += points; saveEconomy();
  const record = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), mode: game.mode, role: game.role, result, score, durationMs: Math.round(performance.now() - game.startedAt), roomCode, synced: false };
  records = [record, ...records].slice(0, 100); localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  cloud.recordGame(record).then(() => { record.synced = true; localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); }).catch(() => toast("기록은 이 기기에 저장했고, 연결되면 다시 동기화해요."));
  if (escaped && game.mode === "room") room?.send({ kind: "finish", sender: room.id, nickname: profile.nickname });
  els.resultKicker.textContent = escaped ? "ESCAPED!" : taggerWin ? "TAGGER WINS" : result === "tagged" ? "TAGGED!" : "TIME OVER";
  els.resultTitle.textContent = escaped ? "멋지게 탈출했어요" : taggerWin ? "모든 도망자를 잡았어요" : result === "tagged" ? "술래에게 잡혔어요" : "시간이 끝났어요";
  els.resultSummary.textContent = escaped ? `${Math.ceil(game.duration - game.timeLeft)}초 만에 출구에 도착했습니다.` : "AI와 스킬 구성을 바꾸면 다음 판의 흐름이 달라져요.";
  els.resultScore.textContent = `+${score.toLocaleString("ko-KR")}`; els.resultPoints.textContent = `지갑 +${points.toLocaleString("ko-KR")}P`; showDialog(els.resultDialog);
}

function affectAi(role, field, until, radius = Infinity) {
  game.ais.filter((actor) => actor.active && actor.role === role && Math.hypot(actor.x - game.player.x, actor.y - game.player.y) < radius).forEach((actor) => { actor[field] = Math.max(actor[field] || 0, until); });
}

function dashPlayer(distance, target = null) {
  let dx = game.input.x + (game.keys.has("ArrowRight") || game.keys.has("d") ? 1 : 0) - (game.keys.has("ArrowLeft") || game.keys.has("a") ? 1 : 0);
  let dy = game.input.y + (game.keys.has("ArrowDown") || game.keys.has("s") ? 1 : 0) - (game.keys.has("ArrowUp") || game.keys.has("w") ? 1 : 0);
  if (target) { dx = target.x - game.player.x; dy = target.y - game.player.y; }
  if (!dx && !dy) { const guide = game.role === "runner" ? game.exit : opposingActors("tagger")[0]; dx = (guide?.x || game.player.x + 1) - game.player.x; dy = (guide?.y || game.player.y) - game.player.y; }
  const length = Math.hypot(dx, dy) || 1; const steps = Math.ceil(distance / 8);
  for (let step = 0; step < steps; step += 1) moveActor(game.player, dx / length * distance / steps, dy / length * distance / steps);
}

function safeWarp() {
  const threats = opposingActors("runner").filter((actor) => actor.role === "tagger");
  const candidates = game.floors.filter((_, index) => index % 5 === 0).map(([x, y]) => cellCenter(x, y));
  const target = candidates.reduce((best, point) => {
    const safety = threats.length ? Math.min(...threats.map((actor) => Math.hypot(point.x - actor.x, point.y - actor.y))) : Math.hypot(point.x - game.player.x, point.y - game.player.y);
    return safety > best.safety ? { point, safety } : best;
  }, { point: candidates[0] || game.player, safety: -1 }).point;
  game.player.x = target.x; game.player.y = target.y;
}

function useSkill() {
  const skillId = economy.equipped[game.role]; const product = PRODUCT_BY_ID[skillId];
  if (!product || product.type !== game.role || game.skillUsed || !game.running) return;
  const now = performance.now();
  if (now < game.skillLockedUntil) return announce(`EMP 봉인 ${Math.ceil((game.skillLockedUntil - now) / 1000)}초 남음`);
  game.skillUsed = true; els.skillCount.textContent = "0"; els.skillButton.disabled = true;
  const until = now + (product.duration || 0); const nearestRunner = opposingActors("tagger").filter((actor) => actor.role === "runner").sort((a, b) => Math.hypot(a.x - game.player.x, a.y - game.player.y) - Math.hypot(b.x - game.player.x, b.y - game.player.y))[0];

  switch (product.effect) {
    case "shield": game.shieldActive = true; game.shieldCharges = 1; game.shieldUntil = until; break;
    case "smoke": affectAi("tagger", "stunnedUntil", until, product.radius); break;
    case "compass": game.mapUntil = until; break;
    case "phase": game.invulnerableUntil = until; break;
    case "blink": dashPlayer(product.distance); break;
    case "speed": case "tagger-speed": game.boostUntil = until; break;
    case "camouflage": game.camouflageUntil = until; break;
    case "rewind": { const point = [...game.playerHistory].reverse().find((item) => now - item.at >= product.seconds * 1000); if (point) { game.player.x = point.x; game.player.y = point.y; } break; }
    case "freeze-taggers": affectAi("tagger", "stunnedUntil", until); break;
    case "double-shield": game.shieldActive = true; game.shieldCharges = 2; game.shieldUntil = until; break;
    case "safe-warp": safeWarp(); break;
    case "radar": game.mapUntil = until; game.scanUntil = until; break;
    case "jam-taggers": affectAi("tagger", "slowUntil", until); break;
    case "add-time": game.startedAt -= product.seconds * 1000; break;
    case "map-charge": game.mapUses += product.amount; els.mapCount.textContent = String(game.mapUses); break;
    case "boost-runners": affectAi("runner", "boostUntil", until); game.boostUntil = until; break;
    case "decoy": game.decoy = { x: game.player.x, y: game.player.y, radius: 16, role: "runner", active: true, until }; game.camouflageUntil = until; dashPlayer(100); break;
    case "ghost": game.boostUntil = until; game.invulnerableUntil = until; break;
    case "lucky": { const roll = Math.floor(Math.random() * 3); if (roll === 0) { game.shieldCharges = 1; game.shieldUntil = now + 8000; } else if (roll === 1) game.boostUntil = now + 5000; else { game.mapUntil = now + 7000; game.scanUntil = game.mapUntil; } break; }
    case "guardian": game.guardianReady = true; break;
    case "scan": game.mapUntil = until; game.scanUntil = until; break;
    case "net": affectAi("runner", "slowUntil", until, product.radius); break;
    case "freeze-runners": affectAi("runner", "stunnedUntil", until, product.radius); break;
    case "scent": case "sonar": game.scentUntil = until; game.scanUntil = until; break;
    case "skill-lock": break;
    case "hook": if (nearestRunner) dashPlayer(game.tile * 4, nearestRunner); break;
    case "trap": if (nearestRunner) nearestRunner.slowUntil = until; break;
    case "steal-time": game.startedAt += product.seconds * 1000; break;
    case "shockwave": affectAi("runner", "stunnedUntil", until); break;
    case "map-lock": break;
    case "exit-lock": game.exitLockedUntil = until; break;
    case "boost-taggers": game.aiTaggerBoostUntil = until; break;
    case "mark": game.markedUntil = until; game.scanUntil = until; break;
    case "pull": game.ais.filter((actor) => actor.active && actor.role === "runner" && Math.hypot(actor.x - game.player.x, actor.y - game.player.y) < product.radius).forEach((actor) => { const dx = game.player.x - actor.x; const dy = game.player.y - actor.y; const length = Math.hypot(dx, dy) || 1; moveActor(actor, dx / length * product.distance, dy / length * product.distance); }); break;
    case "overclock": game.boostUntil = until; game.mapUntil = until; game.scanUntil = until; break;
  }
  room?.send({ kind: "skill", sender: room.id, skill: product.id, effect: product.effect, duration: product.duration || 0, radius: product.radius || Infinity, distance: product.distance || 0, seconds: product.seconds || 0, x: game.player.x, y: game.player.y });
  announce(`${product.name} 발동! ${product.description}`);
}

function receiveSkill(event) {
  const now = performance.now(); const until = now + Number(event.duration || 0); const distance = Math.hypot(event.x - game.player.x, event.y - game.player.y); const nearby = distance < Number(event.radius || Infinity);
  if (game.role === "tagger" && ["smoke", "freeze-taggers"].includes(event.effect) && nearby) game.playerStunnedUntil = until;
  if (game.role === "tagger" && event.effect === "jam-taggers") game.playerSlowUntil = until;
  if (game.role === "runner" && ["net", "trap"].includes(event.effect) && nearby) game.playerSlowUntil = until;
  if (game.role === "runner" && ["freeze-runners", "shockwave"].includes(event.effect) && nearby) game.playerStunnedUntil = until;
  if (game.role === "runner" && event.effect === "skill-lock") game.skillLockedUntil = until;
  if (game.role === "runner" && event.effect === "map-lock") { game.mapLockedUntil = until; game.mapUntil = 0; }
  if (game.role === "runner" && event.effect === "exit-lock") game.exitLockedUntil = until;
  if (game.role === "runner" && event.effect === "steal-time") game.startedAt += Number(event.seconds || 0) * 1000;
  if (game.role === "runner" && event.effect === "pull" && nearby) { const dx = event.x - game.player.x; const dy = event.y - game.player.y; const length = Math.hypot(dx, dy) || 1; moveActor(game.player, dx / length * Number(event.distance || 0), dy / length * Number(event.distance || 0)); }
  if (game.role === "runner" && event.effect === "boost-runners") game.boostUntil = until;
  announce(`${SKILL_NAMES[event.skill] || "상대 스킬"}의 효과가 적용됐어요!`);
}

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2); const rect = els.gameCanvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width * ratio)); const height = Math.max(1, Math.round(rect.height * ratio));
  if (els.gameCanvas.width !== width) els.gameCanvas.width = width;
  if (els.gameCanvas.height !== height) els.gameCanvas.height = height;
}
function setStick(clientX, clientY) { const rect = els.touchStick.getBoundingClientRect(); const centerX = rect.left + rect.width / 2; const centerY = rect.top + rect.height / 2; const max = rect.width * .32; let dx = clientX - centerX; let dy = clientY - centerY; const distance = Math.hypot(dx, dy); if (distance > max) { dx = dx / distance * max; dy = dy / distance * max; } game.input.x = dx / max; game.input.y = dy / max; els.touchKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; }
function resetStick() { game.input.x = 0; game.input.y = 0; els.touchKnob.style.transform = "translate(-50%, -50%)"; }
function shareData(title, text, url = location.href) { if (navigator.share) return navigator.share({ title, text, url }).catch(() => {}); return navigator.clipboard.writeText(`${text} ${url}`).then(() => toast("공유 내용을 복사했어요.")); }

els.quickStartButton.addEventListener("click", openModeDialog); els.missionStartButton.addEventListener("click", openModeDialog); els.navPlayButton.addEventListener("click", openModeDialog);
els.modeForm.addEventListener("change", updatePracticeSummary);
els.modeForm.addEventListener("submit", (event) => { event.preventDefault(); settings.practiceSize = new FormData(els.modeForm).get("practiceSize"); settings.practiceRole = els.practiceRoleSelect.value; saveSettings(); startGame(makeSetup({ mode: "practice", mapId: settings.practiceSize, role: settings.practiceRole })); });
els.openRoomButton.addEventListener("click", openRoomDialog); els.createRoomButton.addEventListener("click", openRoomDialog);
els.roomSizeOptions.addEventListener("change", () => { settings.roomSize = document.querySelector('input[name="roomSize"]:checked').value; saveSettings(); });
els.makeRoomButton.addEventListener("click", () => { settings.roomSize = document.querySelector('input[name="roomSize"]:checked')?.value || settings.roomSize; saveSettings(); connectRoom(makeRoomCode(), true); });
els.joinRoomForm.addEventListener("submit", (event) => { event.preventDefault(); const code = els.roomCodeInput.value.trim().toUpperCase(); if (!/^[A-Z0-9]{4,6}$/.test(code)) return toast("방 코드 4~6자를 확인해 주세요."); connectRoom(code, false); });
els.roomStartButton.addEventListener("click", () => { const humans = roomPlayers.length ? roomPlayers : [{ id: room.id, ...profile }]; const setup = makeSetup({ mode: "room", mapId: settings.roomSize, role: "tagger", humans }); const payload = { kind: "start", sender: room.id, setup }; room.send(payload); startGame({ ...setup, role: setup.roles[room.id] || "tagger" }); });
els.leaveRoomButton.addEventListener("click", leaveRoom); els.copyRoomButton.addEventListener("click", () => navigator.clipboard.writeText(roomCode).then(() => toast("방 코드를 복사했어요."))); els.shareRoomButton.addEventListener("click", () => shareData("미로태그 친구방", `미로태그 방 코드 ${roomCode}로 들어와!`)); els.shareGameButton.addEventListener("click", () => shareData("미로태그", "친구들과 모바일 미로 술래잡기 한 판 할래?"));
els.profileButton.addEventListener("click", openProfile); els.navProfileButton.addEventListener("click", openProfile); els.profileForm.addEventListener("submit", saveProfile);
els.avatarInput.addEventListener("change", async () => { const file = els.avatarInput.files?.[0]; if (!file) return; try { pendingAvatarFile = file; setAvatar(els.profilePreview, els.profileInitial, await resizeAvatar(file), els.nicknameInput.value || profile.nickname); els.profileMessage.textContent = "이미지를 선택했어요. 저장 버튼을 눌러 완료하세요."; } catch (error) { els.profileMessage.textContent = error.message; } });
els.emailLinkButton.addEventListener("click", async () => { if (!cloud.user) return toast("관리자가 클라우드를 연결한 뒤 사용할 수 있어요."); const email = els.emailInput.value.trim(); if (!email) return toast("이메일을 입력해 주세요."); els.emailLinkButton.disabled = true; try { await cloud.sendMagicLink(email); els.profileMessage.textContent = "인증 메일을 보냈어요. 메일의 링크를 열어 주세요."; } catch (error) { els.profileMessage.textContent = error.message || "인증 메일을 보내지 못했어요."; } finally { els.emailLinkButton.disabled = false; } });
els.walletButton.addEventListener("click", () => openShop()); els.openShopButton.addEventListener("click", () => openShop()); els.navShopButton.addEventListener("click", () => openShop()); document.querySelectorAll("[data-shop-tab]").forEach((button) => button.addEventListener("click", () => { shopTab = button.dataset.shopTab; renderShop(); })); els.shopSearchInput.addEventListener("input", renderShop);
els.refreshRankingButton.addEventListener("click", renderRanking); els.leaveGameButton.addEventListener("click", () => { if (game.running) finishGame("left"); else hideGame(); }); els.resultHomeButton.addEventListener("click", () => { closeDialog(els.resultDialog); hideGame(); }); els.playAgainButton.addEventListener("click", () => { const setup = structuredClone(lastSetup); setup.seed = `${setup.mode}-${setup.mapId}-${Date.now()}-${crypto.randomUUID()}`; startGame(setup); });
els.mapButton.addEventListener("click", () => { const now = performance.now(); if (!game.running || game.mapUses <= 0) return; if (now < game.mapLockedUntil) return announce(`블랙아웃 ${Math.ceil((game.mapLockedUntil - now) / 1000)}초 남음`); game.mapUses -= 1; game.mapUntil = now + 3500; els.mapCount.textContent = String(game.mapUses); announce("전체 미로와 출구를 3.5초 동안 표시합니다!"); }); els.skillButton.addEventListener("click", useSkill);
els.boostButton.addEventListener("click", () => { const now = performance.now(); if (now < game.boostReadyAt) return announce("질주가 충전 중이에요."); game.boostUntil = now + 900; game.boostReadyAt = now + 4200; announce("질주!"); });
els.touchStick.addEventListener("pointerdown", (event) => { els.touchStick.setPointerCapture(event.pointerId); setStick(event.clientX, event.clientY); }); els.touchStick.addEventListener("pointermove", (event) => { if (els.touchStick.hasPointerCapture(event.pointerId)) setStick(event.clientX, event.clientY); }); els.touchStick.addEventListener("pointerup", resetStick); els.touchStick.addEventListener("pointercancel", resetStick);
window.addEventListener("keydown", (event) => { game.keys.add(event.key); if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault(); }); window.addEventListener("keyup", (event) => game.keys.delete(event.key)); window.addEventListener("resize", resizeCanvas); window.visualViewport?.addEventListener("resize", resizeCanvas); new ResizeObserver(resizeCanvas).observe(els.gameCanvas); document.addEventListener("visibilitychange", () => { if (document.hidden && game.running) game.lastFrame = performance.now(); }); document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => closeDialog(button.closest("dialog"))));
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installPrompt = event; els.installButton.hidden = false; }); els.installButton.addEventListener("click", async () => { await installPrompt?.prompt(); installPrompt = null; els.installButton.hidden = true; });

if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("./sw.js").catch(() => {});
renderProfile(); renderWallet(); renderRanking(); initCloud();
