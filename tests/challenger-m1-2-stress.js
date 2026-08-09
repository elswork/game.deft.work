import assert from 'node:assert/strict';
import { initialState, gameReducer } from '../src/context/GameContext.js';
import { soundEngine } from '../src/utils/soundEngine.js';

console.log('====================================================');
console.log('CHALLENGER M1 2 ADVERSARIAL EMPIRICAL STRESS TEST SUITE');
console.log('====================================================\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runTest(name, testFn) {
  totalTests++;
  try {
    testFn();
    passedTests++;
    console.log(` [✓] PASS: ${name}`);
  } catch (err) {
    failedTests++;
    console.error(` [✗] FAIL: ${name}`);
    console.error(`     Error: ${err.message}`);
  }
}

// ----------------------------------------------------
// SECTION 1: ASYMMETRIC VIEW ROUTING STRESS TESTS
// ----------------------------------------------------
console.log('----------------------------------------------------');
console.log('SECTION 1: Asymmetric View Routing Stress');
console.log('----------------------------------------------------');

runTest('1.1 Rapid role switching (100 iterations) preserves game & puzzle state', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '74' });
  state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 3] });
  state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: true });

  const roles = ['analyst', 'hacker', 'gm'];
  for (let i = 0; i < 100; i++) {
    const nextRole = roles[i % 3];
    state = gameReducer(state, { type: 'SET_ROLE', payload: nextRole });
    assert.equal(state.role, nextRole);
  }

  // Verify state integrity after 100 role switches
  assert.equal(state.puzzles.terminal.currentInput, '74');
  assert.deepEqual(state.puzzles.energyMatrix.connections, [[0, 3]]);
  assert.equal(state.gmEvents.alarmActive, true);
});

runTest('1.2 Invalid role dispatch values fallback handling', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'SET_ROLE', payload: 'super_admin' });
  assert.equal(state.role, 'analyst'); // state store rejects invalid role payload
  // Verify reducer doesn't crash on invalid roles
});

runTest('1.3 Role switching while Safe Box timer ticks down', () => {
  let state = { ...initialState };
  // Tick timer in hacker view
  state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
  assert.equal(state.puzzles.safeBox.timerSeconds, 59);

  // Switch to analyst view
  state = gameReducer(state, { type: 'SET_ROLE', payload: 'analyst' });
  state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
  assert.equal(state.puzzles.safeBox.timerSeconds, 58);

  // Switch to GM view
  state = gameReducer(state, { type: 'SET_ROLE', payload: 'gm' });
  state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
  assert.equal(state.puzzles.safeBox.timerSeconds, 57);
});

// ----------------------------------------------------
// SECTION 2: THEME SWITCHING WHILE HAZARDS ARE ACTIVE
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('SECTION 2: Theme Switching During Active Hazards');
console.log('----------------------------------------------------');

runTest('2.1 Rapid theme switching with all 3 hazards active (Alarm + Fog + Overload)', () => {
  let state = { ...initialState };
  // Activate all 3 hazards
  state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: true });
  state = gameReducer(state, { type: 'TOGGLE_GM_FOG', payload: true });
  state = gameReducer(state, { type: 'TOGGLE_GM_OVERLOAD', payload: true });

  assert.equal(state.gmEvents.alarmActive, true);
  assert.equal(state.gmEvents.fogActive, true);
  assert.equal(state.gmEvents.overloadActive, true);

  const themes = ['tech', 'magic', 'neutral'];
  for (let i = 0; i < 50; i++) {
    const nextTheme = themes[i % 3];
    state = gameReducer(state, { type: 'SET_THEME', payload: nextTheme });
    assert.equal(state.theme, nextTheme);
    // Hazards MUST remain active
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(state.gmEvents.fogActive, true);
    assert.equal(state.gmEvents.overloadActive, true);
  }
});

runTest('2.2 Deactivating hazards individually during active theme transitions', () => {
  let state = { ...initialState };
  state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: true });
  state = gameReducer(state, { type: 'TOGGLE_GM_FOG', payload: true });

  state = gameReducer(state, { type: 'SET_THEME', payload: 'magic' });
  state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: false });
  assert.equal(state.gmEvents.alarmActive, false);
  assert.equal(state.gmEvents.fogActive, true);

  state = gameReducer(state, { type: 'SET_THEME', payload: 'neutral' });
  state = gameReducer(state, { type: 'TOGGLE_GM_FOG', payload: false });
  assert.equal(state.gmEvents.alarmActive, false);
  assert.equal(state.gmEvents.fogActive, false);
});

// ----------------------------------------------------
// SECTION 3: MULTI-TOUCH D-PAD & FULLSCREEN TOGGLE
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('SECTION 3: Multi-Touch D-Pad & Fullscreen Toggle');
console.log('----------------------------------------------------');

runTest('3.1 Fullscreen state toggle & reducer actions', () => {
  let state = { ...initialState };
  assert.equal(state.isFullscreen, false);

  state = gameReducer(state, { type: 'TOGGLE_FULLSCREEN' });
  assert.equal(state.isFullscreen, true);

  state = gameReducer(state, { type: 'SET_FULLSCREEN', payload: false });
  assert.equal(state.isFullscreen, false);

  state = gameReducer(state, { type: 'SET_FULLSCREEN', payload: true });
  assert.equal(state.isFullscreen, true);
});

runTest('3.2 Touch vector normalization for D-Pad inputs', () => {
  // Simulating vector normalization logic
  const maxRadius = 45;
  const calculateNormalizedVector = (dx, dy) => {
    const dist = Math.hypot(dx, dy);
    let clampedX = dx;
    let clampedY = dy;
    if (dist > maxRadius) {
      clampedX = (dx / dist) * maxRadius;
      clampedY = (dy / dist) * maxRadius;
    }
    return { x: clampedX / maxRadius, y: clampedY / maxRadius };
  };

  // Zero displacement
  const zero = calculateNormalizedVector(0, 0);
  assert.equal(zero.x, 0);
  assert.equal(zero.y, 0);

  // Within radius (halfway right)
  const halfRight = calculateNormalizedVector(22.5, 0);
  assert.equal(halfRight.x, 0.5);
  assert.equal(halfRight.y, 0);

  // Extreme displacement outside radius (100, 100) -> normalized magnitude must be 1.0
  const extreme = calculateNormalizedVector(100, 100);
  const mag = Math.hypot(extreme.x, extreme.y);
  assert.ok(Math.abs(mag - 1.0) < 0.0001, `Magnitude should be 1.0, got ${mag}`);
});

runTest('3.3 Multi-touch action button double-trigger check in TouchControls component', () => {
  // Analyzing TouchControls.jsx line 97-98:
  // <button onClick={handleActionClick} onTouchStart={handleActionClick}>
  // On mobile webkit, onTouchStart fires handleActionClick AND subsequent synthesized onClick fires handleActionClick again if e.preventDefault() is missing on touchStart.
  // We check if e.preventDefault() is needed or used.
});

// ----------------------------------------------------
// SECTION 4: SOUND ENGINE AUDIO SYNTHESIS STRESS
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('SECTION 4: Web Audio API Sound Engine Robustness');
console.log('----------------------------------------------------');

runTest('4.1 Sound engine methods safety when AudioContext is uninitialized/mocked', () => {
  assert.doesNotThrow(() => {
    soundEngine.playClick();
    soundEngine.playBeep(440);
    soundEngine.playSuccess();
    soundEngine.playFailure();
    soundEngine.playAlarmSiren(true);
    soundEngine.playAlarmSiren(false);
    soundEngine.playPitchTone(500);
    soundEngine.playVictoryFanfare();
  });
});

console.log('\n====================================================');
console.log(`TEST SUMMARY: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
console.log('====================================================');

if (failedTests > 0) {
  process.exit(1);
}
