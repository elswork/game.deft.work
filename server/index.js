import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { gameReducer, initialState } from '../src/context/GameContext.js';
import { generateRoomCode, generateDynamicState, DIFFICULTY_PRESETS } from '../shared/puzzles.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT_DIR, 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');
const PORT = Number(process.env.PORT || 3000);
const STARTED_AT = Date.now();

fs.mkdirSync(DATA_DIR, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

// Actions synced to all players in the room (role is per-client!)
const ROOM_SYNC_ACTIONS = new Set([
  'SET_THEME',
  'MOVE_PLAYER',
  'ADD_INVENTORY_ITEM',
  'REMOVE_INVENTORY_ITEM',
  'UPDATE_TERMINAL_INPUT',
  'CLEAR_TERMINAL_INPUT',
  'SUBMIT_TERMINAL_CODE',
  'TOGGLE_ENERGY_CONNECTION',
  'TOGGLE_MATRIX_CONNECTION',
  'UPDATE_SAFE_PITCH',
  'SET_SAFE_DIAL_PITCH',
  'SUBMIT_SAFE_DIAL',
  'SUBMIT_SAFE_COMBINATION',
  'TICK_SAFE_TIMER',
  'TICK_MAP_REGEN',
  'TOGGLE_GM_ALARM',
  'TOGGLE_GM_FOG',
  'TOGGLE_GM_OVERLOAD',
  'TOGGLE_HAZARD',
  'TOGGLE_GM_EVENT',
  'CLEAR_HAZARDS',
  'SEND_HINT',
  'SEND_GM_HINT',
  'BROADCAST_NPC',
  'BROADCAST_NPC_DIALOGUE',
  'SET_NPC_DIALOGUE',
  'SET_GAME_STATUS',
  'RESET_GAME',
  'RESTART_GAME'
]);

const rooms = new Map();

function loadLeaderboard() {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const raw = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf-8'));
      if (Array.isArray(raw)) return raw;
    }
  } catch (err) {
    console.warn('Could not read leaderboard:', err.message);
  }
  return [];
}

function saveLeaderboard(entries) {
  try {
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(entries.slice(0, 50), null, 2));
  } catch (err) {
    console.warn('Could not save leaderboard:', err.message);
  }
}

let leaderboard = loadLeaderboard();

function getRoomMeta(room) {
  const players = [];
  for (const client of room.clients.values()) {
    players.push({
      id: client.id,
      name: client.name,
      role: client.role
    });
  }
  const solvedCount = [
    room.state.puzzles.terminal.solved,
    room.state.puzzles.energyMatrix.solved,
    room.state.puzzles.safeBox.solved
  ].filter(Boolean).length;

  return {
    code: room.code,
    difficulty: room.difficulty,
    difficultyLabel: DIFFICULTY_PRESETS[room.difficulty]?.label || 'Normal',
    theme: room.state.theme,
    createdAt: room.createdAt,
    elapsedSeconds: Math.floor((room.finishedAt || Date.now()) - room.createdAt) / 1000,
    solvedCount,
    gameStatus: room.state.gameStatus,
    players,
    playerCount: players.length,
    activityLog: room.activityLog.slice(-12)
  };
}

function logActivity(room, text) {
  const entry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ts: new Date().toLocaleTimeString('es-ES', { hour12: false }),
    text
  };
  room.activityLog.push(entry);
  if (room.activityLog.length > 40) {
    room.activityLog.shift();
  }
}

function createRoom({ theme = 'tech', difficulty = 'normal', creatorName = 'Host' } = {}) {
  const code = generateRoomCode(rooms);
  const safeTheme = ['tech', 'magic', 'neutral'].includes(theme) ? theme : 'tech';
  const safeDifficulty = DIFFICULTY_PRESETS[difficulty] ? difficulty : 'normal';
  const state = generateDynamicState({
    baseState: initialState,
    theme: safeTheme,
    difficulty: safeDifficulty
  });

  const room = {
    code,
    difficulty: safeDifficulty,
    state,
    clients: new Map(),
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
    finishedAt: null,
    recordedVictory: false,
    activityLog: []
  };
  logActivity(room, `Sala ${code} creada por ${creatorName} (${DIFFICULTY_PRESETS[safeDifficulty].label})`);
  rooms.set(code, room);
  return room;
}

function broadcastRoom(room) {
  const meta = getRoomMeta(room);
  for (const [ws, client] of room.clients.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    const personalizedState = {
      ...room.state,
      role: client.role
    };
    ws.send(JSON.stringify({
      type: 'STATE',
      state: personalizedState,
      meta
    }));
  }
}

function maybeRecordVictory(room) {
  if (room.state.gameStatus === 'escaped' && !room.recordedVictory) {
    room.recordedVictory = true;
    room.finishedAt = Date.now();
    const elapsedSeconds = Math.max(1, Math.round((room.finishedAt - room.createdAt) / 1000));
    const names = Array.from(new Set(Array.from(room.clients.values()).map((c) => c.name)));
    const entry = {
      roomCode: room.code,
      players: names.length ? names : ['Anónimo'],
      difficulty: room.difficulty,
      theme: room.state.theme,
      elapsedSeconds,
      attempts: room.state.puzzles.terminal.attempts,
      completedAt: new Date().toISOString()
    };
    leaderboard.unshift(entry);
    leaderboard = leaderboard
      .sort((a, b) => a.elapsedSeconds - b.elapsedSeconds)
      .slice(0, 50);
    saveLeaderboard(leaderboard);
    logActivity(room, `¡Sector Alfa completado en ${elapsedSeconds}s!`);
  } else if (room.state.gameStatus === 'failed' && !room.finishedAt) {
    room.finishedAt = Date.now();
    logActivity(room, '¡Bloqueo crítico! Se agotó el tiempo.');
  }
}

// Server-side 1s heartbeat for active rooms (timer & cleanup)
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.clients.size === 0 && now - room.lastActiveAt > 30 * 60 * 1000) {
      rooms.delete(code);
      continue;
    }
    if (room.clients.size === 0 || room.state.gameStatus !== 'playing') continue;

    // Advance countdown timer only when at least 1 player is connected
    let changed = false;
    if (!room.state.puzzles.safeBox.solved && room.state.puzzles.safeBox.timerSeconds > 0) {
      room.state = gameReducer(room.state, { type: 'TICK_SAFE_TIMER' });
      maybeRecordVictory(room);
      changed = true;
    }
    if (changed) {
      broadcastRoom(room);
    }
  }
}, 1000);

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 64 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function serveStatic(req, res, pathname) {
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Build not found. Run npm run build first.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400'
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      status: 'ok',
      service: 'game.deft.work',
      activeRooms: rooms.size,
      connectedPlayers: Array.from(rooms.values()).reduce((sum, r) => sum + r.clients.size, 0),
      leaderboardCount: leaderboard.length,
      uptimeSeconds: Math.round((Date.now() - STARTED_AT) / 1000)
    });
  }

  if (pathname === '/api/rooms' && req.method === 'GET') {
    const list = Array.from(rooms.values())
      .map((room) => getRoomMeta(room))
      .sort((a, b) => b.createdAt - a.createdAt);
    return sendJson(res, 200, { rooms: list });
  }

  if (pathname === '/api/rooms' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const room = createRoom({
        theme: body.theme,
        difficulty: body.difficulty,
        creatorName: String(body.name || 'Operativo').slice(0, 24)
      });
      return sendJson(res, 201, {
        roomCode: room.code,
        meta: getRoomMeta(room)
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/leaderboard' && req.method === 'GET') {
    return sendJson(res, 200, { leaderboard: leaderboard.slice(0, 20) });
  }

  serveStatic(req, res, pathname);
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
  const code = String(url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const rawRole = String(url.searchParams.get('role') || 'analyst').toLowerCase();
  const role = ['analyst', 'hacker', 'gm'].includes(rawRole) ? rawRole : 'analyst';
  const name = String(url.searchParams.get('name') || 'Operativo').trim().slice(0, 24) || 'Operativo';

  if (!code) {
    ws.send(JSON.stringify({ type: 'ERROR', error: 'Código de sala inválido' }));
    ws.close(1008, 'Missing room code');
    return;
  }

  let room = rooms.get(code);
  if (!room) {
    ws.send(JSON.stringify({ type: 'ERROR', error: `La sala ${code} no existe o ha expirado` }));
    ws.close(1008, 'Room not found');
    return;
  }

  const client = {
    id: Math.random().toString(36).slice(2, 10),
    name,
    role,
    connectedAt: Date.now()
  };

  room.clients.set(ws, client);
  room.lastActiveAt = Date.now();
  logActivity(room, `${name} se unió como ${role.toUpperCase()}`);
  broadcastRoom(room);

  ws.on('message', (raw) => {
    room.lastActiveAt = Date.now();
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'PING') {
      ws.send(JSON.stringify({ type: 'PONG', ts: Date.now() }));
      return;
    }

    if (msg.type === 'SET_ROLE') {
      const nextRole = String(msg.role || '').toLowerCase();
      if (['analyst', 'hacker', 'gm'].includes(nextRole) && nextRole !== client.role) {
        client.role = nextRole;
        logActivity(room, `${client.name} cambió a ${nextRole.toUpperCase()}`);
        broadcastRoom(room);
      }
      return;
    }

    if (msg.type === 'ACTION' && msg.action && typeof msg.action.type === 'string') {
      const action = msg.action;
      if (!ROOM_SYNC_ACTIONS.has(action.type)) return;

      if (action.type === 'RESET_GAME' || action.type === 'RESTART_GAME') {
        room.state = generateDynamicState({
          baseState: initialState,
          theme: room.state.theme,
          difficulty: room.difficulty
        });
        room.createdAt = Date.now();
        room.finishedAt = null;
        room.recordedVictory = false;
        logActivity(room, `${client.name} reinició la partida con nuevos puzzles`);
        broadcastRoom(room);
        return;
      }

      const prevState = room.state;
      room.state = gameReducer(room.state, action);

      // Add concise human-readable activity logs for notable events
      if (!prevState.puzzles.terminal.solved && room.state.puzzles.terminal.solved) {
        logActivity(room, `🔓 ${client.name} desbloqueó el Terminal`);
      }
      if (!prevState.puzzles.energyMatrix.solved && room.state.puzzles.energyMatrix.solved) {
        logActivity(room, `⚡ ${client.name} restauró la Matriz de Energía`);
      }
      if (!prevState.puzzles.safeBox.solved && room.state.puzzles.safeBox.solved) {
        logActivity(room, `🔒 ${client.name} abrió la Caja Fuerte`);
      }
      if (action.type === 'SUBMIT_TERMINAL_CODE' && !room.state.puzzles.terminal.solved && room.state.puzzles.terminal.attempts > prevState.puzzles.terminal.attempts) {
        logActivity(room, `❌ Código incorrecto en Terminal (intento ${room.state.puzzles.terminal.attempts})`);
      }
      if (action.type === 'SET_THEME' && prevState.theme !== room.state.theme) {
        logActivity(room, `🎨 Tema cambiado a ${room.state.theme.toUpperCase()}`);
      }

      maybeRecordVictory(room);
      broadcastRoom(room);
    }
  });

  ws.on('close', () => {
    room.clients.delete(ws);
    room.lastActiveAt = Date.now();
    logActivity(room, `${client.name} salió de la sala`);
    if (room.clients.size > 0) {
      broadcastRoom(room);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`game.deft.work dynamic server listening on http://0.0.0.0:${PORT}`);
});
