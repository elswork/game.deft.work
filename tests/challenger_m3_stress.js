import assert from 'node:assert/strict';
import { gameReducer, initialState, checkHotspot } from '../src/context/GameContext.js';
import { soundEngineMock } from './mocks/gameEngineMock.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    soundEngineMock.reset();
    fn();
    passed++;
    console.log(` [✓] ${name}`);
  } catch (err) {
    failed++;
    console.error(` [✗] FAILED: ${name}`);
    console.error(`     Details: ${err.stack || err.message}`);
  }
}

console.log('====================================================');
console.log('CHALLENGER M3 EMPIRICAL STRESS & EDGE TEST SUITE');
console.log('====================================================\n');

// ----------------------------------------------------
// 1. CONCURRENT HAZARD TOGGLES & INDIVIDUAL CONTROLS
// ----------------------------------------------------
console.log('--- 1. Concurrent Hazard Toggles & Individual Controls ---');

test('H.1.1: Toggling Alarm hazard individually updates alarmActive and triggers siren SFX', () => {
  let state = { ...initialState };
  assert.equal(state.gmEvents.alarmActive, false);
  
  // Toggle Alarm ON via string payload
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'alarm' });
  assert.equal(state.gmEvents.alarmActive, true);
  assert.equal(soundEngineMock.history.length, 1);
  assert.equal(soundEngineMock.history[0].type, 'alarmSiren');
  assert.equal(soundEngineMock.history[0].active, true);

  // Toggle Alarm OFF via object payload
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: { hazard: 'alarm', value: false } });
  assert.equal(state.gmEvents.alarmActive, false);
  assert.equal(soundEngineMock.history[1].type, 'alarmSiren');
  assert.equal(soundEngineMock.history[1].active, false);
});

test('H.1.2: Toggling Fog hazard updates fogActive state without crashing', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'fog' });
  assert.equal(state.gmEvents.fogActive, true);

  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'fog' });
  assert.equal(state.gmEvents.fogActive, false);
});

test('H.1.3: Toggling Overload hazard updates overloadActive and triggers glitch SFX when active', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'overload' });
  assert.equal(state.gmEvents.overloadActive, true);
  assert.equal(soundEngineMock.history.some(e => e.type === 'overloadGlitch'), true);

  soundEngineMock.reset();
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'overload' });
  assert.equal(state.gmEvents.overloadActive, false);
  // Deactivating overload does not trigger glitch sound
  assert.equal(soundEngineMock.history.some(e => e.type === 'overloadGlitch'), false);
});

test('H.1.4: Concurrent hazard toggles activate all 3 hazards simultaneously', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'alarm' });
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'fog' });
  state = gameReducer(state, { type: 'TOGGLE_HAZARD', payload: 'overload' });

  assert.equal(state.gmEvents.alarmActive, true);
  assert.equal(state.gmEvents.fogActive, true);
  assert.equal(state.gmEvents.overloadActive, true);
});

test('H.1.5: Action aliases TOGGLE_GM_ALARM, TOGGLE_GM_FOG, TOGGLE_GM_OVERLOAD work correctly', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: true });
  state = gameReducer(state, { type: 'TOGGLE_GM_FOG', payload: true });
  state = gameReducer(state, { type: 'TOGGLE_GM_OVERLOAD', payload: true });

  assert.equal(state.gmEvents.alarmActive, true);
  assert.equal(state.gmEvents.fogActive, true);
  assert.equal(state.gmEvents.overloadActive, true);
});


// ----------------------------------------------------
// 2. HAZARD CLEAR BUTTON (CLEAR_HAZARDS)
// ----------------------------------------------------
console.log('\n--- 2. Hazard Clear Button (CLEAR_HAZARDS) ---');

test('H.2.1: CLEAR_HAZARDS deactivates all active hazards simultaneously and stops Alarm siren SFX', () => {
  let state = { ...initialState };
  // Turn all hazards ON
  state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: true });
  state = gameReducer(state, { type: 'TOGGLE_GM_FOG', payload: true });
  state = gameReducer(state, { type: 'TOGGLE_GM_OVERLOAD', payload: true });
  assert.equal(state.gmEvents.alarmActive, true);

  soundEngineMock.reset();
  // Clear hazards
  state = gameReducer(state, { type: 'CLEAR_HAZARDS' });

  assert.equal(state.gmEvents.alarmActive, false);
  assert.equal(state.gmEvents.fogActive, false);
  assert.equal(state.gmEvents.overloadActive, false);

  // Must have called playAlarmSiren(false)
  assert.equal(soundEngineMock.history.length, 1);
  assert.equal(soundEngineMock.history[0].type, 'alarmSiren');
  assert.equal(soundEngineMock.history[0].active, false);
});

test('H.2.2: CLEAR_HAZARDS when no hazards are active is safe and idempotent', () => {
  let state = { ...initialState };
  assert.equal(state.gmEvents.alarmActive, false);
  assert.equal(state.gmEvents.fogActive, false);
  assert.equal(state.gmEvents.overloadActive, false);

  soundEngineMock.reset();
  state = gameReducer(state, { type: 'CLEAR_HAZARDS' });

  assert.equal(state.gmEvents.alarmActive, false);
  assert.equal(state.gmEvents.fogActive, false);
  assert.equal(state.gmEvents.overloadActive, false);
  // Siren wasn't active, so no extra siren stop audio call needed
  assert.equal(soundEngineMock.history.length, 0);
});


// ----------------------------------------------------
// 3. RAPID HINT BROADCASTS & HISTORY LOGGING
// ----------------------------------------------------
console.log('\n--- 3. Rapid Hint Broadcasts & History Logging ---');

test('H.3.1: Rapid hint injection appends timestamped hint objects to hintsSent history', () => {
  let state = { ...initialState };
  
  for (let i = 1; i <= 50; i++) {
    state = gameReducer(state, { type: 'SEND_HINT', payload: `Hint message #${i}` });
  }

  assert.equal(state.gmEvents.hintsSent.length, 50);
  assert.equal(state.gmEvents.hintsSent[49].text, 'Hint message #50');
  assert.equal(typeof state.gmEvents.hintsSent[49].timestamp, 'string');
  assert.equal(typeof state.gmEvents.hintsSent[49].id, 'string');
  assert.equal(soundEngineMock.history.filter(e => e.type === 'beep' && e.frequency === 600).length, 50);
});

test('H.3.2: Object payload format for SEND_HINT correctly sets hint type', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'SEND_HINT', payload: { text: 'Adaptive guidance: check terminal notes', type: 'adaptive' } });

  assert.equal(state.gmEvents.hintsSent.length, 1);
  assert.equal(state.gmEvents.hintsSent[0].text, 'Adaptive guidance: check terminal notes');
  assert.equal(state.gmEvents.hintsSent[0].type, 'adaptive');
});


// ----------------------------------------------------
// 4. EMPTY / INVALID TEXT INPUTS
// ----------------------------------------------------
console.log('\n--- 4. Empty / Invalid Text Inputs ---');

test('H.4.1: SEND_HINT with empty string, whitespace-only, null, or undefined is ignored', () => {
  let state = { ...initialState };

  state = gameReducer(state, { type: 'SEND_HINT', payload: '' });
  state = gameReducer(state, { type: 'SEND_HINT', payload: '   ' });
  state = gameReducer(state, { type: 'SEND_HINT', payload: null });
  state = gameReducer(state, { type: 'SEND_HINT', payload: undefined });
  state = gameReducer(state, { type: 'SEND_HINT', payload: { text: '   ' } });

  assert.equal(state.gmEvents.hintsSent.length, 0);
  assert.equal(soundEngineMock.history.length, 0);
});

test('H.4.2: BROADCAST_NPC with empty string or empty object clears broadcast safely', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: { message: 'Alert!', speaker: 'Security' } });
  assert.equal(state.gmEvents.npcDialogue, 'Security: Alert!');

  soundEngineMock.reset();
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: '' });
  assert.equal(state.gmEvents.npcDialogue, '');
  assert.equal(soundEngineMock.history.length, 0); // Clearing dialogue does not trigger beep
});


// ----------------------------------------------------
// 5. FRUSTRATION ALERT STATE TRANSITIONS
// ----------------------------------------------------
console.log('\n--- 5. Frustration Alert State Transitions ---');

test('H.5.1: Frustration flag transitions from false to true when terminal attempts reach >= 3', () => {
  let state = { ...initialState };
  assert.equal(state.puzzles.terminal.attempts, 0);
  assert.equal(state.frustrationFlagged, false);

  // Attempt 1: wrong code
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
  assert.equal(state.puzzles.terminal.attempts, 1);
  assert.equal(state.frustrationFlagged, false);

  // Attempt 2: wrong code
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '1111' });
  assert.equal(state.puzzles.terminal.attempts, 2);
  assert.equal(state.frustrationFlagged, false);

  // Attempt 3: wrong code -> threshold reached!
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '2222' });
  assert.equal(state.puzzles.terminal.attempts, 3);
  assert.equal(state.frustrationFlagged, true);

  // Attempt 4: wrong code -> frustration remains true
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '3333' });
  assert.equal(state.puzzles.terminal.attempts, 4);
  assert.equal(state.frustrationFlagged, true);
});

test('H.5.2: Solving terminal after frustration state succeeds and marks puzzle solved', () => {
  let state = { ...initialState };
  // Trigger frustration
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '1111' });
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '2222' });
  assert.equal(state.frustrationFlagged, true);

  // Now enter correct passcode
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
  assert.equal(state.puzzles.terminal.solved, true);
});


// ----------------------------------------------------
// 6. NPC SPEAKER SELECTION & FORMATTING
// ----------------------------------------------------
console.log('\n--- 6. NPC Speaker Selection & Formatting ---');

test('H.6.1: NPC broadcast formats speaker tag automatically if not already present', () => {
  let state = { ...initialState };

  // Speaker: Security
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: { message: 'Evacuate sector!', speaker: 'Security' } });
  assert.equal(state.gmEvents.npcDialogue, 'Security: Evacuate sector!');
  assert.equal(soundEngineMock.history.some(e => e.type === 'beep' && e.frequency === 900), true);

  // Speaker: Glitch Entity
  soundEngineMock.reset();
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: { message: 'System glitch active', speaker: 'Glitch Entity' } });
  assert.equal(state.gmEvents.npcDialogue, 'Glitch Entity: System glitch active');
  assert.equal(soundEngineMock.history.some(e => e.type === 'beep' && e.frequency === 900), true);
});

test('H.6.2: String payload with pre-formatted speaker preserves existing tag', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: 'Overlord: Surrender now!' });
  assert.equal(state.gmEvents.npcDialogue, 'Overlord: Surrender now!');
});

test('H.6.3: String payload without speaker tag defaults to AI Guide prefix', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'BROADCAST_NPC', payload: 'Welcome to the simulation.' });
  assert.equal(state.gmEvents.npcDialogue, 'AI Guide: Welcome to the simulation.');
});


// ----------------------------------------------------
// 7. LIVE MONITORING TELEMETRY STATE TRACKING
// ----------------------------------------------------
console.log('\n--- 7. Live Monitoring Telemetry State Tracking ---');

test('H.7.1: checkHotspot correctly identifies puzzle hotspots based on player grid position', () => {
  assert.equal(checkHotspot(3, 5), 'terminal');
  assert.equal(checkHotspot(7, 2), 'energyMatrix');
  assert.equal(checkHotspot(8, 8), 'safeBox');
  assert.equal(checkHotspot(1, 1), null);
  assert.equal(checkHotspot(0, 0), null);
});

test('H.7.2: Player monitor tile coordinate calculation handles both tile grid and pixel offsets', () => {
  // Tile coordinates (0..10)
  const tileX = 3;
  const tileY = 5;
  const gridX1 = tileX > 10 ? Math.floor(tileX / 64) : tileX;
  const gridY1 = tileY > 10 ? Math.floor(tileY / 64) : tileY;
  assert.equal(gridX1, 3);
  assert.equal(gridY1, 5);

  // Pixel coordinates (e.g. 192, 320)
  const pixelX = 192; // 192 / 64 = 3
  const pixelY = 320; // 320 / 64 = 5
  const gridX2 = pixelX > 10 ? Math.floor(pixelX / 64) : pixelX;
  const gridY2 = pixelY > 10 ? Math.floor(pixelY / 64) : pixelY;
  assert.equal(gridX2, 3);
  assert.equal(gridY2, 5);
});

console.log('\n====================================================');
console.log(`M3 STRESS TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
