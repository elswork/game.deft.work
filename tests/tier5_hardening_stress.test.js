import assert from 'node:assert/strict';
import { gameReducer, initialState, checkHotspot, isAllPuzzlesSolved } from '../src/context/GameContext.js';
import { soundEngine } from '../src/utils/soundEngine.js';

export function runTier5Tests() {
  const testResults = [];

  function test(name, fn) {
    try {
      fn();
      testResults.push({ name, status: 'PASS' });
    } catch (err) {
      testResults.push({ name, status: 'FAIL', error: err.message });
    }
  }

  // ----------------------------------------------------
  // TIER 5.1: STATE REDUCER IMMUTABILITY & CONCURRENCY
  // ----------------------------------------------------
  test('T5.1.1: State Reducer preserves immutability during rapid state mutations', () => {
    let state = { ...initialState };
    const originalStateRef = state;

    state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });
    state = gameReducer(state, { type: 'SET_THEME', payload: 'magic' });
    state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '1234' });

    assert.equal(originalStateRef.role, 'analyst', 'Original state object must remain unmutated');
    assert.equal(state.role, 'hacker', 'New state object reflects role update');
    assert.equal(state.theme, 'magic', 'New state object reflects theme update');
  });

  test('T5.1.2: Invalid Role or Theme dispatches do not mutate state', () => {
    let state = { ...initialState };
    const prevRole = state.role;
    const prevTheme = state.theme;

    state = gameReducer(state, { type: 'SET_ROLE', payload: 'superadmin' });
    state = gameReducer(state, { type: 'SET_THEME', payload: 'neon_cyber_invalid' });

    assert.equal(state.role, prevRole, 'Invalid role payload must be ignored');
    assert.equal(state.theme, prevTheme, 'Invalid theme payload must be ignored');
  });

  test('T5.1.3: Player movement wall collision and map bounds enforcement', () => {
    let state = { ...initialState };
    assert.equal(state.player.x, 1);
    assert.equal(state.player.y, 1);

    // Attempt to move dx: -1 into perimeter wall (0, 1) which has grid value 1
    const blockedLeft = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: -1, dy: 0 } });
    assert.equal(blockedLeft.player.x, 1, 'X coordinate stays 1 because (0,1) is perimeter wall');

    // Attempt to move out-of-bounds coordinate (10, 5) beyond map width (10)
    const clampedRight = gameReducer(state, { type: 'MOVE_PLAYER', payload: { x: 10, y: 5 } });
    assert.equal(clampedRight.player.x, 1, 'Movement beyond map width rejected');
  });

  // ----------------------------------------------------
  // TIER 5.2: PUZZLE EDGE CASES & ATTACK SCENARIOS
  // ----------------------------------------------------
  test('T5.2.1: HackTerminal ignores input modifications after puzzle is solved', () => {
    let state = { ...initialState };

    state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '7492' });
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE' });
    assert.equal(state.puzzles.terminal.solved, true, 'Terminal solved');

    const stateAfterSub = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    assert.equal(stateAfterSub.puzzles.terminal.solved, true, 'Terminal remains solved');
    assert.equal(stateAfterSub.puzzles.terminal.code, '7492', 'Code unchanged');
  });

  test('T5.2.2: EnergyMatrix edge normalization and double-toggle disconnect', () => {
    let state = { ...initialState };

    state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 0] });
    assert.equal(state.puzzles.energyMatrix.connections.length, 1);
    assert.deepEqual(state.puzzles.energyMatrix.connections[0], [0, 1]);

    state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
    assert.equal(state.puzzles.energyMatrix.connections.length, 0, 'Wire disconnected on double toggle');
  });

  test('T5.2.3: SafeBox pitch modulo wrapping for extreme negative/positive inputs', () => {
    let state = { ...initialState };

    state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: -200 });
    assert.equal(state.puzzles.safeBox.currentPitch, 800);

    state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 1250 });
    assert.equal(state.puzzles.safeBox.currentPitch, 250);
  });

  test('T5.2.4: SafeBox lock enforcement when timer reaches 0', () => {
    let state = { ...initialState, puzzles: { ...initialState.puzzles, safeBox: { ...initialState.puzzles.safeBox, timerSeconds: 1 } } };

    state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
    assert.equal(state.puzzles.safeBox.timerSeconds, 0);
    assert.equal(state.gameStatus, 'failed', 'Game status becomes failed on safe box timeout');

    state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
    const submitAttempt = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
    assert.equal(submitAttempt.puzzles.safeBox.solved, false, 'Unlock rejected when timer is 0');
  });

  // ----------------------------------------------------
  // TIER 5.3: GM HAZARDS & BROADCAST SYSTEM
  // ----------------------------------------------------
  test('T5.3.1: GM CLEAR_HAZARDS resets all active environmental hazards concurrently', () => {
    let state = { ...initialState };

    state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: true });
    state = gameReducer(state, { type: 'TOGGLE_GM_FOG', payload: true });
    state = gameReducer(state, { type: 'TOGGLE_GM_OVERLOAD', payload: true });

    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(state.gmEvents.fogActive, true);
    assert.equal(state.gmEvents.overloadActive, true);

    state = gameReducer(state, { type: 'CLEAR_HAZARDS' });
    assert.equal(state.gmEvents.alarmActive, false);
    assert.equal(state.gmEvents.fogActive, false);
    assert.equal(state.gmEvents.overloadActive, false);
  });

  test('T5.3.2: NPC Broadcast formats speaker prefix automatically', () => {
    let state = { ...initialState };

    state = gameReducer(state, { type: 'BROADCAST_NPC', payload: { message: 'Sector clearance required!', speaker: 'Security' } });
    assert.equal(state.gmEvents.npcDialogue, 'Security: Sector clearance required!');
  });

  test('T5.3.3: Adaptive Frustration Detection triggers after 3 failed terminal attempts', () => {
    let state = { ...initialState };

    assert.equal(state.frustrationFlagged, false);

    for (let i = 0; i < 3; i++) {
      state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '0000' });
      state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE' });
    }

    assert.equal(state.puzzles.terminal.attempts, 3);
    assert.equal(state.frustrationFlagged, true, 'Frustration flag set to true after 3 failures');
  });

  // ----------------------------------------------------
  // TIER 5.4: SOUND ENGINE & WEB AUDIO SAFETY
  // ----------------------------------------------------
  test('T5.4.1: Sound Engine handles all SFX triggers without error in headless environment', () => {
    assert.doesNotThrow(() => {
      soundEngine.playClick();
      soundEngine.playBeep(440);
      soundEngine.playSuccess();
      soundEngine.playFailure();
      soundEngine.playAlarmSiren(true);
      soundEngine.playAlarmSiren(false);
      soundEngine.playOverloadGlitch();
      soundEngine.playPitchTone(600);
      soundEngine.playVictoryFanfare();
    });
  });

  // ----------------------------------------------------
  // TIER 5.5: FULL E2E ESCAPE ROOM VICTORY FLOW
  // ----------------------------------------------------
  test('T5.5.1: Full Escape Room Sequence (Solve all 3 puzzles -> Victory)', () => {
    let state = { ...initialState };

    assert.equal(state.gameStatus, 'playing');
    assert.equal(isAllPuzzlesSolved(state), false);

    // 1. Solve Terminal
    state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '7492' });
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE' });
    assert.equal(state.puzzles.terminal.solved, true);

    // 2. Solve Energy Matrix
    state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
    state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 2] });
    state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [2, 3] });
    assert.equal(state.puzzles.energyMatrix.solved, true);

    // 3. Solve Safe Box
    state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
    state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
    assert.equal(state.puzzles.safeBox.solved, true);

    assert.equal(isAllPuzzlesSolved(state), true);
    assert.equal(state.gameStatus, 'escaped');
  });

  return testResults;
}

if (process.argv[1] && process.argv[1].endsWith('tier5_hardening_stress.test.js')) {
  console.log('====================================================');
  console.log('  TIER 5 WHITE-BOX ADVERSARIAL HARDENING SUITE      ');
  console.log('====================================================\n');
  const results = runTier5Tests();
  results.forEach(t => {
    const symbol = t.status === 'PASS' ? '✓' : '✗';
    console.log(` [${symbol}] ${t.name}`);
    if (t.error) console.error(`     Error: ${t.error}`);
  });
  console.log('\n====================================================');
  console.log(`TIER 5 SUMMARY: ${results.filter(r => r.status === 'PASS').length}/${results.length} Passed`);
  console.log('====================================================\n');
}
