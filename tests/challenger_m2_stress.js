import { gameReducer, initialState, isAllPuzzlesSolved } from '../src/context/GameContext.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(` [✓] ${message}`);
  } else {
    failed++;
    console.error(` [✗] FAILED: ${message}`);
  }
}

console.log('====================================================');
console.log('CHALLENGER M2 EMPIRICAL STRESS TEST SUITE');
console.log('====================================================\n');

// ----------------------------------------------------
// A. HACK TERMINAL PUZZLE STRESS TESTS
// ----------------------------------------------------
console.log('--- A. HackTerminal Puzzle Stress Tests ---');

// A.1 Valid Code Entry
let state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
assert(state.puzzles.terminal.solved === true, 'A.1: Correct code 7492 solves terminal puzzle');
assert(state.puzzles.terminal.attempts === 0, 'A.1: Correct code on first try keeps attempts at 0');

// A.2 Attempt Counting & Failure Feedback
state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '1111' });
assert(state.puzzles.terminal.solved === false, 'A.2: Incorrect code fails solve');
assert(state.puzzles.terminal.attempts === 1, 'A.2: Attempt count increments to 1');
assert(state.frustrationFlagged === false, 'A.2: Frustration not flagged at 1 attempt');

state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '2222' });
assert(state.puzzles.terminal.attempts === 2, 'A.2: Attempt count increments to 2');

state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '3333' });
assert(state.puzzles.terminal.attempts === 3, 'A.2: Attempt count increments to 3');
assert(state.frustrationFlagged === true, 'A.2: Frustration flagged true at 3 attempts');

// A.3 Input Sanitization & Formatting Edge Cases
state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7a4b9c2d' });
assert(state.puzzles.terminal.solved === true, 'A.3: Non-numeric chars stripped, 7a4b9c2d resolves to 7492 and solves');

state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '749256' });
assert(state.puzzles.terminal.solved === true, 'A.3: Overflow digits truncated to 4 digits (749256 -> 7492) and solves');

state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '749' });
assert(state.puzzles.terminal.solved === false, 'A.3: Short digit string 749 rejected');
assert(state.puzzles.terminal.attempts === 0, 'A.3: Short digit string does not increment attempt count');
assert(state.lastError === 'Invalid digit length', 'A.3: Short input sets lastError');

state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '  7492  ' });
assert(state.puzzles.terminal.solved === true, 'A.3: Whitespace trimmed ( 7492 ) and solves');

state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '' });
assert(state.puzzles.terminal.solved === false, 'A.3: Empty input rejected without incrementing attempts');

state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: null });
assert(state.puzzles.terminal.solved === false, 'A.3: Null payload handled safely');

// A.4 Solved State Persistence & Immutable Lock
state = { ...initialState };
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
const attemptsWhenSolved = state.puzzles.terminal.attempts;
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
assert(state.puzzles.terminal.solved === true, 'A.4: Solved terminal remains solved when entering bad code');
assert(state.puzzles.terminal.attempts === attemptsWhenSolved, 'A.4: Attempts count does not increase after solved');

for (let i = 0; i < 50; i++) {
  state = gameReducer(state, { type: 'TICK_MAP_REGEN' });
}
assert(state.puzzles.terminal.solved === true, 'A.4: Solved state persists through 50 map morph ticks');


// ----------------------------------------------------
// B. ENERGY MATRIX PUZZLE STRESS TESTS
// ----------------------------------------------------
console.log('\n--- B. EnergyMatrix Puzzle Stress Tests ---');

// B.1 Grid Bounds & Node Validation (0..15)
state = { ...initialState };
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [-1, 5] });
assert(state.puzzles.energyMatrix.connections.length === 0, 'B.1: Negative node index -1 rejected');

state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 16] });
assert(state.puzzles.energyMatrix.connections.length === 0, 'B.1: Node index 16 out of bounds for 4x4 grid rejected');

state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [5, 5] });
assert(state.puzzles.energyMatrix.connections.length === 0, 'B.1: Self-loop [5, 5] rejected');

// B.2 Normalization & Disconnection
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 0] });
assert(state.puzzles.energyMatrix.connections.length === 1, 'B.2: Connection [1,0] added');
assert(state.puzzles.energyMatrix.connections[0][0] === 0 && state.puzzles.energyMatrix.connections[0][1] === 1, 'B.2: Pair normalized to [0,1]');

state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
assert(state.puzzles.energyMatrix.connections.length === 0, 'B.2: Toggling [0,1] again disconnects wire');

// B.3 Solving Circuit Sequence (0,1) - (1,2) - (2,3)
state = { ...initialState };
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 2] });
assert(state.puzzles.energyMatrix.solved === false, 'B.3: Partial connections (0,1),(1,2) do not solve puzzle');

state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [2, 3] });
assert(state.puzzles.energyMatrix.solved === true, 'B.3: Complete connections (0,1),(1,2),(2,3) solves Energy Matrix');

// B.4 Extra Connections Behavior
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [5, 6] });
assert(state.puzzles.energyMatrix.solved === true, 'B.4: Adding extra connection after solved maintains solved status');

// B.5 Object Payload Format
state = { ...initialState };
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: { nodeA: 0, nodeB: 1 } });
assert(state.puzzles.energyMatrix.connections.length === 1, 'B.5: Object payload {nodeA:0, nodeB:1} works');


// ----------------------------------------------------
// C. SAFE BOX PUZZLE STRESS TESTS
// ----------------------------------------------------
console.log('\n--- C. SafeBox Puzzle Stress Tests ---');

// C.1 Pitch Bounds & Clamping
state = { ...initialState };
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
assert(state.puzzles.safeBox.currentPitch === 440, 'C.1: Valid pitch 440 set');

state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 1150 });
assert(state.puzzles.safeBox.currentPitch === 150, 'C.1: Pitch 1150 wraps to 150 (1150 % 1000)');

state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: -100 });
assert(state.puzzles.safeBox.currentPitch === 900, 'C.1: Negative pitch -100 wraps to 900');

state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 'abc' });
assert(state.puzzles.safeBox.currentPitch === 900, 'C.1: Non-numeric pitch ignored');

// C.2 Pitch Tolerance Window (±5 Hz around 440 Hz)
// Exact match (440 Hz)
state = { ...initialState };
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === true, 'C.2: Exact pitch 440 Hz + combo [15, 42, 88] unlocks safe');

// Upper edge match (445 Hz)
state = { ...initialState };
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 445 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === true, 'C.2: Pitch 445 Hz (+5 Hz upper edge) unlocks safe');

// Lower edge match (435 Hz)
state = { ...initialState };
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 435 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === true, 'C.2: Pitch 435 Hz (-5 Hz lower edge) unlocks safe');

// Upper out-of-tolerance (446 Hz)
state = { ...initialState };
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 446 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === false, 'C.2: Pitch 446 Hz (+6 Hz out of tolerance) fails unlock');

// Lower out-of-tolerance (434 Hz)
state = { ...initialState };
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 434 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === false, 'C.2: Pitch 434 Hz (-6 Hz out of tolerance) fails unlock');

// C.3 Combination Dial Matching
state = { ...initialState };
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 89] });
assert(state.puzzles.safeBox.solved === false, 'C.3: Pitch matched but wrong combination fails unlock');

// C.4 Countdown Timer Dynamics & Solved Freeze
state = { ...initialState };
assert(state.puzzles.safeBox.timerSeconds === 60, 'C.4: Initial timer is 60s');

state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
assert(state.puzzles.safeBox.timerSeconds === 59, 'C.4: Timer ticks down to 59s');

// Solve safeBox and check timer freeze
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === true, 'C.4: Safe box solved');

state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
assert(state.puzzles.safeBox.timerSeconds === 59, 'C.4: Timer FREEZES at 59s when safeBox is solved!');

// C.5 Timer Expiration & Failure Lock
state = { ...initialState, puzzles: { ...initialState.puzzles, safeBox: { ...initialState.puzzles.safeBox, timerSeconds: 1 } } };
state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
assert(state.puzzles.safeBox.timerSeconds === 0, 'C.5: Timer reaches 0s');
assert(state.gameStatus === 'failed', 'C.5: Game status set to failed when timer expires');

state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
assert(state.puzzles.safeBox.timerSeconds === 0, 'C.5: Timer clamped at 0s, cannot go negative');

state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === false, 'C.5: Cannot unlock safe when timer is expired (0s)');


// ----------------------------------------------------
// D. SYSTEM INTEGRATION & ESCAPE VICTORY FLOW
// ----------------------------------------------------
console.log('\n--- D. System Integration & Escape Victory Flow ---');

state = { ...initialState };
assert(state.gameStatus === 'playing', 'D.1: Initial gameStatus is playing');

// Step 1: Solve Hack Terminal
state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
assert(state.puzzles.terminal.solved === true, 'D.1: Step 1 Terminal solved');
assert(state.gameStatus === 'playing', 'D.1: gameStatus still playing after 1 puzzle');

// Step 2: Solve Energy Matrix
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [1, 2] });
state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [2, 3] });
assert(state.puzzles.energyMatrix.solved === true, 'D.1: Step 2 Energy Matrix solved');
assert(state.gameStatus === 'playing', 'D.1: gameStatus still playing after 2 puzzles');

// Step 3: Solve Safe Box
state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
state = gameReducer(state, { type: 'SUBMIT_SAFE_DIAL', payload: [15, 42, 88] });
assert(state.puzzles.safeBox.solved === true, 'D.1: Step 3 Safe Box solved');

// Check victory condition
assert(isAllPuzzlesSolved(state) === true, 'D.1: isAllPuzzlesSolved returns true');
assert(state.gameStatus === 'escaped', 'D.1: ALL 3 PUZZLES SOLVED -> gameStatus transitions to ESCAPED!');

// Step 4: Restart Game
state = gameReducer(state, { type: 'RESET_GAME' });
assert(state.puzzles.terminal.solved === false, 'D.2: Reset clears terminal solved');
assert(state.puzzles.energyMatrix.solved === false, 'D.2: Reset clears energyMatrix solved');
assert(state.puzzles.safeBox.solved === false, 'D.2: Reset clears safeBox solved');
assert(state.gameStatus === 'playing', 'D.2: Reset restores gameStatus to playing');

console.log('\n====================================================');
console.log(`STRESS TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
