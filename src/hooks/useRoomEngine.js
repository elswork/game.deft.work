import { useState, useEffect, useRef, useCallback } from 'react';

const TILE_SIZE = 64;
const COLS = 25;
const ROWS = 18;
const WORLD_WIDTH = COLS * TILE_SIZE; // 1600
const WORLD_HEIGHT = ROWS * TILE_SIZE; // 1152
const PLAYER_RADIUS = 20;
const SPEED = 240; // px / sec

const HOTSPOTS = [
  { id: 'terminal', type: 'terminal', title: 'Hack Terminal (4-Digit Keypad)', col: 4, row: 4, tileType: 2 },
  { id: 'energyMatrix', type: 'energyMatrix', title: 'Energy Matrix Node Core', col: 20, row: 4, tileType: 3 },
  { id: 'safeBox', type: 'safeBox', title: 'Safe Box Dial Vault', col: 12, row: 13, tileType: 4 }
];

function generateProceduralMap(playerPos = null) {
  const pCol = playerPos ? Math.floor(playerPos.x / TILE_SIZE) : 2;
  const pRow = playerPos ? Math.floor(playerPos.y / TILE_SIZE) : 2;

  const safePoints = [
    { c: 2, r: 2 },
    { c: pCol, r: pRow },
    ...HOTSPOTS.map(h => ({ c: h.col, r: h.row }))
  ];

  const safeTileSet = new Set();
  safePoints.forEach(({ c, r }) => {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        safeTileSet.add(`${r + dr},${c + dc}`);
      }
    }
  });

  for (let attempt = 0; attempt < 10; attempt++) {
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

    // 1. Perimeter Walls
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) {
          grid[r][c] = 1;
        }
      }
    }

    // 2. Place Hotspots
    HOTSPOTS.forEach(h => {
      grid[h.row][h.col] = h.tileType;
    });

    // Clear safe zones around spawn (2,2), player, and hotspots
    safePoints.forEach(({ c, r }) => {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr > 0 && nr < ROWS - 1 && nc > 0 && nc < COLS - 1) {
            grid[nr][nc] = 0;
          }
        }
      }
    });

    // 3. Random Obstacles (excluding safe zone tiles)
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (grid[r][c] === 0 && !safeTileSet.has(`${r},${c}`) && Math.random() < 0.22) {
          grid[r][c] = 1;
        }
      }
    }

    // Re-ensure hotspot tile types and player position
    HOTSPOTS.forEach(h => {
      grid[h.row][h.col] = h.tileType;
    });
    if (pRow > 0 && pRow < ROWS - 1 && pCol > 0 && pCol < COLS - 1) {
      grid[pRow][pCol] = 0;
    }

    // 4. BFS Path Validation
    if (validateMapPaths(grid)) {
      return grid;
    }
  }

  // Fallback map if all random attempts fail
  const fallback = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) fallback[r][c] = 1;
    }
  }
  HOTSPOTS.forEach(h => { fallback[h.row][h.col] = h.tileType; });
  if (pRow > 0 && pRow < ROWS - 1 && pCol > 0 && pCol < COLS - 1) {
    fallback[pRow][pCol] = 0;
  }
  return fallback;
}

function validateMapPaths(grid) {
  const isWalkable = (r, c) => {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
    return grid[r][c] !== 1;
  };

  const queue = [{ r: 2, c: 2 }];
  const visited = new Set(['2,2']);

  while (queue.length > 0) {
    const { r, c } = queue.shift();

    const neighbors = [
      { r: r - 1, c },
      { r: r + 1, c },
      { r, c: c - 1 },
      { r, c: c + 1 }
    ];

    for (const n of neighbors) {
      const key = `${n.r},${n.c}`;
      if (!visited.has(key) && isWalkable(n.r, n.c)) {
        visited.add(key);
        queue.push(n);
      }
    }
  }

  return HOTSPOTS.every(h => visited.has(`${h.row},${h.col}`));
}

function checkTileCollision(x, y, radius, grid) {
  const minCol = Math.floor((x - radius) / TILE_SIZE);
  const maxCol = Math.floor((x + radius) / TILE_SIZE);
  const minRow = Math.floor((y - radius) / TILE_SIZE);
  const maxRow = Math.floor((y + radius) / TILE_SIZE);

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
      if (grid[r][c] === 1) return true; // Wall obstacle
    }
  }
  return false;
}

export function useRoomEngine({
  onInteractPuzzle = () => {},
  onMapRegen = () => {}
} = {}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Player state in pixels
  const [playerPos, setPlayerPos] = useState({
    x: 2 * TILE_SIZE + TILE_SIZE / 2, // 160
    y: 2 * TILE_SIZE + TILE_SIZE / 2, // 160
    vx: 0,
    vy: 0,
    facing: 'down'
  });

  const [cameraOffset, setCameraOffset] = useState({ x: 0, y: 0 });
  const [tileMap, setTileMap] = useState(() => generateProceduralMap());
  const [regenTimerSeconds, setRegenTimerSeconds] = useState(30);
  const [nearbyHotSpot, setNearbyHotSpot] = useState(null);

  const keysPressed = useRef({});
  const touchVector = useRef({ x: 0, y: 0 });
  const playerRef = useRef(playerPos);
  const cameraRef = useRef(cameraOffset);
  const tileMapRef = useRef(tileMap);
  const regenTimerRef = useRef(30);

  useEffect(() => {
    playerRef.current = playerPos;
  }, [playerPos]);

  useEffect(() => {
    cameraRef.current = cameraOffset;
  }, [cameraOffset]);

  useEffect(() => {
    tileMapRef.current = tileMap;
  }, [tileMap]);

  // Force manual map regeneration
  const forceRegenMap = useCallback(() => {
    const currentP = playerRef.current;
    const newMap = generateProceduralMap(currentP);
    const pCol = Math.floor(currentP.x / TILE_SIZE);
    const pRow = Math.floor(currentP.y / TILE_SIZE);
    if (newMap[pRow] && newMap[pRow][pCol] === 1) {
      newMap[pRow][pCol] = 0;
    }
    setTileMap(newMap);
    setRegenTimerSeconds(30);
    regenTimerRef.current = 30;
    onMapRegen();
  }, [onMapRegen]);

  // Touch control callbacks
  const setTouchDirection = useCallback((vector) => {
    touchVector.current = vector;
  }, []);

  // Listen for window touch-direction events from Virtual D-Pad controls
  useEffect(() => {
    const handleTouchDirection = (e) => {
      if (e && e.detail) {
        touchVector.current = e.detail;
      }
    };
    window.addEventListener('touch-direction', handleTouchDirection);
    return () => window.removeEventListener('touch-direction', handleTouchDirection);
  }, []);

  const triggerTouchAction = useCallback(() => {
    if (nearbyHotSpot) {
      onInteractPuzzle(nearbyHotSpot.type);
    }
  }, [nearbyHotSpot, onInteractPuzzle]);

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysPressed.current[key] = true;
      }
      if (e.key.toLowerCase() === 'e') {
        if (nearbyHotSpot) {
          onInteractPuzzle(nearbyHotSpot.type);
        }
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysPressed.current[key] = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [nearbyHotSpot, onInteractPuzzle]);

  // 30s Auto-Regen Interval
  useEffect(() => {
    const timerInterval = setInterval(() => {
      setRegenTimerSeconds((prev) => {
        if (prev <= 1) {
          forceRegenMap();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [forceRegenMap]);

  // Main Game Loop (Physics & Lerp Camera)
  useEffect(() => {
    let animationFrameId;
    let lastTime = performance.now();

    const loop = (currentTime) => {
      const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.05);
      lastTime = currentTime;

      // 1. Calculate input vector
      let inputX = 0;
      let inputY = 0;

      if (keysPressed.current['w'] || keysPressed.current['arrowup']) inputY -= 1;
      if (keysPressed.current['s'] || keysPressed.current['arrowdown']) inputY += 1;
      if (keysPressed.current['a'] || keysPressed.current['arrowleft']) inputX -= 1;
      if (keysPressed.current['d'] || keysPressed.current['arrowright']) inputX += 1;

      // Combine with touch vector
      inputX += touchVector.current.x;
      inputY += touchVector.current.y;

      const len = Math.hypot(inputX, inputY);
      let vx = 0;
      let vy = 0;
      let facing = playerRef.current.facing;

      if (len > 0.1) {
        vx = (inputX / (len > 1 ? len : 1)) * SPEED;
        vy = (inputY / (len > 1 ? len : 1)) * SPEED;

        if (Math.abs(inputX) > Math.abs(inputY)) {
          facing = inputX > 0 ? 'right' : 'left';
        } else {
          facing = inputY > 0 ? 'down' : 'up';
        }
      }

      // 2. Physics & AABB Collision Movement
      const currP = playerRef.current;
      const nextX = currP.x + vx * deltaTime;
      const nextY = currP.y + vy * deltaTime;

      let finalX = currP.x;
      if (!checkTileCollision(nextX, currP.y, PLAYER_RADIUS, tileMapRef.current)) {
        finalX = nextX;
      }

      let finalY = currP.y;
      if (!checkTileCollision(finalX, nextY, PLAYER_RADIUS, tileMapRef.current)) {
        finalY = nextY;
      }

      const updatedPlayer = { x: finalX, y: finalY, vx, vy, facing };
      playerRef.current = updatedPlayer;
      setPlayerPos(updatedPlayer);

      // 3. Camera Lerp Tracking
      const container = containerRef.current;
      const viewportWidth = container ? container.clientWidth : 800;
      const viewportHeight = container ? container.clientHeight : 600;

      const targetCamX = Math.max(0, Math.min(finalX - viewportWidth / 2, WORLD_WIDTH - viewportWidth));
      const targetCamY = Math.max(0, Math.min(finalY - viewportHeight / 2, WORLD_HEIGHT - viewportHeight));

      const LERP = 0.1;
      const newCamX = cameraRef.current.x + (targetCamX - cameraRef.current.x) * LERP;
      const newCamY = cameraRef.current.y + (targetCamY - cameraRef.current.y) * LERP;

      const updatedCam = { x: newCamX, y: newCamY };
      cameraRef.current = updatedCam;
      setCameraOffset(updatedCam);

      // 4. Hotspot Proximity Check
      let foundHotspot = null;
      for (const h of HOTSPOTS) {
        const hCenterX = h.col * TILE_SIZE + TILE_SIZE / 2;
        const hCenterY = h.row * TILE_SIZE + TILE_SIZE / 2;
        const dist = Math.hypot(finalX - hCenterX, finalY - hCenterY);
        if (dist < 70) {
          foundHotspot = { ...h, x: hCenterX, y: hCenterY };
          break;
        }
      }
      setNearbyHotSpot(foundHotspot);

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return {
    canvasRef,
    containerRef,
    playerPos,
    cameraOffset,
    tileMap,
    mapSize: { cols: COLS, rows: ROWS, tileSize: TILE_SIZE, width: WORLD_WIDTH, height: WORLD_HEIGHT },
    regenTimerSeconds,
    nearbyHotSpot,
    setTouchDirection,
    triggerTouchAction,
    forceRegenMap
  };
}
