import React, { createContext, useContext, useReducer, useState, useRef, useEffect, useCallback } from 'react';
import { soundEngine } from '../utils/soundEngine.js';
import { generateDynamicState } from '../../shared/puzzles.js';

export const initialState = {
  // Role & Aesthetic State
  role: 'analyst', // 'analyst' | 'hacker' | 'gm'
  theme: 'tech', // 'tech' | 'magic' | 'neutral'
  isFullscreen: false,

  // Player & World Exploration State
  player: {
    x: 1, // Tile grid X coordinate (0-indexed)
    y: 1, // Tile grid Y coordinate (0-indexed)
    room: 'Main Chamber' // Room / zone name
  },

  // Inventory Collection
  inventory: ['blueprint_alpha', 'frequency_pad'],

  // Interconnected Puzzle States
  puzzles: {
    terminal: {
      solved: false,
      attempts: 0,
      code: '7492',
      currentInput: ''
    },
    energyMatrix: {
      solved: false,
      connections: [],
      required: [[0, 1], [1, 2], [2, 3]]
    },
    safeBox: {
      solved: false,
      timerSeconds: 60,
      targetPitch: 440,
      currentPitch: 200,
      combination: [15, 42, 88]
    }
  },

  // GM Live Hazard & Event Injections
  gmEvents: {
    alarmActive: false,
    fogActive: false,
    overloadActive: false,
    hintsSent: [],
    npcDialogue: ''
  },

  // Map state grid
  map: {
    width: 10,
    height: 10,
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 0, 0, 0, 2, 0, 1], // (7,2) = Matrix hotspot (2)
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 3, 0, 0, 0, 0, 0, 1], // (3,5) = Terminal hotspot (3)
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 4, 1], // (8,8) = SafeBox hotspot (4)
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    ],
    morphTimer: 30,
    morphCount: 0
  },

  // Overall Match Status
  gameStatus: 'playing', // 'playing' | 'escaped' | 'failed'
  frustrationFlagged: false
};

export function checkHotspot(x, y) {
  if (x === 3 && y === 5) return 'terminal';
  if (x === 7 && y === 2) return 'energyMatrix';
  if (x === 8 && y === 8) return 'safeBox';
  return null;
}

export function isAllPuzzlesSolved(state) {
  return (
    state.puzzles.terminal.solved &&
    state.puzzles.energyMatrix.solved &&
    state.puzzles.safeBox.solved
  );
}

export function gameReducer(state, action) {
  switch (action.type) {
    case 'SET_ROLE': {
      if (!['analyst', 'hacker', 'gm'].includes(action.payload)) {
        return state;
      }
      return { ...state, role: action.payload };
    }

    case 'SET_THEME': {
      if (!['tech', 'magic', 'neutral'].includes(action.payload)) {
        return state;
      }
      return { ...state, theme: action.payload };
    }

    case 'SET_FULLSCREEN':
    case 'TOGGLE_FULLSCREEN':
      return { ...state, isFullscreen: action.payload !== undefined ? !!action.payload : !state.isFullscreen };

    case 'MOVE_PLAYER': {
      let newX = state.player.x;
      let newY = state.player.y;
      if (action.payload.dx !== undefined || action.payload.dy !== undefined) {
        const dx = action.payload.dx || 0;
        const dy = action.payload.dy || 0;
        if (isNaN(dx) || isNaN(dy)) return state;
        newX = state.player.x + dx;
        newY = state.player.y + dy;
      } else if (action.payload.x !== undefined && action.payload.y !== undefined) {
        if (isNaN(action.payload.x) || isNaN(action.payload.y)) return state;
        newX = action.payload.x;
        newY = action.payload.y;
      } else {
        return state;
      }

      if (state.map) {
        if (newX < 0 || newX >= state.map.width || newY < 0 || newY >= state.map.height) {
          return state;
        }
        if (state.map.grid && state.map.grid[newY] && state.map.grid[newY][newX] === 1) {
          return state; // Blocked by wall
        }
      }

      return {
        ...state,
        player: {
          ...state.player,
          x: newX,
          y: newY
        }
      };
    }

    case 'ADD_INVENTORY_ITEM':
      if (state.inventory.includes(action.payload)) return state;
      return { ...state, inventory: [...state.inventory, action.payload] };

    case 'REMOVE_INVENTORY_ITEM':
      return {
        ...state,
        inventory: state.inventory.filter((item) => item !== action.payload)
      };

    case 'UPDATE_TERMINAL_INPUT':
      return {
        ...state,
        puzzles: {
          ...state.puzzles,
          terminal: {
            ...state.puzzles.terminal,
            currentInput: action.payload
          }
        }
      };

    case 'CLEAR_TERMINAL_INPUT':
      return {
        ...state,
        puzzles: {
          ...state.puzzles,
          terminal: {
            ...state.puzzles.terminal,
            currentInput: ''
          }
        }
      };

    case 'SUBMIT_TERMINAL_CODE': {
      if (state.puzzles.terminal.solved) {
        // Already solved puzzle cannot be un-solved
        return state;
      }

      const rawInput = action.payload !== undefined && action.payload !== null
        ? String(action.payload)
        : (state.puzzles.terminal.currentInput || '');
      const trimmed = String(rawInput || '').trim();
      if (!trimmed) {
        return { ...state, lastError: 'Empty code' };
      }

      const cleanDigits = trimmed.replace(/\D/g, '').slice(0, 4);
      if (cleanDigits.length < 4) {
        return { ...state, lastError: 'Invalid digit length' };
      }

      if (cleanDigits === state.puzzles.terminal.code) {
        soundEngine.playSuccess();
        const allPuzzlesSolved = state.puzzles.energyMatrix.solved && state.puzzles.safeBox.solved;
        return {
          ...state,
          puzzles: {
            ...state.puzzles,
            terminal: { ...state.puzzles.terminal, solved: true }
          },
          gameStatus: allPuzzlesSolved ? 'escaped' : state.gameStatus
        };
      } else {
        soundEngine.playFailure();
        const nextAttempts = state.puzzles.terminal.attempts + 1;
        const frustration = nextAttempts >= 3;
        return {
          ...state,
          puzzles: {
            ...state.puzzles,
            terminal: { ...state.puzzles.terminal, attempts: nextAttempts }
          },
          frustrationFlagged: frustration
        };
      }
    }

    case 'TOGGLE_ENERGY_CONNECTION':
    case 'TOGGLE_MATRIX_CONNECTION': {
      let nodeA, nodeB;
      if (Array.isArray(action.payload)) {
        [nodeA, nodeB] = action.payload;
      } else if (action.payload && action.payload.nodeA !== undefined && action.payload.nodeB !== undefined) {
        nodeA = action.payload.nodeA;
        nodeB = action.payload.nodeB;
      } else {
        return state;
      }

      if (nodeA === undefined || nodeB === undefined) return state;
      if (nodeA === nodeB) return state; // Reject self-loop
      if (nodeA < 0 || nodeB < 0 || nodeA > 15 || nodeB > 15) return state; // Node bounds check for 4x4 grid (0..15)

      const pair = [Math.min(nodeA, nodeB), Math.max(nodeA, nodeB)];
      const existing = state.puzzles.energyMatrix.connections;
      const existingIndex = existing.findIndex(
        conn => conn[0] === pair[0] && conn[1] === pair[1]
      );

      const nextConnections = existingIndex >= 0
        ? existing.filter((_, i) => i !== existingIndex)
        : [...existing, pair];

      const required = state.puzzles.energyMatrix.required;
      const isSolved = required.every(([rA, rB]) =>
        nextConnections.some(
          ([cA, cB]) => (cA === rA && cB === rB) || (cA === rB && cB === rA)
        )
      );

      if (isSolved) {
        soundEngine.playSuccess();
      } else {
        soundEngine.playClick();
      }

      const allPuzzlesSolved =
        isSolved && state.puzzles.terminal.solved && state.puzzles.safeBox.solved;

      return {
        ...state,
        puzzles: {
          ...state.puzzles,
          energyMatrix: {
            ...state.puzzles.energyMatrix,
            connections: nextConnections,
            solved: state.puzzles.energyMatrix.solved || isSolved
          }
        },
        gameStatus: allPuzzlesSolved ? 'escaped' : state.gameStatus
      };
    }

    case 'UPDATE_SAFE_PITCH':
    case 'SET_SAFE_DIAL_PITCH': {
      let pitch = Number(action.payload);
      if (isNaN(pitch)) return state;
      if (pitch < 0) pitch = 1000 + (pitch % 1000);
      if (pitch > 1000) pitch = pitch % 1000;

      soundEngine.playPitchTone(pitch);
      return {
        ...state,
        puzzles: {
          ...state.puzzles,
          safeBox: {
            ...state.puzzles.safeBox,
            currentPitch: pitch
          }
        }
      };
    }

    case 'SUBMIT_SAFE_DIAL':
    case 'SUBMIT_SAFE_COMBINATION': {
      if (state.puzzles.safeBox.timerSeconds <= 0) {
        soundEngine.playFailure();
        return state;
      }

      if (state.puzzles.safeBox.solved) {
        // Already solved safe box cannot be un-solved
        return state;
      }

      const combo = action.payload;
      const pitchDiff = Math.abs(state.puzzles.safeBox.currentPitch - state.puzzles.safeBox.targetPitch);
      const isPitchMatched = pitchDiff <= 5; // tolerance window +-5Hz

      const isComboMatched = Array.isArray(combo) &&
        combo.length === state.puzzles.safeBox.combination.length &&
        combo.every((val, idx) => val === state.puzzles.safeBox.combination[idx]);

      if (isPitchMatched && isComboMatched) {
        soundEngine.playSuccess();
        const allPuzzlesSolved = state.puzzles.terminal.solved && state.puzzles.energyMatrix.solved;
        return {
          ...state,
          puzzles: {
            ...state.puzzles,
            safeBox: { ...state.puzzles.safeBox, solved: true }
          },
          gameStatus: allPuzzlesSolved ? 'escaped' : state.gameStatus
        };
      } else {
        soundEngine.playFailure();
        return state;
      }
    }

    case 'TICK_SAFE_TIMER': {
      if (state.puzzles.safeBox.solved) {
        // Timer freezes once safeBox is solved
        return state;
      }
      const nextTimer = Math.max(0, state.puzzles.safeBox.timerSeconds - 1);
      const isFailed = nextTimer === 0 && !state.puzzles.safeBox.solved;
      if (isFailed) {
        soundEngine.playFailure();
      }
      return {
        ...state,
        puzzles: {
          ...state.puzzles,
          safeBox: {
            ...state.puzzles.safeBox,
            timerSeconds: nextTimer
          }
        },
        gameStatus: isFailed ? 'failed' : state.gameStatus
      };
    }

    case 'TICK_MAP_REGEN': {
      const currentMap = state.map || { width: 10, height: 10, grid: [], morphTimer: 30, morphCount: 0 };
      const nextTimer = currentMap.morphTimer - 1;
      if (nextTimer <= 0) {
        const grid = currentMap.grid || [];
        const newGrid = grid.map((row) =>
          row.map((cell) => {
            if (cell >= 1) return cell;
            return Math.random() < 0.1 ? 1 : 0;
          })
        );
        if (newGrid[state.player.y] && newGrid[state.player.y][state.player.x] === 1) {
          newGrid[state.player.y][state.player.x] = 0;
        }
        return {
          ...state,
          map: {
            ...currentMap,
            grid: newGrid,
            morphTimer: 30,
            morphCount: (currentMap.morphCount || 0) + 1
          }
        };
      } else {
        return {
          ...state,
          map: { ...currentMap, morphTimer: nextTimer }
        };
      }
    }

    case 'TOGGLE_GM_ALARM': {
      const nextVal = action.payload !== undefined ? !!action.payload : !state.gmEvents.alarmActive;
      soundEngine.playAlarmSiren(nextVal);
      return {
        ...state,
        gmEvents: {
          ...state.gmEvents,
          alarmActive: nextVal
        }
      };
    }

    case 'TOGGLE_GM_FOG':
      return {
        ...state,
        gmEvents: {
          ...state.gmEvents,
          fogActive: action.payload !== undefined ? !!action.payload : !state.gmEvents.fogActive
        }
      };

    case 'TOGGLE_GM_OVERLOAD': {
      const nextVal = action.payload !== undefined ? !!action.payload : !state.gmEvents.overloadActive;
      if (nextVal) soundEngine.playOverloadGlitch();
      return {
        ...state,
        gmEvents: {
          ...state.gmEvents,
          overloadActive: nextVal
        }
      };
    }

    case 'TOGGLE_HAZARD':
    case 'TOGGLE_GM_EVENT': {
      let hazardKey;
      let forceVal;
      if (typeof action.payload === 'string') {
        hazardKey = action.payload;
      } else if (action.payload && typeof action.payload === 'object' && action.payload.hazard) {
        hazardKey = action.payload.hazard;
        forceVal = action.payload.value;
      } else {
        return state;
      }

      const keyMap = { alarm: 'alarmActive', fog: 'fogActive', overload: 'overloadActive' };
      const targetKey = keyMap[hazardKey];
      if (!targetKey) return state;

      const nextVal = forceVal !== undefined ? !!forceVal : !state.gmEvents[targetKey];
      if (hazardKey === 'alarm') {
        soundEngine.playAlarmSiren(nextVal);
      } else if (hazardKey === 'overload' && nextVal) {
        soundEngine.playOverloadGlitch();
      }
      return {
        ...state,
        gmEvents: {
          ...state.gmEvents,
          [targetKey]: nextVal
        }
      };
    }

    case 'CLEAR_HAZARDS': {
      if (state.gmEvents.alarmActive) {
        soundEngine.playAlarmSiren(false);
      }
      return {
        ...state,
        gmEvents: {
          ...state.gmEvents,
          alarmActive: false,
          fogActive: false,
          overloadActive: false
        }
      };
    }

    case 'SEND_HINT':
    case 'SEND_GM_HINT': {
      const rawText = typeof action.payload === 'string' ? action.payload : action.payload?.text;
      const hintText = String(rawText || '').trim();
      if (!hintText) return state;
      soundEngine.playBeep(600);
      const newHint = {
        id: 'hint_' + Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        text: hintText,
        type: (action.payload && typeof action.payload === 'object' && action.payload.type) || 'gm'
      };
      return {
        ...state,
        gmEvents: {
          ...state.gmEvents,
          hintsSent: [...state.gmEvents.hintsSent, newHint]
        }
      };
    }

    case 'BROADCAST_NPC':
    case 'BROADCAST_NPC_DIALOGUE':
    case 'SET_NPC_DIALOGUE': {
      let msg = '';
      let formatted = '';
      if (typeof action.payload === 'string') {
        msg = action.payload.trim();
        if (action.type === 'BROADCAST_NPC' && msg && !msg.includes(':')) {
          formatted = `AI Guide: ${msg}`;
        } else {
          formatted = msg;
        }
      } else if (action.payload && typeof action.payload === 'object') {
        const rawMsg = String(action.payload.message || '').trim();
        const speaker = action.payload.speaker || 'AI Guide';
        msg = rawMsg;
        if (rawMsg) {
          formatted = rawMsg.includes(':') ? rawMsg : `${speaker}: ${rawMsg}`;
        } else {
          formatted = '';
        }
      }

      if (msg) {
        soundEngine.playBeep(900);
      }

      return {
        ...state,
        gmEvents: {
          ...state.gmEvents,
          npcDialogue: formatted
        }
      };
    }

    case 'SYNC_STATE':
      return {
        ...action.payload,
        isFullscreen: state.isFullscreen
      };

    case 'SET_GAME_STATUS':
      return { ...state, gameStatus: action.payload };

    case 'RESET_GAME':
    case 'RESTART_GAME':
      return {
        ...initialState,
        theme: state.theme
      };

    default:
      return state;
  }
}

export const GameContext = createContext(null);

const LOCAL_ONLY_ACTIONS = new Set(['SET_FULLSCREEN', 'TOGGLE_FULLSCREEN', 'SYNC_STATE']);

export function GameProvider({ children }) {
  const [state, localDispatch] = useReducer(gameReducer, initialState);
  const [isInLobby, setIsInLobby] = useState(true);
  const [roomMeta, setRoomMeta] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('offline'); // 'offline' | 'connecting' | 'connected' | 'error'
  const [roomError, setRoomError] = useState('');
  const [playerName, setPlayerNameState] = useState(() => {
    try {
      return window.localStorage.getItem('game_deft_name') || '';
    } catch {
      return '';
    }
  });
  const wsRef = useRef(null);

  const setPlayerName = useCallback((name) => {
    const clean = String(name || '').slice(0, 24);
    setPlayerNameState(clean);
    try {
      window.localStorage.setItem('game_deft_name', clean);
    } catch {
      // ignore storage errors
    }
  }, []);

  const disconnectWs = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectionStatus('offline');
  }, []);

  const dispatch = useCallback((action) => {
    if (!action || typeof action.type !== 'string') return;
    const ws = wsRef.current;

    if (ws && ws.readyState === 1 && !LOCAL_ONLY_ACTIONS.has(action.type)) {
      if (action.type === 'SET_ROLE') {
        localDispatch(action);
        ws.send(JSON.stringify({ type: 'SET_ROLE', role: action.payload }));
        return;
      }
      ws.send(JSON.stringify({ type: 'ACTION', action }));
      return;
    }

    localDispatch(action);
  }, []);

  const joinRoom = useCallback(({ code, role = 'analyst', name }) => {
    const cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!cleanCode) {
      setRoomError('Introduce un código de sala válido.');
      return;
    }

    disconnectWs();
    setRoomError('');
    setConnectionStatus('connecting');

    const safeName = String(name || playerName || 'Operativo').trim().slice(0, 24) || 'Operativo';
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws?room=${encodeURIComponent(cleanCode)}&role=${encodeURIComponent(role)}&name=${encodeURIComponent(safeName)}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('connected');
      setIsInLobby(false);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('room', cleanCode);
      nextUrl.searchParams.set('role', role);
      window.history.replaceState({}, '', nextUrl.toString());
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'STATE' && msg.state) {
          localDispatch({ type: 'SYNC_STATE', payload: msg.state });
          setRoomMeta(msg.meta || null);
        } else if (msg.type === 'ERROR') {
          setRoomError(msg.error || 'Error de sala');
          setConnectionStatus('error');
          setIsInLobby(true);
        }
      } catch {
        // ignore malformed packets
      }
    };

    ws.onerror = () => {
      setRoomError('No se pudo conectar con la sala.');
      setConnectionStatus('error');
    };

    ws.onclose = (evt) => {
      if (wsRef.current === ws) {
        wsRef.current = null;
        if (evt.code === 1008) {
          setConnectionStatus('error');
          setIsInLobby(true);
        } else {
          setConnectionStatus('offline');
        }
      }
    };
  }, [disconnectWs, playerName]);

  const createRoom = useCallback(async ({ theme = 'tech', difficulty = 'normal', role = 'analyst', name }) => {
    setRoomError('');
    const safeName = String(name || playerName || 'Operativo').trim().slice(0, 24) || 'Operativo';
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, difficulty, name: safeName })
      });
      const data = await res.json();
      if (!res.ok || !data.roomCode) {
        setRoomError(data.error || 'Error creando sala');
        return null;
      }
      joinRoom({ code: data.roomCode, role, name: safeName });
      return data.roomCode;
    } catch {
      setRoomError('Servidor multijugador no disponible. Prueba el modo Solo.');
      return null;
    }
  }, [joinRoom, playerName]);

  const startSolo = useCallback(({ theme = 'tech', difficulty = 'normal', role = 'analyst' } = {}) => {
    disconnectWs();
    setRoomMeta(null);
    setRoomError('');
    const fresh = generateDynamicState({
      baseState: initialState,
      theme,
      difficulty,
      role
    });
    localDispatch({ type: 'SYNC_STATE', payload: fresh });
    setIsInLobby(false);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('room');
    nextUrl.searchParams.delete('role');
    window.history.replaceState({}, '', nextUrl.toString());
  }, [disconnectWs]);

  const leaveRoom = useCallback(() => {
    disconnectWs();
    setRoomMeta(null);
    setIsInLobby(true);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('room');
    nextUrl.searchParams.delete('role');
    window.history.replaceState({}, '', nextUrl.toString());
  }, [disconnectWs]);

  // Auto-join if URL has ?room=CODE
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomCode = params.get('room');
    const urlRole = params.get('role') || 'analyst';
    if (roomCode) {
      joinRoom({ code: roomCode, role: urlRole });
    }
    return () => disconnectWs();
  }, [joinRoom, disconnectWs]);

  const actions = {
    setRole: (role) => dispatch({ type: 'SET_ROLE', payload: role }),
    setTheme: (theme) => dispatch({ type: 'SET_THEME', payload: theme }),
    setFullscreen: (isFullscreen) => dispatch({ type: 'SET_FULLSCREEN', payload: isFullscreen }),
    movePlayer: (pos) => dispatch({ type: 'MOVE_PLAYER', payload: pos }),
    addInventoryItem: (item) => dispatch({ type: 'ADD_INVENTORY_ITEM', payload: item }),
    removeInventoryItem: (item) => dispatch({ type: 'REMOVE_INVENTORY_ITEM', payload: item }),
    updateTerminalInput: (val) => dispatch({ type: 'UPDATE_TERMINAL_INPUT', payload: val }),
    clearTerminalInput: () => dispatch({ type: 'CLEAR_TERMINAL_INPUT' }),
    submitTerminalCode: () => dispatch({ type: 'SUBMIT_TERMINAL_CODE' }),
    toggleEnergyConnection: (edge) => dispatch({ type: 'TOGGLE_ENERGY_CONNECTION', payload: edge }),
    updateSafePitch: (pitch) => dispatch({ type: 'UPDATE_SAFE_PITCH', payload: pitch }),
    submitSafeDial: (combo) => dispatch({ type: 'SUBMIT_SAFE_DIAL', payload: combo }),
    tickSafeTimer: () => dispatch({ type: 'TICK_SAFE_TIMER' }),
    toggleAlarm: (active) => dispatch({ type: 'TOGGLE_GM_ALARM', payload: active }),
    toggleFog: (active) => dispatch({ type: 'TOGGLE_GM_FOG', payload: active }),
    toggleOverload: (active) => dispatch({ type: 'TOGGLE_GM_OVERLOAD', payload: active }),
    toggleHazard: (hazard, value) => dispatch({ type: 'TOGGLE_HAZARD', payload: { hazard, value } }),
    clearHazards: () => dispatch({ type: 'CLEAR_HAZARDS' }),
    sendHint: (text, type = 'gm') => dispatch({ type: 'SEND_HINT', payload: { text, type } }),
    broadcastNpc: (message, speaker = 'AI Guide') => dispatch({ type: 'BROADCAST_NPC', payload: { message, speaker } }),
    setNpcDialogue: (msg) => dispatch({ type: 'SET_NPC_DIALOGUE', payload: msg }),
    setGameStatus: (status) => dispatch({ type: 'SET_GAME_STATUS', payload: status }),
    resetGame: () => {
      if (wsRef.current && wsRef.current.readyState === 1) {
        dispatch({ type: 'RESET_GAME' });
      } else {
        const fresh = generateDynamicState({
          baseState: initialState,
          theme: state.theme,
          difficulty: state.difficulty || 'normal',
          role: state.role
        });
        localDispatch({ type: 'SYNC_STATE', payload: fresh });
      }
    }
  };

  return React.createElement(
    GameContext.Provider,
    {
      value: {
        state,
        dispatch,
        actions,
        isInLobby,
        setIsInLobby,
        roomMeta,
        connectionStatus,
        roomError,
        setRoomError,
        playerName,
        setPlayerName,
        createRoom,
        joinRoom,
        startSolo,
        leaveRoom
      }
    },
    children
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
