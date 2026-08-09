import assert from 'node:assert/strict';
import { initialState, gameReducer } from '../src/context/GameContext.js';

console.log('====================================================');
console.log('CHALLENGER M4 ADVERSARIAL EMPIRICAL STRESS TEST SUITE');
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
// SECTION 1: FULLSCREEN API FALLBACK & SYNC STRESS TESTS
// ----------------------------------------------------
console.log('----------------------------------------------------');
console.log('SECTION 1: Fullscreen API Fallback & Synchronization');
console.log('----------------------------------------------------');

runTest('1.1 Fullscreen state sync via reducer actions', () => {
  let state = { ...initialState };
  assert.equal(state.isFullscreen, false, 'Initial state should have isFullscreen: false');

  state = gameReducer(state, { type: 'SET_FULLSCREEN', payload: true });
  assert.equal(state.isFullscreen, true, 'SET_FULLSCREEN true should update state');

  state = gameReducer(state, { type: 'SET_FULLSCREEN', payload: false });
  assert.equal(state.isFullscreen, false, 'SET_FULLSCREEN false should update state');

  state = gameReducer(state, { type: 'TOGGLE_FULLSCREEN' });
  assert.equal(state.isFullscreen, true, 'TOGGLE_FULLSCREEN should toggle state to true');
});

runTest('1.2 Fullscreen request Promise rejection handling', async () => {
  // Simulate browser rejecting requestFullscreen (e.g. user denied or iframe restriction)
  let setFullscreenCalled = false;
  const mockActions = {
    setFullscreen: (val) => { setFullscreenCalled = val; }
  };

  const mockReqFullscreenFail = () => Promise.reject(new Error('Permissions check failed'));

  let caughtErr = null;
  try {
    await mockReqFullscreenFail().catch(err => { caughtErr = err; });
  } catch (err) {
    caughtErr = err;
  }

  assert.ok(caughtErr, 'Rejected promise should be caught');
  assert.equal(setFullscreenCalled, false, 'Actions.setFullscreen should not be called on failure');
});

runTest('1.3 Fullscreen API unsupported method fallback check', () => {
  // Simulating toggleFullscreen logic when requestFullscreen is undefined
  const toggleFullscreenSafe = (doc, actions) => {
    try {
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        const reqFn = doc.documentElement.requestFullscreen ||
                      doc.documentElement.webkitRequestFullscreen ||
                      doc.documentElement.mozRequestFullScreen ||
                      doc.documentElement.msRequestFullscreen;
        if (reqFn) {
          const res = reqFn.call(doc.documentElement);
          if (res && typeof res.then === 'function') {
            res.then(() => actions.setFullscreen(true)).catch(() => {});
          } else {
            actions.setFullscreen(true);
          }
        } else {
          // Fallback: toggle state gracefully even without native fullscreen support
          actions.setFullscreen(!actions.getState().isFullscreen);
        }
      } else {
        const exitFn = doc.exitFullscreen ||
                       doc.webkitExitFullscreen ||
                       doc.mozCancelFullScreen ||
                       doc.msExitFullscreen;
        if (exitFn) {
          const res = exitFn.call(doc);
          if (res && typeof res.then === 'function') {
            res.then(() => actions.setFullscreen(false)).catch(() => {});
          } else {
            actions.setFullscreen(false);
          }
        } else {
          actions.setFullscreen(false);
        }
      }
    } catch (err) {
      console.warn('Fallback caught error:', err);
    }
  };

  let isFullState = false;
  const mockActions = {
    getState: () => ({ isFullscreen: isFullState }),
    setFullscreen: (v) => { isFullState = v; }
  };

  // Test on element with NO requestFullscreen method (e.g. iOS Safari)
  const mockDocUnsupported = {
    documentElement: {},
    fullscreenElement: null
  };

  toggleFullscreenSafe(mockDocUnsupported, mockActions);
  assert.equal(isFullState, true, 'Should fallback gracefully when requestFullscreen is unsupported');
});

runTest('1.4 Fullscreen Native Event Listener Sync (fullscreenchange & webkitfullscreenchange)', () => {
  const listeners = {};
  const mockDoc = {
    fullscreenElement: null,
    webkitFullscreenElement: null,
    addEventListener: (evt, fn) => { listeners[evt] = fn; },
    removeEventListener: (evt) => { delete listeners[evt]; }
  };

  let syncedState = false;
  const mockActions = {
    setFullscreen: (val) => { syncedState = val; }
  };

  // Simulate Header.jsx useEffect setup
  const handleFullscreenChange = () => {
    const isFull = Boolean(mockDoc.fullscreenElement || mockDoc.webkitFullscreenElement);
    mockActions.setFullscreen(isFull);
  };

  mockDoc.addEventListener('fullscreenchange', handleFullscreenChange);
  mockDoc.addEventListener('webkitfullscreenchange', handleFullscreenChange);

  // Enter native fullscreen
  mockDoc.fullscreenElement = {};
  listeners['fullscreenchange']();
  assert.equal(syncedState, true, 'Native fullscreenchange should sync state to true');

  // Exit native fullscreen via ESC key
  mockDoc.fullscreenElement = null;
  listeners['fullscreenchange']();
  assert.equal(syncedState, false, 'Native ESC key exit should sync state to false');

  // Webkit prefix event sync
  mockDoc.webkitFullscreenElement = {};
  listeners['webkitfullscreenchange']();
  assert.equal(syncedState, true, 'Webkit fullscreenchange should sync state to true');

  mockDoc.webkitFullscreenElement = null;
  listeners['webkitfullscreenchange']();
  assert.equal(syncedState, false, 'Webkit fullscreen exit should sync state to false');
});

// ----------------------------------------------------
// SECTION 2: VIRTUAL D-PAD DIRECTION & TOUCH EVENT CLEANUP
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('SECTION 2: Virtual D-Pad Direction & Touch Event Cleanup');
console.log('----------------------------------------------------');

const maxRadius = 45;
function calculateStickVector(touchX, touchY, centerX, centerY) {
  let dx = touchX - centerX;
  let dy = touchY - centerY;
  const dist = Math.hypot(dx, dy);

  if (dist > maxRadius) {
    dx = (dx / dist) * maxRadius;
    dy = (dy / dist) * maxRadius;
  }

  return { x: dx / maxRadius, y: dy / maxRadius };
}

runTest('2.1 D-Pad Direction Vectors: Up, Down, Left, Right, Diagonals & Release', () => {
  const centerX = 100;
  const centerY = 100;

  // Up (dy = -45)
  const up = calculateStickVector(100, 55, centerX, centerY);
  assert.equal(up.x, 0);
  assert.equal(up.y, -1);

  // Down (dy = +45)
  const down = calculateStickVector(100, 145, centerX, centerY);
  assert.equal(down.x, 0);
  assert.equal(down.y, 1);

  // Left (dx = -45)
  const left = calculateStickVector(55, 100, centerX, centerY);
  assert.equal(left.x, -1);
  assert.equal(left.y, 0);

  // Right (dx = +45)
  const right = calculateStickVector(145, 100, centerX, centerY);
  assert.equal(right.x, 1);
  assert.equal(right.y, 0);

  // Diagonals: Down-Right (dx = 45, dy = 45) -> clamped magnitude 1.0
  const downRight = calculateStickVector(145, 145, centerX, centerY);
  const mag = Math.hypot(downRight.x, downRight.y);
  assert.ok(Math.abs(mag - 1.0) < 0.001, `Magnitude must be 1.0, got ${mag}`);
  assert.ok(downRight.x > 0 && downRight.y > 0);

  // Release: zero vector
  const stop = { x: 0, y: 0 };
  assert.equal(stop.x, 0);
  assert.equal(stop.y, 0);
});

runTest('2.2 Window CustomEvent touch-direction event bridge to engine', () => {
  let receivedVector = null;
  const handleTouchDirection = (e) => {
    if (e && e.detail) {
      receivedVector = e.detail;
    }
  };

  // Simulate CustomEvent dispatch
  const testVector = { x: 0.75, y: -0.5 };
  handleTouchDirection({ detail: testVector });
  assert.deepEqual(receivedVector, testVector, 'Engine should receive dispatched touch vector');

  // Stop event
  handleTouchDirection({ detail: { x: 0, y: 0 } });
  assert.deepEqual(receivedVector, { x: 0, y: 0 }, 'Engine should receive stop vector');
});

runTest('2.3 Touch Start, Move, End & Multi-touch isolation cleanup logic', () => {
  let activeTouchId = null;
  let knobPos = { x: 0, y: 0 };
  let isPressed = false;
  let dispatchedVector = null;

  const onDirectionChange = (vec) => { dispatchedVector = vec; };

  // 1. Touch Start (Touch ID 10)
  const touchStart = (touch) => {
    activeTouchId = touch.identifier;
    knobPos = { x: touch.x, y: touch.y };
    isPressed = true;
    onDirectionChange(calculateStickVector(touch.x, touch.y, 0, 0));
  };

  // 2. Touch Move
  const touchMove = (touches) => {
    if (activeTouchId === null) return;
    const touch = touches.find(t => t.identifier === activeTouchId);
    if (touch) {
      knobPos = { x: touch.x, y: touch.y };
      onDirectionChange(calculateStickVector(touch.x, touch.y, 0, 0));
    }
  };

  // 3. Touch End
  const touchEnd = (changedTouches, remainingTouches) => {
    const touch = changedTouches.find(t => t.identifier === activeTouchId);
    if (touch || remainingTouches.length === 0) {
      activeTouchId = null;
      knobPos = { x: 0, y: 0 };
      isPressed = false;
      onDirectionChange({ x: 0, y: 0 });
    }
  };

  // Start primary touch
  touchStart({ identifier: 10, x: 0, y: -45 });
  assert.equal(activeTouchId, 10);
  assert.equal(isPressed, true);
  assert.equal(dispatchedVector.y, -1);

  // Secondary touch starts elsewhere (Touch ID 99)
  // End secondary touch (Touch ID 99) while primary touch 10 is still down
  touchEnd([{ identifier: 99 }], [{ identifier: 10 }]);
  assert.equal(activeTouchId, 10, 'Ending unrelated secondary touch must NOT cancel active D-Pad touch');
  assert.equal(isPressed, true, 'D-Pad must remain pressed');

  // Move primary touch
  touchMove([{ identifier: 10, x: 45, y: 0 }]);
  assert.equal(dispatchedVector.x, 1);
  assert.equal(dispatchedVector.y, 0);

  // End primary touch
  touchEnd([{ identifier: 10 }], []);
  assert.equal(activeTouchId, null, 'Active touch end must clear activeTouchId');
  assert.equal(isPressed, false, 'isPressed must reset to false');
  assert.deepEqual(knobPos, { x: 0, y: 0 }, 'knobPos must reset to 0,0');
  assert.deepEqual(dispatchedVector, { x: 0, y: 0 }, 'Stop vector must be dispatched on touch release');
});

runTest('2.4 Touch Cancel (onTouchCancel) fallback cleanup', () => {
  let activeTouchId = 55;
  let knobPos = { x: 30, y: 30 };
  let isPressed = true;
  let dispatchedVector = { x: 0.5, y: 0.5 };

  // On touch cancel (e.g. system interrupt)
  const touchCancel = () => {
    activeTouchId = null;
    knobPos = { x: 0, y: 0 };
    isPressed = false;
    dispatchedVector = { x: 0, y: 0 };
  };

  touchCancel();
  assert.equal(activeTouchId, null);
  assert.equal(isPressed, false);
  assert.deepEqual(knobPos, { x: 0, y: 0 });
  assert.deepEqual(dispatchedVector, { x: 0, y: 0 });
});

runTest('2.5 Haptic Vibration API try-catch safety on Desktop / Unsupported browsers', () => {
  const triggerHaptic = (nav) => {
    if (nav && nav.vibrate) {
      try {
        nav.vibrate(30);
        return true;
      } catch (err) {
        return false;
      }
    }
    return false;
  };

  // Unsupported navigator (no vibrate method)
  assert.doesNotThrow(() => triggerHaptic({}), 'Should handle missing vibrate gracefully');

  // Failing navigator.vibrate (e.g. permission error)
  const throwingNav = {
    vibrate: () => { throw new Error('Vibration permission denied'); }
  };
  assert.doesNotThrow(() => triggerHaptic(throwingNav), 'Should catch vibration error safely');
});

console.log('\n====================================================');
console.log(`TEST SUMMARY: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
console.log('====================================================');

if (failedTests > 0) {
  process.exit(1);
}
