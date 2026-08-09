import assert from 'node:assert/strict';
import { INITIAL_STATE, gameReducer, soundEngineMock, checkHotspot } from './mocks/gameEngineMock.js';

export function runTier2Tests() {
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

  // --- KEYPAD BOUNDARIES & CORNER CASES ---
  test('T2.1: Keypad empty input submission is rejected gracefully without attempt penalty', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '' });
    assert.equal(state.puzzles.terminal.attempts, 0);
    assert.equal(state.lastError, 'Empty code');
  });

  test('T2.2: Keypad whitespace-only input submission is rejected without penalty', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '   ' });
    assert.equal(state.puzzles.terminal.attempts, 0);
    assert.equal(state.lastError, 'Empty code');
  });

  test('T2.3: Keypad non-numeric characters entry is stripped before code validation', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '7a4b9c2d' });
    assert.equal(state.puzzles.terminal.solved, true); // Stripped to '7492' which matches!
  });

  test('T2.4: Keypad overflow digits (>4 digits) are truncated to 4 digits maximum', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492999' });
    assert.equal(state.puzzles.terminal.solved, true); // Truncated to '7492'
  });

  test('T2.5: Keypad short input (<4 digits) is rejected without state corruption', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '47' });
    assert.equal(state.puzzles.terminal.attempts, 0);
    assert.equal(state.lastError, 'Invalid digit length');
  });

  test('T2.6: Keypad null or undefined payload handled without crashing', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: null });
    assert.equal(state.puzzles.terminal.attempts, 0);
    assert.equal(state.lastError, 'Empty code');
  });


  // --- ENERGY MATRIX BOUNDARIES & CORNER CASES ---
  test('T2.7: Energy matrix self-loop connection (connecting node to itself) is rejected', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 2, nodeB: 2 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, []);
  });

  test('T2.8: Energy matrix node index out of bounds is ignored gracefully', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: -1, nodeB: 5 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, []);
    state = gameReducer(state, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 1, nodeB: 99 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, []);
  });

  test('T2.9: Energy matrix reverse node index order ([1,0] vs [0,1]) normalizes pair index', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 1, nodeB: 0 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, [[0, 1]]);
  });

  test('T2.10: Energy matrix toggling connection twice returns wire state to disconnected', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 0, nodeB: 1 }
    });
    assert.equal(state.puzzles.energyMatrix.connections.length, 1);
    state = gameReducer(state, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 1, nodeB: 0 }
    });
    assert.equal(state.puzzles.energyMatrix.connections.length, 0);
  });

  test('T2.11: Energy matrix connection with missing payload properties handles safely', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_MATRIX_CONNECTION', payload: {} });
    assert.deepEqual(state.puzzles.energyMatrix.connections, []);
  });


  // --- SAFE BOX TIMER & AUDIO PITCH BOUNDARIES ---
  test('T2.12: Safe box dial pitch wrap-around past 1000 wraps to pitch % 1000', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 1250 });
    assert.equal(state.puzzles.safeBox.currentPitch, 250);
  });

  test('T2.13: Safe box dial pitch negative wrap-around (-100) wraps to 900', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: -100 });
    assert.equal(state.puzzles.safeBox.currentPitch, 900);
  });

  test('T2.14: Safe box pitch matching at exact tolerance edge (+-5Hz window) succeeds', () => {
    // Target is 440. Current pitch set to 435 (diff = 5Hz). Should succeed!
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 435 });
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, true);
  });

  test('T2.15: Safe box pitch matching 1Hz outside tolerance edge (434Hz) fails', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 434 });
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, false);
  });

  test('T2.16: Safe box timer expiration (0 seconds remaining) prevents unlock', () => {
    let state = {
      ...INITIAL_STATE,
      puzzles: {
        ...INITIAL_STATE.puzzles,
        safeBox: { ...INITIAL_STATE.puzzles.safeBox, timerSeconds: 0, currentPitch: 440 }
      }
    };
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, false);
    assert.equal(soundEngineMock.history.some(h => h.type === 'failure'), true);
  });

  test('T2.17: Safe box timer cannot tick below 0 seconds', () => {
    let state = {
      ...INITIAL_STATE,
      puzzles: {
        ...INITIAL_STATE.puzzles,
        safeBox: { ...INITIAL_STATE.puzzles.safeBox, timerSeconds: 0 }
      }
    };
    state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
    assert.equal(state.puzzles.safeBox.timerSeconds, 0);
  });


  // --- MOBILE VIEWPORT & MAP BOUNDARIES ---
  test('T2.18: Player movement clamped at top-left map boundary (0,0)', () => {
    let state = { ...INITIAL_STATE, player: { x: 0, y: 0, room: 'Main Chamber' } };
    state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: -1, dy: 0 } });
    assert.equal(state.player.x, 0);
    state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: 0, dy: -1 } });
    assert.equal(state.player.y, 0);
  });

  test('T2.19: Player movement clamped at bottom-right map boundary (9,9)', () => {
    let state = { ...INITIAL_STATE, player: { x: 9, y: 9, room: 'Main Chamber' } };
    state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: 1, dy: 0 } });
    assert.equal(state.player.x, 9);
    state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: 0, dy: 1 } });
    assert.equal(state.player.y, 9);
  });

  test('T2.20: Extreme mobile viewport aspect ratio calculation does not yield NaN or zero', () => {
    const getMobileScale = (w, h) => {
      const scale = Math.min(w / 320, h / 480);
      return isNaN(scale) || scale <= 0 ? 1.0 : scale;
    };
    assert.equal(getMobileScale(320, 480), 1.0);
    assert.equal(getMobileScale(0, 0), 1.0);
  });


  // --- GM CONTROLS & EVENT INJECTION BOUNDARIES ---
  test('T2.21: GM empty hint string is ignored without adding to hintsSent', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SEND_GM_HINT', payload: '   ' });
    assert.equal(state.gmEvents.hintsSent.length, 0);
  });

  test('T2.22: GM toggling invalid event name has no side effects', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'unknown_event' });
    assert.deepEqual(state.gmEvents, INITIAL_STATE.gmEvents);
  });

  // --- ADDITIONAL M2 EMPIRICAL STRESS TESTS ---
  test('T2.23: Safe box countdown timer freezes when safe box is solved', () => {
    let state = {
      ...INITIAL_STATE,
      puzzles: {
        ...INITIAL_STATE.puzzles,
        safeBox: { ...INITIAL_STATE.puzzles.safeBox, timerSeconds: 45, solved: true }
      }
    };
    state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
    assert.equal(state.puzzles.safeBox.timerSeconds, 45); // Timer stays frozen at 45
  });

  test('T2.24: Safe box timer reaching 0 sets game status to failed and blocks unlock', () => {
    let state = {
      ...INITIAL_STATE,
      puzzles: {
        ...INITIAL_STATE.puzzles,
        safeBox: { ...INITIAL_STATE.puzzles.safeBox, timerSeconds: 1, currentPitch: 440 }
      }
    };
    state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
    assert.equal(state.puzzles.safeBox.timerSeconds, 0);
    assert.equal(state.gameStatus, 'failed');

    // Attempting submit after failure must remain unsolved
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, false);
  });

  test('T2.25: HackTerminal solved state is immutable against incorrect code submissions', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(state.puzzles.terminal.solved, true);
    const attempts = state.puzzles.terminal.attempts;

    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    assert.equal(state.puzzles.terminal.solved, true);
    assert.equal(state.puzzles.terminal.attempts, attempts);
  });

  test('T2.26: EnergyMatrix node index 15 is valid within 4x4 grid bounds while node 16 is rejected', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 0, nodeB: 15 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, [[0, 15]]);

    state = gameReducer(state, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 0, nodeB: 16 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, [[0, 15]]); // unchanged
  });

  test('T2.27: EnergyMatrix solved state persists through map morph cycles', () => {
    let state = {
      ...INITIAL_STATE,
      puzzles: {
        ...INITIAL_STATE.puzzles,
        energyMatrix: { ...INITIAL_STATE.puzzles.energyMatrix, solved: true }
      }
    };
    for (let i = 0; i < 30; i++) {
      state = gameReducer(state, { type: 'TICK_MAP_REGEN' });
    }
    assert.equal(state.puzzles.energyMatrix.solved, true);
  });

  test('T2.28: Safe box pitch out-of-tolerance upper boundary (446Hz) fails unlock', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SET_SAFE_DIAL_PITCH', payload: 446 });
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, false);
  });

  // --- M3 EMPIRICAL CHALLENGER STRESS TESTS ---
  test('T2.29: Concurrent hazard toggles (Alarm + Fog + Overload) activate all hazard flags in state', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_HAZARD', payload: 'alarm' });
    state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'fog' });
    state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'overload' });
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(state.gmEvents.fogActive, true);
    assert.equal(state.gmEvents.overloadActive, true);
  });

  test('T2.30: GM CLEAR_HAZARDS deactivates all active hazards and stops alarm siren audio', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_HAZARD', payload: 'alarm' });
    state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'fog' });
    state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'overload' });
    assert.equal(state.gmEvents.alarmActive, true);

    state = gameReducer(state, { type: 'CLEAR_HAZARDS' });
    assert.equal(state.gmEvents.alarmActive, false);
    assert.equal(state.gmEvents.fogActive, false);
    assert.equal(state.gmEvents.overloadActive, false);
    assert.equal(soundEngineMock.history.some(h => h.type === 'alarmSiren' && h.active === false), true);
  });

  test('T2.31: Rapid hint injection appends 50 hint objects to hintsSent history with audio beeps', () => {
    let state = INITIAL_STATE;
    for (let i = 1; i <= 50; i++) {
      state = gameReducer(state, { type: 'SEND_HINT', payload: `Hint #${i}` });
    }
    assert.equal(state.gmEvents.hintsSent.length, 50);
    assert.equal(state.gmEvents.hintsSent[49].text, 'Hint #50');
    assert.equal(soundEngineMock.history.filter(h => h.type === 'beep' && h.frequency === 600).length, 50);
  });

  test('T2.32: Empty and whitespace hint/NPC text inputs are rejected without mutating state', () => {
    let state = gameReducer(INITIAL_STATE, { type: 'SEND_HINT', payload: '' });
    state = gameReducer(state, { type: 'SEND_HINT', payload: '   ' });
    assert.equal(state.gmEvents.hintsSent.length, 0);

    state = gameReducer(state, { type: 'BROADCAST_NPC', payload: { message: 'Alert!', speaker: 'Security' } });
    assert.equal(state.gmEvents.npcDialogue, 'Security: Alert!');
    state = gameReducer(state, { type: 'BROADCAST_NPC', payload: '' });
    assert.equal(state.gmEvents.npcDialogue, '');
  });

  test('T2.33: Frustration flag transitions true when terminal attempts reach >= 3', () => {
    let state = INITIAL_STATE;
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    assert.equal(state.frustrationFlagged, false);
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '1111' });
    assert.equal(state.frustrationFlagged, false);
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '2222' });
    assert.equal(state.puzzles.terminal.attempts, 3);
    assert.equal(state.frustrationFlagged, true);
  });

  test('T2.34: Solving terminal puzzle after frustration flag succeeds and marks terminal solved', () => {
    let state = INITIAL_STATE;
    for (let i = 0; i < 3; i++) {
      state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    }
    assert.equal(state.frustrationFlagged, true);
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(state.puzzles.terminal.solved, true);
  });

  test('T2.35: NPC broadcast formats speaker tag prefix automatically (Security: Evacuate sector!)', () => {
    let state = gameReducer(INITIAL_STATE, {
      type: 'BROADCAST_NPC',
      payload: { message: 'Evacuate sector!', speaker: 'Security' }
    });
    assert.equal(state.gmEvents.npcDialogue, 'Security: Evacuate sector!');
    assert.equal(soundEngineMock.history.some(h => h.type === 'beep' && h.frequency === 900), true);
  });

  test('T2.36: checkHotspot correctly resolves grid coordinates to room hotspot names', () => {
    assert.equal(checkHotspot(3, 5), 'terminal');
    assert.equal(checkHotspot(7, 2), 'energyMatrix');
    assert.equal(checkHotspot(8, 8), 'safeBox');
    assert.equal(checkHotspot(0, 0), null);
  });

  return testResults;
}


