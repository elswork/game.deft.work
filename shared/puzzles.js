/**
 * Procedural puzzle & room state generator shared between server and solo client.
 */

export const DIFFICULTY_PRESETS = {
  relaxed: { label: 'Relajado', timerSeconds: 180, matrixEdges: 3 },
  normal: { label: 'Normal', timerSeconds: 120, matrixEdges: 4 },
  hard: { label: 'Extremo', timerSeconds: 75, matrixEdges: 5 }
};

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateRoomCode(existing = new Set()) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += alphabet[randomInt(0, alphabet.length - 1)];
    }
    if (!existing.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

export function generateTerminalCode() {
  return String(randomInt(1000, 9999));
}

export function generateMatrixPath(edgeCount = 3) {
  // Generate a connected, loop-free path on the 4x4 node grid (indices 0..15)
  const visited = new Set([0]);
  const edges = [];
  let current = 0;

  while (edges.length < edgeCount) {
    const row = Math.floor(current / 4);
    const col = current % 4;
    const neighbors = [];
    if (row > 0) neighbors.push((row - 1) * 4 + col);
    if (row < 3) neighbors.push((row + 1) * 4 + col);
    if (col > 0) neighbors.push(row * 4 + (col - 1));
    if (col < 3) neighbors.push(row * 4 + (col + 1));

    const candidates = neighbors.filter((n) => !visited.has(n));
    if (candidates.length === 0) break;

    const next = candidates[randomInt(0, candidates.length - 1)];
    visited.add(next);
    edges.push([Math.min(current, next), Math.max(current, next)]);
    current = next;
  }

  return edges;
}

export function generateSafeCombination() {
  const nums = new Set();
  while (nums.size < 3) {
    nums.add(randomInt(10, 95));
  }
  return Array.from(nums).sort((a, b) => a - b);
}

export function generateTargetPitch() {
  // Musical-friendly frequencies in Hz, steps of 10Hz
  const options = [260, 290, 330, 350, 390, 440, 490, 520, 580, 660, 740];
  return options[randomInt(0, options.length - 1)];
}

export function describePitch(hz) {
  if (hz <= 275) return 'C4 (Do grave)';
  if (hz <= 310) return 'D4 (Re)';
  if (hz <= 340) return 'E4 (Mi)';
  if (hz <= 370) return 'F4 (Fa)';
  if (hz <= 415) return 'G4 (Sol)';
  if (hz <= 465) return 'A4 (La concierto)';
  if (hz <= 505) return 'B4 (Si)';
  if (hz <= 550) return 'C5 (Do agudo)';
  if (hz <= 620) return 'D5 (Re agudo)';
  if (hz <= 700) return 'E5 (Mi agudo)';
  return 'F#5 (Fa# agudo)';
}

export function generateDynamicState({
  baseState,
  theme = 'tech',
  difficulty = 'normal',
  role = 'analyst'
}) {
  const preset = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.normal;
  const terminalCode = generateTerminalCode();
  const matrixRequired = generateMatrixPath(preset.matrixEdges);
  const safeCombination = generateSafeCombination();
  const targetPitch = generateTargetPitch();

  // Slightly vary interior obstacle tiles while keeping border & hotspots clear
  const grid = baseState.map.grid.map((row, y) =>
    row.map((cell, x) => {
      if (cell >= 1 && (y === 0 || y === 9 || x === 0 || x === 9 || cell >= 2)) {
        return cell;
      }
      if ((x === 1 && y === 1) || (x === 2 && y === 1) || (x === 1 && y === 2)) {
        return 0;
      }
      return Math.random() < 0.08 ? 1 : 0;
    })
  );

  return {
    ...baseState,
    role: ['analyst', 'hacker', 'gm'].includes(role) ? role : 'analyst',
    theme: ['tech', 'magic', 'neutral'].includes(theme) ? theme : 'tech',
    difficulty: DIFFICULTY_PRESETS[difficulty] ? difficulty : 'normal',
    player: { ...baseState.player },
    inventory: [...baseState.inventory],
    puzzles: {
      terminal: {
        solved: false,
        attempts: 0,
        code: terminalCode,
        currentInput: ''
      },
      energyMatrix: {
        solved: false,
        connections: [],
        required: matrixRequired
      },
      safeBox: {
        solved: false,
        timerSeconds: preset.timerSeconds,
        targetPitch,
        currentPitch: 200,
        combination: safeCombination
      }
    },
    gmEvents: {
      alarmActive: false,
      fogActive: false,
      overloadActive: false,
      hintsSent: [],
      npcDialogue: ''
    },
    map: {
      ...baseState.map,
      grid,
      morphTimer: 30,
      morphCount: 0
    },
    gameStatus: 'playing',
    frustrationFlagged: false
  };
}
