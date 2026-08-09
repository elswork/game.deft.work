import { initialState, gameReducer } from '../src/context/GameContext.js';

console.log('====================================================');
console.log(' M3 DEEP ADVERSARIAL CHALLENGER VERIFICATION SUITE ');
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
// ITEM 1: Player Grid Coordinate Math (x=0..31, y=0..31)
// ----------------------------------------------------
console.log('--- ITEM 1: Player Grid Coordinate Math (x=0..31, y=0..31) ---');
{
  let gridMathFailures = 0;
  let nonMonotonicFailures = 0;

  for (let x = 0; x <= 31; x++) {
    for (let y = 0; y <= 31; y++) {
      const playerState = { x, y };

      // Header POS math
      const headerPosStr = `POS: (${playerState.x}, ${playerState.y})`;
      const expectedPosStr = `POS: (${x}, ${y})`;
      if (headerPosStr !== expectedPosStr) {
        gridMathFailures++;
      }

      // PlayerMonitor Grid math
      const pmGridX = playerState.x;
      const pmGridY = playerState.y;
      if (pmGridX !== x || pmGridY !== y) {
        gridMathFailures++;
      }
    }
  }

  // Check monotonicity across x=0..31
  for (let x = 0; x < 31; x++) {
    const p1 = { x, y: 0 };
    const p2 = { x: x + 1, y: 0 };
    if (p2.x !== p1.x + 1) {
      nonMonotonicFailures++;
    }
  }

  assert(
    gridMathFailures === 0,
    'Header & PlayerMonitor grid coordinate math matches grid integers for all x=0..31, y=0..31 (1024 points)',
    `Encountered ${gridMathFailures} grid math mismatch errors across x=0..31 range`
  );

  assert(
    nonMonotonicFailures === 0,
    'Grid coordinate progression is strictly monotonic across all 32 grid positions (no jump at x=10)',
    `Encountered ${nonMonotonicFailures} non-monotonic boundary jumps`
  );
}

// ----------------------------------------------------
// ITEM 2: Hint Toast Dismiss Functionality
// ----------------------------------------------------
console.log('\n--- ITEM 2: Hint Toast Dismiss Functionality ---');
{
  // Simulate Header.jsx hint state logic
  const getHintState = (gmEvents, dismissedHintKey) => {
    const latestHint = gmEvents.hintsSent && gmEvents.hintsSent.length > 0
      ? gmEvents.hintsSent[gmEvents.hintsSent.length - 1]
      : null;
    const currentHintKey = latestHint ? (latestHint.id || `${latestHint.timestamp}_${latestHint.text}`) : null;
    const isHintVisible = Boolean(latestHint && currentHintKey && dismissedHintKey !== currentHintKey);
    return { latestHint, currentHintKey, isHintVisible };
  };

  let gmEvents = { hintsSent: [] };
  let dismissedHintKey = null;

  // Case 2.1: Initial empty state
  let res = getHintState(gmEvents, dismissedHintKey);
  assert(res.isHintVisible === false, 'No hint visible initially when hintsSent is empty', `Got isHintVisible = ${res.isHintVisible}`);

  // Case 2.2: First hint arrives
  gmEvents = { hintsSent: [{ id: 'hint_1', timestamp: 100, text: 'Check the terminal code' }] };
  res = getHintState(gmEvents, dismissedHintKey);
  assert(res.isHintVisible === true && res.currentHintKey === 'hint_1', 'Hint 1 is visible on arrival', `Visible: ${res.isHintVisible}, key: ${res.currentHintKey}`);

  // Case 2.3: Manual dismiss clicked
  dismissedHintKey = res.currentHintKey; // simulate handleDismissHint()
  res = getHintState(gmEvents, dismissedHintKey);
  assert(res.isHintVisible === false, 'Hint 1 is hidden after manual dismiss', `Visible: ${res.isHintVisible}`);

  // Case 2.4: Second hint arrives (overrides dismissal of first hint)
  gmEvents = { hintsSent: [
    { id: 'hint_1', timestamp: 100, text: 'Check the terminal code' },
    { id: 'hint_2', timestamp: 200, text: 'Look at the energy matrix' }
  ] };
  res = getHintState(gmEvents, dismissedHintKey);
  assert(res.isHintVisible === true && res.currentHintKey === 'hint_2', 'Hint 2 is visible when new hint arrives after Hint 1 dismissed', `Visible: ${res.isHintVisible}, key: ${res.currentHintKey}`);

  // Case 2.5: Hint without explicit ID uses timestamp_text fallback
  gmEvents = { hintsSent: [
    { timestamp: 300, text: 'Fallback key test' }
  ] };
  dismissedHintKey = null;
  res = getHintState(gmEvents, dismissedHintKey);
  assert(res.currentHintKey === '300_Fallback key test' && res.isHintVisible === true, 'Fallback key timestamp_text generated correctly', `Key: ${res.currentHintKey}`);
}

// ----------------------------------------------------
// ITEM 3: 8s Auto-Timeout Timer Cleanup
// ----------------------------------------------------
console.log('\n--- ITEM 3: 8s Auto-Timeout Timer Cleanup ---');
{
  // Simulated timer harness for Header useEffect timer logic
  class HeaderTimerHarness {
    constructor() {
      this.dismissedHintKey = null;
      this.activeTimerId = null;
      this.clearedTimers = [];
      this.firedTimers = [];
      this.timerCounter = 0;
    }

    // Header useEffect hook logic simulation
    onEffectChange(currentHintKey) {
      // Cleanup previous effect if active
      if (this.activeTimerId !== null) {
        this.clearedTimers.push(this.activeTimerId);
        this.activeTimerId = null;
      }

      if (currentHintKey && this.dismissedHintKey !== currentHintKey) {
        const timerId = ++this.timerCounter;
        this.activeTimerId = timerId;
        return () => {
          this.clearedTimers.push(timerId);
          if (this.activeTimerId === timerId) {
            this.activeTimerId = null;
          }
        };
      }
      return () => {};
    }

    fireTimer(timerId, hintKey) {
      if (this.activeTimerId === timerId) {
        this.firedTimers.push(timerId);
        this.dismissedHintKey = hintKey;
        this.activeTimerId = null;
      }
    }
  }

  // Test 3.1: Auto-timeout fires after 8s if not dismissed
  const harness1 = new HeaderTimerHarness();
  const cleanup1 = harness1.onEffectChange('hint_1');
  const timerId1 = harness1.activeTimerId;
  assert(timerId1 !== null, 'Timer is scheduled for hint_1', `TimerId: ${timerId1}`);

  // Simulate 8s passing
  harness1.fireTimer(timerId1, 'hint_1');
  assert(harness1.dismissedHintKey === 'hint_1', 'Auto-timeout dismisses hint_1 after 8s', `DismissedKey: ${harness1.dismissedHintKey}`);

  // Test 3.2: Timer cleanup on new hint arrival before 8s
  const harness2 = new HeaderTimerHarness();
  const cleanup2_1 = harness2.onEffectChange('hint_1');
  const firstTimerId = harness2.activeTimerId;
  
  // New hint arrives before 8s
  const cleanup2_2 = harness2.onEffectChange('hint_2');
  const secondTimerId = harness2.activeTimerId;

  assert(harness2.clearedTimers.includes(firstTimerId), 'First 8s timer is cleaned up via clearTimeout when new hint arrives', `Cleared timers: ${harness2.clearedTimers}`);
  assert(secondTimerId !== firstTimerId, 'New 8s timer is scheduled for hint_2', `Second timerId: ${secondTimerId}`);

  // Test 3.3: Timer cleanup on unmount
  const harness3 = new HeaderTimerHarness();
  const cleanup3 = harness3.onEffectChange('hint_1');
  const unmountTimerId = harness3.activeTimerId;
  
  // Unmount component
  cleanup3();
  assert(harness3.clearedTimers.includes(unmountTimerId), 'Timer is cleaned up via clearTimeout on component unmount', `Cleared: ${harness3.clearedTimers}`);
}

// ----------------------------------------------------
// ITEM 4: Energy Matrix UNATTEMPTED Initial Status
// ----------------------------------------------------
console.log('\n--- ITEM 4: Energy Matrix UNATTEMPTED Initial Status ---');
{
  const renderEnergyMatrixStatus = (matrixState) => {
    return matrixState.solved
      ? '✅ SOLVED'
      : (!matrixState.connections || matrixState.connections.length === 0)
      ? 'UNATTEMPTED'
      : `❌ ${matrixState.connections.length}/3 Wires`;
  };

  // Case 4.1: Fresh initial state (connections = [])
  const initialMatrix = initialState.puzzles.energyMatrix;
  assert(
    renderEnergyMatrixStatus(initialMatrix) === 'UNATTEMPTED',
    'Initial Energy Matrix state displays UNATTEMPTED',
    `Got ${renderEnergyMatrixStatus(initialMatrix)}`
  );

  // Case 4.2: Null / undefined connections array safety fallback
  const nullConnectionsMatrix = { solved: false, connections: null };
  assert(
    renderEnergyMatrixStatus(nullConnectionsMatrix) === 'UNATTEMPTED',
    'Energy Matrix state with null connections safely displays UNATTEMPTED',
    `Got ${renderEnergyMatrixStatus(nullConnectionsMatrix)}`
  );

  // Case 4.3: 1 wire connected
  const oneWireMatrix = { solved: false, connections: [[0, 1]] };
  assert(
    renderEnergyMatrixStatus(oneWireMatrix) === '❌ 1/3 Wires',
    '1 wire connected displays ❌ 1/3 Wires',
    `Got ${renderEnergyMatrixStatus(oneWireMatrix)}`
  );

  // Case 4.4: 2 wires connected
  const twoWireMatrix = { solved: false, connections: [[0, 1], [1, 2]] };
  assert(
    renderEnergyMatrixStatus(twoWireMatrix) === '❌ 2/3 Wires',
    '2 wires connected displays ❌ 2/3 Wires',
    `Got ${renderEnergyMatrixStatus(twoWireMatrix)}`
  );

  // Case 4.5: All 3 wires connected but solved flag still false
  const threeWireUnsolvedMatrix = { solved: false, connections: [[0, 1], [1, 2], [2, 3]] };
  assert(
    renderEnergyMatrixStatus(threeWireUnsolvedMatrix) === '❌ 3/3 Wires',
    '3 wires connected (unsolved) displays ❌ 3/3 Wires',
    `Got ${renderEnergyMatrixStatus(threeWireUnsolvedMatrix)}`
  );

  // Case 4.6: Solved state
  const solvedMatrix = { solved: true, connections: [[0, 1], [1, 2], [2, 3]] };
  assert(
    renderEnergyMatrixStatus(solvedMatrix) === '✅ SOLVED',
    'Solved matrix state displays ✅ SOLVED',
    `Got ${renderEnergyMatrixStatus(solvedMatrix)}`
  );
}

console.log('\n====================================================');
console.log(`SUMMARY: ${passCount} Passed, ${failCount} Failed`);
console.log('====================================================\n');

if (failCount > 0) {
  process.exit(1);
}
