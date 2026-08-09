import { initialState, gameReducer } from '../src/context/GameContext.js';

let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  if (condition) {
    console.log(` [✓] ${message}`);
    passedTests++;
  } else {
    console.error(` [✗] FAILED: ${message}`);
    failedTests++;
  }
}

console.log('====================================================');
console.log('EMPIRICAL CHALLENGER: M2 STRESS TEST HARNESS');
console.log('====================================================');

// Test 1: HackTerminal State & Keyboard / Input Flow
console.log('\n--- TEST GROUP 1: HackTerminal Reactive State & Rules ---');
let state = initialState;
assert(state.puzzles.terminal.code === '7492', 'Terminal initial code is 7492');
assert(state.puzzles.terminal.solved === false, 'Terminal is initially unsolved');
assert(state.puzzles.terminal.attempts === 0, 'Terminal attempts start at 0');

// Test updating input
state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '7' });
assert(state.puzzles.terminal.currentInput === '7', 'Terminal input updated to "7"');

state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '749' });
assert(state.puzzles.terminal.currentInput === '749', 'Terminal input updated to "749"');

state = gameReducer(state, { type: 'CLEAR_TERMINAL_INPUT' });
assert(state.puzzles.terminal.currentInput === '', 'Terminal input cleared to ""');

// Test failed attempts & frustration flag trigger
state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '1111' });
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE' });
assert(state.puzzles.terminal.attempts === 1, 'Attempts incremented to 1 after wrong code');
assert(state.frustrationFlagged === false, 'Frustration flag false at 1 attempt');

state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '2222' });
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE' });
assert(state.puzzles.terminal.attempts === 2, 'Attempts incremented to 2');
assert(state.frustrationFlagged === false, 'Frustration flag false at 2 attempts');

state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '3333' });
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE' });
assert(state.puzzles.terminal.attempts === 3, 'Attempts incremented to 3');
assert(state.frustrationFlagged === true, 'Frustration flag TRUE at 3 failed attempts');

// Test correct code submission
state = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '7492' });
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE' });
assert(state.puzzles.terminal.solved === true, 'Terminal marked solved on code 7492');

// Test solved state locking
const solvedInputState = gameReducer(state, { type: 'UPDATE_TERMINAL_INPUT', payload: '9999' });
const resubmittedState = gameReducer(solvedInputState, { type: 'SUBMIT_TERMINAL_CODE' });
assert(resubmittedState.puzzles.terminal.solved === true, 'Solved terminal remains solved');

// Test 2: EnergyMatrix Graph Edge Validation & SVG Coordinates
console.log('\n--- TEST GROUP 2: EnergyMatrix Reactive Grid & SVG Math ---');
state = initialState;
assert(state.puzzles.energyMatrix.solved === false, 'EnergyMatrix initially unsolved');
assert(state.puzzles.energyMatrix.connections.length === 0, 'Initial wire connections empty');

// Grid coordinate calculation math test (4x4 grid -> 16 nodes, 0..15)
const getCoords = (idx, gridSize = 4) => {
  const col = idx % gridSize;
  const row = Math.floor(idx / gridSize);
  const step = 100 / gridSize;
  return { x: col * step + step / 2, y: row * step + step / 2 };
};

const n0 = getCoords(0);
const n1 = getCoords(1);
const n15 = getCoords(15);

assert(n0.x === 12.5 && n0.y === 12.5, 'Node 0 center coordinates (12.5%, 12.5%)');
assert(n1.x === 37.5 && n1.y === 12.5, 'Node 1 center coordinates (37.5%, 12.5%)');
assert(n15.x === 87.5 && n15.y === 87.5, 'Node 15 center coordinates (87.5%, 87.5%)');

// Toggle node connection [0, 1]
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
assert(state.puzzles.energyMatrix.connections.length === 1, 'Wire connection [0,1] added');
assert(state.puzzles.energyMatrix.connections[0][0] === 0 && state.puzzles.energyMatrix.connections[0][1] === 1, 'Normalized pair [0, 1]');

// Toggle reverse order pair [1, 0] -> should disconnect existing [0, 1]
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 0] });
assert(state.puzzles.energyMatrix.connections.length === 0, 'Toggle [1,0] disconnected existing wire [0,1]');

// Bounds & edge validation checks
const selfLoopState = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [2, 2] });
assert(selfLoopState.puzzles.energyMatrix.connections.length === 0, 'Self-loop connection [2, 2] rejected');

const outOfBoundsState = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 16] });
assert(outOfBoundsState.puzzles.energyMatrix.connections.length === 0, 'Out-of-bounds node 16 rejected');

// Connect target solution path (0,1) - (1,2) - (2,3)
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 2] });
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [2, 3] });
assert(state.puzzles.energyMatrix.solved === true, 'EnergyMatrix solved when required pairs (0,1), (1,2), (2,3) connected');

// Test 3: SafeBox Audio Pitch Tuning, Dials, and Timer Freeze
console.log('\n--- TEST GROUP 3: SafeBox Pitch Tuning, Tumbler Dials & Timer ---');
state = initialState;
assert(state.puzzles.safeBox.solved === false, 'SafeBox initially unsolved');
assert(state.puzzles.safeBox.targetPitch === 440, 'Target pitch default is 440 Hz');
assert(state.puzzles.safeBox.timerSeconds === 60, 'Timer starts at 60s');

// Test pitch update & wrap-around
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
assert(state.puzzles.safeBox.currentPitch === 440, 'Pitch updated to 440 Hz');

state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: -100 });
assert(state.puzzles.safeBox.currentPitch === 900, 'Negative pitch -100 wrapped to 900 Hz');

state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 1050 });
assert(state.puzzles.safeBox.currentPitch === 50, 'Overflow pitch 1050 wrapped to 50 Hz');

// Pitch tolerance test (target 440, tolerance +-5Hz: 435 to 445 Hz)
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 435 }); // Edge of tolerance
const failComboState = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [10, 20, 30] });
assert(failComboState.puzzles.safeBox.solved === false, 'Wrong combo fails safe unlock even with in-tune pitch');

// Correct pitch + correct combo [15, 42, 88]
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 444 }); // Within 5Hz tolerance
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === true, 'SafeBox solved with pitch 444Hz (±5Hz window) + combo [15, 42, 88]');

// Test timer freeze after solved
const timerVal = state.puzzles.safeBox.timerSeconds;
state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
assert(state.puzzles.safeBox.timerSeconds === timerVal, 'Timer freezes after safeBox is solved');

// Test timer expiration on fresh state
let expiredState = initialState;
for (let i = 0; i < 60; i++) {
  expiredState = gameReducer(expiredState, { type: 'TICK_SAFE_TIMER' });
}
assert(expiredState.puzzles.safeBox.timerSeconds === 0, 'Timer reaches 0s');
assert(expiredState.gameStatus === 'failed', 'Game status sets to failed when timer expires');

expiredState = gameReducer(expiredState, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
const submitAfterExpire = gameReducer(expiredState, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(submitAfterExpire.puzzles.safeBox.solved === false, 'Submit after timer expiration is rejected');

// Test 4: End-to-End Reactive Escape Synchronization across Puzzles
console.log('\n--- TEST GROUP 4: Full Escape Room Victory Synchronization ---');
let partyState = initialState;

// Analyst communicates passcode 7492 -> Hacker solves HackTerminal
partyState = gameReducer(partyState, { type: 'UPDATE_TERMINAL_INPUT', payload: '7492' });
partyState = gameReducer(partyState, { type: 'SUBMIT_TERMINAL_CODE' });
assert(partyState.puzzles.terminal.solved === true, 'Step 1: Terminal solved');
assert(partyState.gameStatus === 'playing', 'Game status still playing');

// Analyst communicates wiring diagram -> Hacker connects EnergyMatrix
partyState = gameReducer(partyState, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
partyState = gameReducer(partyState, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 2] });
partyState = gameReducer(partyState, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [2, 3] });
assert(partyState.puzzles.energyMatrix.solved === true, 'Step 2: EnergyMatrix solved');
assert(partyState.gameStatus === 'playing', 'Game status still playing');

// Analyst communicates pitch (440Hz) & combo (15-42-88) -> Hacker unlocks SafeBox
partyState = gameReducer(partyState, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
partyState = gameReducer(partyState, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(partyState.puzzles.safeBox.solved === true, 'Step 3: SafeBox solved');

// Check victory reactive transition
assert(partyState.gameStatus === 'escaped', '★ VICTORY: Game status reactively updated to "escaped" when all 3 puzzles solved!');

console.log('\n====================================================');
console.log(`SUMMARY: ${passedTests} passed, ${failedTests} failed.`);
console.log('====================================================');

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
