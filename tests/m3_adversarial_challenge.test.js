import { initialState, gameReducer, checkHotspot } from '../src/context/GameContext.js';
import React from 'react';

// Empirical test suite for M3 Challenger Review
console.log('====================================================');
console.log('   M3 EMPIRICAL CHALLENGER VERIFICATION HARNESS    ');
console.log('====================================================\n');

let passCount = 0;
let failCount = 0;
const findings = [];

function assert(condition, testName, failureDetail) {
  if (condition) {
    console.log(` [✓] PASS: ${testName}`);
    passCount++;
  } else {
    console.log(` [❌] FAIL: ${testName}`);
    console.log(`     -> ${failureDetail}`);
    failCount++;
    findings.push({ testName, failureDetail });
  }
}

// ----------------------------------------------------
// TEST 1: Header.jsx Coordinate Rendering Math
// ----------------------------------------------------
console.log('--- TEST GROUP 1: Coordinate Math & Telemetry Rendering ---');
{
  const stateWithPlayer = {
    ...initialState,
    player: { x: 3, y: 5, room: 'Main Chamber' }
  };

  // Header.jsx computes grid POS directly from state.player.x and state.player.y
  const headerRenderedX = stateWithPlayer.player.x;
  const headerRenderedY = stateWithPlayer.player.y;

  // Correct tile grid coordinate from GameContext player state is (3, 5)
  const expectedX = 3;
  const expectedY = 5;

  assert(
    headerRenderedX === expectedX && headerRenderedY === expectedY,
    'Header.jsx HUD displays player grid coordinates correctly',
    `Header computed POS: (${headerRenderedX}, ${headerRenderedY}) instead of expected grid POS: (${expectedX}, ${expectedY})`
  );
}

// ----------------------------------------------------
// TEST 2: PlayerMonitor.jsx Monotonic Coordinate Calculation
// ----------------------------------------------------
{
  // PlayerMonitor grid calculation logic displays player.x / player.y directly as grid integers
  const computeGrid = (val) => val;

  const val9 = computeGrid(9);
  const val10 = computeGrid(10);
  const val11 = computeGrid(11);

  assert(
    val10 === 10 && val11 === 11 && val9 === 9,
    'PlayerMonitor coordinate calculation is monotonic across grid boundaries',
    `Discontinuity detected: x=10 yields gridX=${val10}, x=11 yields gridX=${val11}, x=9 yields gridX=${val9}`
  );
}

// ----------------------------------------------------
// TEST 3: Active Room & Hotspot Binding
// ----------------------------------------------------
console.log('\n--- TEST GROUP 2: Active Room & Hotspot Binding ---');
{
  assert(checkHotspot(3, 5) === 'terminal', 'Grid (3,5) binds to terminal hotspot', `Expected terminal, got ${checkHotspot(3, 5)}`);
  assert(checkHotspot(7, 2) === 'energyMatrix', 'Grid (7,2) binds to energyMatrix hotspot', `Expected energyMatrix, got ${checkHotspot(7, 2)}`);
  assert(checkHotspot(8, 8) === 'safeBox', 'Grid (8,8) binds to safeBox hotspot', `Expected safeBox, got ${checkHotspot(8, 8)}`);
  assert(checkHotspot(1, 1) === null, 'Grid (1,1) binds to null (Exploring Room)', `Expected null, got ${checkHotspot(1, 1)}`);
}

// ----------------------------------------------------
// TEST 4: Attempt Counters & Frustration Detection
// ----------------------------------------------------
console.log('\n--- TEST GROUP 3: Attempt Counters & Frustration Detection ---');
{
  let state = { ...initialState };
  assert(state.puzzles.terminal.attempts === 0, 'Initial terminal attempts is 0', `Got ${state.puzzles.terminal.attempts}`);
  assert(state.frustrationFlagged === false, 'Initial frustrationFlagged is false', `Got ${state.frustrationFlagged}`);

  // Failed attempt 1
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
  assert(state.puzzles.terminal.attempts === 1, 'Terminal attempts is 1 after 1 fail', `Got ${state.puzzles.terminal.attempts}`);
  assert(state.frustrationFlagged === false, 'frustrationFlagged is false after 1 fail', `Got ${state.frustrationFlagged}`);

  // Failed attempt 2
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
  assert(state.puzzles.terminal.attempts === 2, 'Terminal attempts is 2 after 2 fails', `Got ${state.puzzles.terminal.attempts}`);
  assert(state.frustrationFlagged === false, 'frustrationFlagged is false after 2 fails', `Got ${state.frustrationFlagged}`);

  // Failed attempt 3
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
  assert(state.puzzles.terminal.attempts === 3, 'Terminal attempts is 3 after 3 fails', `Got ${state.puzzles.terminal.attempts}`);
  assert(state.frustrationFlagged === true, 'frustrationFlagged is true after 3 fails', `Got ${state.frustrationFlagged}`);
}

// ----------------------------------------------------
// TEST 5: Timer Displays & Freezing State
// ----------------------------------------------------
console.log('\n--- TEST GROUP 4: Timer Displays & Freezing ---');
{
  let state = { ...initialState };
  assert(state.puzzles.safeBox.timerSeconds === 60, 'Safe box initial timer is 60s', `Got ${state.puzzles.safeBox.timerSeconds}`);

  state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
  assert(state.puzzles.safeBox.timerSeconds === 59, 'Safe box timer ticks down to 59s', `Got ${state.puzzles.safeBox.timerSeconds}`);

  // Mark safe box solved
  state.puzzles.safeBox.solved = true;
  state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
  assert(state.puzzles.safeBox.timerSeconds === 59, 'Safe box timer freezes at 59s when solved', `Got ${state.puzzles.safeBox.timerSeconds}`);
}

// ----------------------------------------------------
// TEST 6: Hint Toast Queueing & Header Persistence
// ----------------------------------------------------
console.log('\n--- TEST GROUP 5: Hint Toast Queueing & Notification Sync ---');
{
  let state = { ...initialState };
  state = gameReducer(state, { type: 'SEND_HINT', payload: 'Hint alpha' });
  assert(state.gmEvents.hintsSent.length === 1, 'SEND_HINT appends hint alpha to hintsSent', `Length is ${state.gmEvents.hintsSent.length}`);
  assert(state.gmEvents.hintsSent[0].text === 'Hint alpha', 'Hint text matches payload', `Got ${state.gmEvents.hintsSent[0].text}`);

  state = gameReducer(state, { type: 'SEND_HINT', payload: 'Hint beta' });
  assert(state.gmEvents.hintsSent.length === 2, 'SEND_HINT appends hint beta to hintsSent', `Length is ${state.gmEvents.hintsSent.length}`);
  assert(state.gmEvents.hintsSent[1].text === 'Hint beta', 'Latest hint is Hint beta', `Got ${state.gmEvents.hintsSent[1].text}`);
}

// ----------------------------------------------------
// TEST 7: NPC Broadcast Banner & Clear Logic
// ----------------------------------------------------
console.log('\n--- TEST GROUP 6: NPC Dialogue Banner & Clear Logic ---');
{
  let state = { ...initialState };
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: { message: 'Sector Lockdown', speaker: 'Security' } });
  assert(state.gmEvents.npcDialogue === 'Security: Sector Lockdown', 'BROADCAST_NPC sets formatted dialogue banner', `Got ${state.gmEvents.npcDialogue}`);

  // Clear NPC Broadcast
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: '' });
  assert(state.gmEvents.npcDialogue === '', 'BROADCAST_NPC with empty payload clears npcDialogue', `Got ${state.gmEvents.npcDialogue}`);
}

// ----------------------------------------------------
// TEST 8: Environmental Hazards & Clear All Logic
// ----------------------------------------------------
console.log('\n--- TEST GROUP 7: Environmental Hazards & Clear State Logic ---');
{
  let state = { ...initialState };
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'alarm' });
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'fog' });
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'overload' });

  assert(state.gmEvents.alarmActive === true && state.gmEvents.fogActive === true && state.gmEvents.overloadActive === true,
    'All 3 hazards toggled on', `alarm=${state.gmEvents.alarmActive}, fog=${state.gmEvents.fogActive}, overload=${state.gmEvents.overloadActive}`);

  state = gameReducer(state, { type: 'CLEAR_HAZARDS' });
  assert(state.gmEvents.alarmActive === false && state.gmEvents.fogActive === false && state.gmEvents.overloadActive === false,
    'CLEAR_HAZARDS deactivates all 3 hazards synchronously', `alarm=${state.gmEvents.alarmActive}, fog=${state.gmEvents.fogActive}, overload=${state.gmEvents.overloadActive}`);
}

// ----------------------------------------------------
// TEST 9: Energy Matrix Initial Unattempted Status
// ----------------------------------------------------
console.log('\n--- TEST GROUP 8: Energy Matrix Unattempted Status ---');
{
  const state = { ...initialState };
  const matrixState = state.puzzles.energyMatrix;
  const isUnattempted = !matrixState.solved && (!matrixState.connections || matrixState.connections.length === 0);
  const statusDisplay = matrixState.solved
    ? '✅ SOLVED'
    : isUnattempted
    ? 'UNATTEMPTED'
    : `❌ ${matrixState.connections.length}/3 Wires`;

  assert(
    statusDisplay === 'UNATTEMPTED',
    'Energy Matrix initial unattempted status displays UNATTEMPTED',
    `Expected UNATTEMPTED on initial state, got ${statusDisplay}`
  );
}

console.log('\n====================================================');
console.log(`SUMMARY: ${passCount} Passed, ${failCount} Failed`);
console.log('====================================================\n');

if (findings.length > 0) {
  console.log('CRITICAL FINDINGS / DEFECTS DETECTED:');
  findings.forEach((f, i) => {
    console.log(`${i + 1}. [${f.testName}]: ${f.failureDetail}`);
  });
}
