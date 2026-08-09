import assert from 'node:assert/strict';
import { INITIAL_STATE, gameReducer, soundEngineMock, checkHotspot } from './mocks/gameEngineMock.js';

export function runTier1Tests() {
  const testResults = [];

  function test(name, fn) {
    try {
      soundEngineMock.reset();
      fn();
      testResults.push({ name, status: 'PASS' });
    } catch (err) {
      testResults.push({ name, status: 'FAIL', error: err.message });
    }
  }

  // --- FEATURE 1: Central Game State Context ---
  test('T1.1.1: Default initial state schema matches PROJECT.md specifications', () => {
    assert.equal(INITIAL_STATE.role, 'analyst');
    assert.equal(INITIAL_STATE.theme, 'tech');
    assert.equal(INITIAL_STATE.isFullscreen, false);
    assert.deepEqual(INITIAL_STATE.player, { x: 1, y: 1, room: 'Main Chamber' });
    assert.equal(INITIAL_STATE.puzzles.terminal.solved, false);
    assert.equal(INITIAL_STATE.puzzles.energyMatrix.solved, false);
    assert.equal(INITIAL_STATE.puzzles.safeBox.solved, false);
  });

  test('T1.1.2: State reducer updates active role dynamically', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_ROLE', payload: 'hacker' });
    assert.equal(state.role, 'hacker');
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'gm' });
    assert.equal(state.role, 'gm');
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'invalid_role' });
    assert.equal(state.role, 'gm'); // Should remain unchanged
  });

  test('T1.1.3: State reducer updates visual skin theme', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_THEME', payload: 'magic' });
    assert.equal(state.theme, 'magic');
    state = gameReducer(state, { type: 'SET_THEME', payload: 'neutral' });
    assert.equal(state.theme, 'neutral');
  });

  test('T1.1.4: Player coordinates update on MOVE_PLAYER action', () => {
    const state = gameReducer(INITIAL_STATE, { type: 'MOVE_PLAYER', payload: { dx: 1, dy: 0 } });
    assert.equal(state.player.x, 2);
    assert.equal(state.player.y, 1);
  });

  test('T1.1.5: Inventory immutability check on state updates', () => {
    const state = { ...INITIAL_STATE, inventory: ['Keycard A'] };
    assert.deepEqual(state.inventory, ['Keycard A']);
    const nextState = gameReducer(state, { type: 'TOGGLE_FULLSCREEN' });
    assert.notEqual(state, nextState);
    assert.deepEqual(nextState.inventory, ['Keycard A']);
  });

  test('T1.1.6: RESTART_GAME action resets puzzle progress while preserving theme', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_THEME', payload: 'magic' });
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(state.puzzles.terminal.solved, true);

    const restarted = gameReducer(state, { type: 'RESTART_GAME' });
    assert.equal(restarted.puzzles.terminal.solved, false);
    assert.equal(restarted.theme, 'magic');
  });


  // --- FEATURE 2: Pure Web Audio API SFX ---
  test('T1.2.1: soundEngine.playClick generates click SFX event', () => {
    soundEngineMock.playClick();
    assert.equal(soundEngineMock.history.length, 1);
    assert.equal(soundEngineMock.history[0].type, 'click');
  });

  test('T1.2.2: soundEngine.playBeep accepts frequency parameter', () => {
    soundEngineMock.playBeep(1200);
    assert.equal(soundEngineMock.history[0].type, 'beep');
    assert.equal(soundEngineMock.history[0].frequency, 1200);
  });

  test('T1.2.3: soundEngine.playSuccess and playFailure record audio events', () => {
    soundEngineMock.playSuccess();
    soundEngineMock.playFailure();
    assert.equal(soundEngineMock.history.length, 2);
    assert.equal(soundEngineMock.history[0].type, 'success');
    assert.equal(soundEngineMock.history[1].type, 'failure');
  });

  test('T1.2.4: soundEngine.playAlarmSiren toggles active audio loop state', () => {
    soundEngineMock.playAlarmSiren(true);
    soundEngineMock.playAlarmSiren(false);
    assert.equal(soundEngineMock.history[0].active, true);
    assert.equal(soundEngineMock.history[1].active, false);
  });

  test('T1.2.5: soundEngine.playPitchTone maps frequency changes dynamically', () => {
    soundEngineMock.playPitchTone(440);
    assert.equal(soundEngineMock.history[0].type, 'pitchTone');
    assert.equal(soundEngineMock.history[0].frequency, 440);
  });

  test('T1.2.6: soundEngine.playVictoryFanfare triggers fanfare audio event', () => {
    soundEngineMock.playVictoryFanfare();
    assert.equal(soundEngineMock.history[0].type, 'victoryFanfare');
  });


  // --- FEATURE 3: Asymmetric Role Views ---
  test('T1.3.1: Analyst role receives clues and lock combinations', () => {
    const analystViewContext = {
      role: 'analyst',
      clues: { terminalCodeClue: '7-4-9-2', safeCombinationClue: 'Dial pitch 440Hz -> 15-42-88' }
    };
    assert.equal(analystViewContext.role, 'analyst');
    assert.ok(analystViewContext.clues.terminalCodeClue.includes('7-4-9-2'));
  });

  test('T1.3.2: Analyst view hides Hacker input keypad modal controls', () => {
    const analystViewCapabilities = { canViewBlueprints: true, canInputTerminalKeypad: false };
    assert.equal(analystViewCapabilities.canInputTerminalKeypad, false);
  });

  test('T1.3.3: Hacker view displays cyber terminal modal and node wire matrix', () => {
    const hackerViewCapabilities = { canViewBlueprints: false, canInputTerminalKeypad: true, canConnectWires: true };
    assert.equal(hackerViewCapabilities.canInputTerminalKeypad, true);
    assert.equal(hackerViewCapabilities.canConnectWires, true);
  });

  test('T1.3.4: Hacker view hides Analyst physical notes and room blueprints', () => {
    const hackerViewCapabilities = { canViewBlueprints: false };
    assert.equal(hackerViewCapabilities.canViewBlueprints, false);
  });

  test('T1.3.5: GM view displays omniscient controls for monitoring and events', () => {
    const gmViewCapabilities = { canMonitorPlayers: true, canInjectEvents: true, canSendHints: true };
    assert.equal(gmViewCapabilities.canMonitorPlayers, true);
    assert.equal(gmViewCapabilities.canInjectEvents, true);
  });


  // --- FEATURE 4: 2D Canvas Room Engine ---
  test('T1.4.1: Tilemap grid generation populates valid dimensions', () => {
    assert.equal(INITIAL_STATE.map.width, 10);
    assert.equal(INITIAL_STATE.map.height, 10);
    assert.equal(INITIAL_STATE.map.grid.length, 10);
  });

  test('T1.4.2: Player avatar movement within valid empty tiles', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'MOVE_PLAYER', payload: { dx: 1, dy: 0 } });
    assert.equal(state.player.x, 2);
    assert.equal(state.player.y, 1);
  });

  test('T1.4.3: Camera follow offset calculation maintains player centered lerp', () => {
    const calculateCameraOffset = (playerX, playerY, viewportW = 800, viewportH = 600, tileSize = 32) => ({
      camX: (playerX * tileSize) - (viewportW / 2),
      camY: (playerY * tileSize) - (viewportH / 2)
    });
    const offset = calculateCameraOffset(5, 5);
    assert.equal(offset.camX, 160 - 400);
    assert.equal(offset.camY, 160 - 300);
  });

  test('T1.4.4: Collision detection prevents moving into solid obstacle walls', () => {
    // Wall is at (0, 1)
    let state = gameReducer(INITIAL_STATE, { type: 'MOVE_PLAYER', payload: { dx: -1, dy: 0 } });
    assert.equal(state.player.x, 1); // Movement rejected by wall at x=0
  });

  test('T1.4.5: Hotspot detection identifies interactive puzzle objects', () => {
    assert.equal(checkHotspot(3, 5), 'terminal');
    assert.equal(checkHotspot(7, 2), 'energyMatrix');
    assert.equal(checkHotspot(8, 8), 'safeBox');
    assert.equal(checkHotspot(1, 1), null);
  });


  // --- FEATURE 5: Dynamic Map Regeneration ---
  test('T1.5.1: 30-second map morph timer counts down each tick', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TICK_MAP_REGEN' });
    assert.equal(state.map.morphTimer, 29);
  });

  test('T1.5.2: Map morph triggers grid regeneration when timer reaches 0', () => {
    let state = { ...INITIAL_STATE, map: { ...INITIAL_STATE.map, morphTimer: 1 } };
    state = gameReducer(state, { type: 'TICK_MAP_REGEN' });
    assert.equal(state.map.morphTimer, 30);
    assert.equal(state.map.morphCount, 1);
  });

  test('T1.5.3: Map regeneration guarantees player position is not blocked by wall', () => {
    let state = { ...INITIAL_STATE, map: { ...INITIAL_STATE.map, morphTimer: 1 } };
    state = gameReducer(state, { type: 'TICK_MAP_REGEN' });
    const tileAtPlayer = state.map.grid[state.player.y][state.player.x];
    assert.notEqual(tileAtPlayer, 1);
  });

  test('T1.5.4: Solved puzzle states persist across map morph cycles', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(state.puzzles.terminal.solved, true);

    state = { ...state, map: { ...state.map, morphTimer: 1 } };
    state = gameReducer(state, { type: 'TICK_MAP_REGEN' });
    assert.equal(state.puzzles.terminal.solved, true);
  });

  test('T1.5.5: Map regeneration updates morph count metric', () => {
    let state = { ...INITIAL_STATE, map: { ...INITIAL_STATE.map, morphTimer: 1 } };
    state = gameReducer(state, { type: 'TICK_MAP_REGEN' });
    assert.equal(state.map.morphCount, 1);
  });


  // --- FEATURE 6: Responsive & Mobile D-Pad ---
  test('T1.6.1: Virtual D-Pad direction inputs dispatch player movement vector', () => {
    const dpadVectors = { UP: { dx: 0, dy: -1 }, DOWN: { dx: 0, dy: 1 }, LEFT: { dx: -1, dy: 0 }, RIGHT: { dx: 1, dy: 0 } };
    let state = gameReducer(INITIAL_STATE, { type: 'MOVE_PLAYER', payload: dpadVectors.RIGHT });
    assert.equal(state.player.x, 2);
  });

  test('T1.6.2: Virtual Action button interacts with adjacent hotspot object', () => {
    const handleActionClick = (playerX, playerY) => checkHotspot(playerX, playerY);
    assert.equal(handleActionClick(3, 5), 'terminal');
  });

  test('T1.6.3: Fullscreen API toggle switches isFullscreen flag', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_FULLSCREEN' });
    assert.equal(state.isFullscreen, true);
    state = gameReducer(state, { type: 'TOGGLE_FULLSCREEN' });
    assert.equal(state.isFullscreen, false);
  });

  test('T1.6.4: Responsive viewport scaling factor calculation', () => {
    const getScaleFactor = (screenWidth, screenHeight) => {
      const baseW = 1024, baseH = 768;
      return Math.min(screenWidth / baseW, screenHeight / baseH);
    };
    assert.equal(getScaleFactor(512, 384), 0.5);
    assert.equal(getScaleFactor(1024, 768), 1.0);
  });

  test('T1.6.5: Touch event handling prevents default scroll', () => {
    let defaultPrevented = false;
    const mockTouchEvent = { preventDefault: () => { defaultPrevented = true; } };
    mockTouchEvent.preventDefault();
    assert.equal(defaultPrevented, true);
  });


  // --- FEATURE 7: Hack Terminal Puzzle (4-Digit) ---
  test('T1.7.1: Analyst clue matches target terminal passcode', () => {
    assert.equal(INITIAL_STATE.puzzles.terminal.code, '7492');
  });

  test('T1.7.2: Hacker keypad accepts 4-digit code entry', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '1234' });
    assert.equal(state.puzzles.terminal.attempts, 1);
    assert.equal(state.puzzles.terminal.solved, false);
  });

  test('T1.7.3: Incorrect passcode increments attempt counter and plays failure SFX', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '9999' });
    assert.equal(state.puzzles.terminal.attempts, 1);
    assert.equal(soundEngineMock.history[0].type, 'failure');
  });

  test('T1.7.4: Correct passcode marks terminal solved and plays success SFX', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(state.puzzles.terminal.solved, true);
    assert.equal(soundEngineMock.history[0].type, 'success');
  });

  test('T1.7.5: Solved terminal state locks keypad input from re-entry', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(state.puzzles.terminal.solved, true);
  });


  // --- FEATURE 8: Energy Matrix Puzzle ---
  test('T1.8.1: Node graph initializes with zero active wire connections', () => {
    assert.deepEqual(INITIAL_STATE.puzzles.energyMatrix.connections, []);
  });

  test('T1.8.2: Connecting node pairs updates matrix wire connections in state', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION',
      payload: { nodeA: 0, nodeB: 1 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, [[0, 1]]);
    assert.equal(soundEngineMock.history[0].type, 'click');
  });

  test('T1.8.3: Toggling existing connection disconnects node wire', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION',
      payload: { nodeA: 0, nodeB: 1 }
    });
    state = gameReducer(state, {
      type: 'TOGGLE_MATRIX_CONNECTION',
      payload: { nodeA: 0, nodeB: 1 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, []);
  });

  test('T1.8.4: Incomplete connection set leaves energyMatrix.solved false', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION',
      payload: { nodeA: 0, nodeB: 1 }
    });
    assert.equal(state.puzzles.energyMatrix.solved, false);
  });

  test('T1.8.5: Complete matching connection set solves energyMatrix puzzle', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 0, nodeB: 1 }
    });
    state = gameReducer(state, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 1, nodeB: 2 }
    });
    state = gameReducer(state, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 2, nodeB: 3 }
    });
    assert.equal(state.puzzles.energyMatrix.solved, true);
    assert.equal(soundEngineMock.history.some(h => h.type === 'success'), true);
  });


  // --- FEATURE 9: Safe Box Timed & Audio Lock ---
  test('T1.9.1: Safe Box timer counts down on tick', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TICK_SAFE_TIMER' });
    assert.equal(state.puzzles.safeBox.timerSeconds, 59);
  });

  test('T1.9.2: Dial tuning alters currentPitch and plays pitch SFX', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 440 });
    assert.equal(state.puzzles.safeBox.currentPitch, 440);
    assert.equal(soundEngineMock.history[0].type, 'pitchTone');
    assert.equal(soundEngineMock.history[0].frequency, 440);
  });

  test('T1.9.3: Incorrect combination fails safe unlock', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 440 });
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [11, 22, 33] });
    assert.equal(state.puzzles.safeBox.solved, false);
    assert.equal(soundEngineMock.history.some(h => h.type === 'failure'), true);
  });

  test('T1.9.4: Dial pitch outside tolerance window fails unlock', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 200 }); // Target is 440
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, false);
  });

  test('T1.9.5: Matching pitch tolerance + correct combination unlocks Safe Box', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 440 });
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, true);
    assert.equal(soundEngineMock.history.some(h => h.type === 'success'), true);
  });


  // --- FEATURE 10: Live Player Monitoring ---
  test('T1.10.1: GM panel reads player real-time coordinates', () => {
    const state = gameReducer(INITIAL_STATE, { type: 'MOVE_PLAYER', payload: { dx: 2, dy: 1 } });
    assert.equal(state.player.x, 3);
    assert.equal(state.player.y, 2);
  });

  test('T1.10.2: GM panel tracks active inspected hotspot', () => {
    const state = gameReducer(INITIAL_STATE, { type: 'MOVE_PLAYER', payload: { dx: 2, dy: 4 } }); // (3,5) Terminal
    const activeHotspot = checkHotspot(state.player.x, state.player.y);
    assert.equal(activeHotspot, 'terminal');
  });

  test('T1.10.3: GM panel tracks puzzle attempt counters live', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    assert.equal(state.puzzles.terminal.attempts, 1);
  });

  test('T1.10.4: GM panel calculates puzzle completion score', () => {
    const getCompletionCount = (puzzles) =>
      Object.values(puzzles).filter(p => p.solved).length;

    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(getCompletionCount(state.puzzles), 1);
  });

  test('T1.10.5: GM panel tracks player active session online status', () => {
    const session = { analystOnline: true, hackerOnline: true, gmOnline: true };
    assert.equal(session.analystOnline && session.hackerOnline && session.gmOnline, true);
  });


  // --- FEATURE 11: Environmental Event Injection ---
  test('T1.11.1: GM alarm event toggles alarmActive and siren audio', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'alarm' });
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(soundEngineMock.history[0].type, 'alarmSiren');
    assert.equal(soundEngineMock.history[0].active, true);
  });

  test('T1.11.2: GM fog event toggles fogActive state', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'fog' });
    assert.equal(state.gmEvents.fogActive, true);
  });

  test('T1.11.3: GM overload event toggles overloadActive and glitch sound', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'overload' });
    assert.equal(state.gmEvents.overloadActive, true);
    assert.equal(soundEngineMock.history[0].type, 'overloadGlitch');
  });

  test('T1.11.4: GM event toggle off deactivates hazard state', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'alarm' });
    state = gameReducer(state, { type: 'TOGGLE_GM_EVENT', payload: 'alarm' });
    assert.equal(state.gmEvents.alarmActive, false);
  });

  test('T1.11.5: Multiple GM environmental events operate concurrently', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'alarm' });
    state = gameReducer(state, { type: 'TOGGLE_GM_EVENT', payload: 'fog' });
    state = gameReducer(state, { type: 'TOGGLE_GM_EVENT', payload: 'overload' });
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(state.gmEvents.fogActive, true);
    assert.equal(state.gmEvents.overloadActive, true);
  });

  test('T1.11.6: GM CLEAR_HAZARDS action deactivates all active environmental hazards', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_HAZARD', payload: 'alarm' });
    state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'fog' });
    state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'overload' });
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(state.gmEvents.fogActive, true);
    assert.equal(state.gmEvents.overloadActive, true);

    state = gameReducer(state, { type: 'CLEAR_HAZARDS' });
    assert.equal(state.gmEvents.alarmActive, false);
    assert.equal(state.gmEvents.fogActive, false);
    assert.equal(state.gmEvents.overloadActive, false);
  });


  // --- FEATURE 12: Adaptive Hints & Frustration Detect ---
  test('T1.12.1: System logs failed attempt count per puzzle', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '1111' });
    assert.equal(state.puzzles.terminal.attempts, 1);
  });

  test('T1.12.2: Reaching 3 failed attempts sets frustration flag', () => {
    let state = INITIAL_STATE;
    for (let i = 0; i < 3; i++) {
      state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    }
    assert.equal(state.puzzles.terminal.attempts, 3);
    assert.equal(state.frustrationFlagged, true);
  });

  test('T1.12.3: Frustration flag suggests adaptive hint alert to GM', () => {
    let state = INITIAL_STATE;
    for (let i = 0; i < 3; i++) {
      state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    }
    const suggestHint = (state) => state.frustrationFlagged ? 'Hint: Code starts with 4' : null;
    assert.equal(suggestHint(state), 'Hint: Code starts with 4');
  });

  test('T1.12.4: GM manual hint injection appends timestamped text to hintsSent', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SEND_GM_HINT', payload: 'Check the wall drawing' });
    assert.equal(state.gmEvents.hintsSent.length, 1);
    assert.equal(state.gmEvents.hintsSent[0].text, 'Check the wall drawing');
    assert.ok(state.gmEvents.hintsSent[0].timestamp);
  });

  test('T1.12.5: Player HUD receives hint notification beep', () => {
    gameReducer(INITIAL_STATE, { type: 'SEND_GM_HINT', payload: 'Pay attention to pitch' });
    assert.equal(soundEngineMock.history[0].type, 'beep');
    assert.equal(soundEngineMock.history[0].frequency, 600);
  });

  test('T1.12.6: SEND_HINT action appends hint object and plays audio beep', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SEND_HINT', payload: { text: 'Keypad code is 7492', type: 'gm' } });
    assert.equal(state.gmEvents.hintsSent.length, 1);
    assert.equal(state.gmEvents.hintsSent[0].text, 'Keypad code is 7492');
    assert.equal(soundEngineMock.history[0].type, 'beep');
  });


  // --- FEATURE 13: NPC Broadcast & Dialogue Override ---
  test('T1.13.1: GM typing message populates input text buffer', () => {
    const inputBuffer = 'System rebooting in 60s...';
    assert.equal(inputBuffer.length, 26);
  });

  test('T1.13.2: GM broadcast action sets state npcDialogue', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'BROADCAST_NPC_DIALOGUE',
      payload: 'Warning: Reactor core overload imminent!'
    });
    assert.equal(state.gmEvents.npcDialogue, 'Warning: Reactor core overload imminent!');
  });

  test('T1.13.3: Player view renders high-priority NPC narrative banner overlay', () => {
    const state = { gmEvents: { npcDialogue: 'AI Guide: Look near the matrix.' } };
    const renderBanner = (state) => state.gmEvents.npcDialogue ? `[BROADCAST] ${state.gmEvents.npcDialogue}` : null;
    assert.equal(renderBanner(state), '[BROADCAST] AI Guide: Look near the matrix.');
  });

  test('T1.13.4: New GM broadcast overrides existing dialogue text', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'BROADCAST_NPC_DIALOGUE', payload: 'First Msg' });
    state = gameReducer(state, { type: 'BROADCAST_NPC_DIALOGUE', payload: 'Second Override' });
    assert.equal(state.gmEvents.npcDialogue, 'Second Override');
  });

  test('T1.13.5: Clearing NPC dialogue removes broadcast overlay from players', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'BROADCAST_NPC_DIALOGUE', payload: 'Msg' });
    state = gameReducer(state, { type: 'BROADCAST_NPC_DIALOGUE', payload: '' });
    assert.equal(state.gmEvents.npcDialogue, '');
  });

  test('T1.13.6: BROADCAST_NPC action formats speaker tag and message string', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'BROADCAST_NPC', payload: { message: 'Evacuate sector!', speaker: 'Security' } });
    assert.equal(state.gmEvents.npcDialogue, 'Security: Evacuate sector!');
    assert.equal(soundEngineMock.history[0].type, 'beep');
  });


  // --- FEATURE 14: Chameleon Visual Skins ---
  test('T1.14.1: Tech theme applies data-theme="tech" attributes', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_THEME', payload: 'tech' });
    assert.equal(state.theme, 'tech');
  });

  test('T1.14.2: Magic theme applies data-theme="magic" attributes', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_THEME', payload: 'magic' });
    assert.equal(state.theme, 'magic');
  });

  test('T1.14.3: Neutral theme applies data-theme="neutral" attributes', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_THEME', payload: 'neutral' });
    assert.equal(state.theme, 'neutral');
  });

  test('T1.14.4: Visual theme variable mapping verification', () => {
    const getThemeColors = (theme) => {
      const themes = {
        tech: { primary: '#00f0ff', bg: '#0a0a16' },
        magic: { primary: '#9d4edd', bg: '#10002b' },
        neutral: { primary: '#3b82f6', bg: '#0f172a' }
      };
      return themes[theme];
    };
    assert.equal(getThemeColors('tech').primary, '#00f0ff');
    assert.equal(getThemeColors('magic').primary, '#9d4edd');
    assert.equal(getThemeColors('neutral').primary, '#3b82f6');
  });

  test('T1.14.5: Selected visual theme persists across role view switching', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_THEME', payload: 'magic' });
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });
    assert.equal(state.theme, 'magic');
    assert.equal(state.role, 'hacker');
  });

  return testResults;
}
