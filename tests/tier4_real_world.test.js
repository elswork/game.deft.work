import assert from 'node:assert/strict';
import { INITIAL_STATE, gameReducer, soundEngineMock, checkHotspot, isAllPuzzlesSolved } from './mocks/gameEngineMock.js';

export function runTier4Tests() {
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

  test('T4.1: Complete End-to-End Escape Room Walkthrough (Start to Victory)', () => {
    // -------------------------------------------------------------
    // PHASE 1: GAME INITIALIZATION
    // -------------------------------------------------------------
    let state = INITIAL_STATE;
    assert.equal(state.role, 'analyst');
    assert.equal(state.theme, 'tech');
    assert.equal(state.puzzles.terminal.solved, false);
    assert.equal(state.puzzles.energyMatrix.solved, false);
    assert.equal(state.puzzles.safeBox.solved, false);
    assert.equal(isAllPuzzlesSolved(state), false);

    // -------------------------------------------------------------
    // PHASE 2: ANALYST DISCOVERS CLUES
    // -------------------------------------------------------------
    // Analyst checks wall blueprints and sector notes
    const terminalCodeClue = state.puzzles.terminal.code; // '7492'
    const safeCombinationClue = state.puzzles.safeBox.combination; // [15, 42, 88]
    const targetPitchClue = state.puzzles.safeBox.targetPitch; // 440
    assert.equal(terminalCodeClue, '7492');

    // -------------------------------------------------------------
    // PHASE 3: HACKER SOLVES HACK TERMINAL (PUZZLE 1)
    // -------------------------------------------------------------
    // Switch role to Hacker
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });
    assert.equal(state.role, 'hacker');

    // Move player avatar from (1,1) to Terminal hotspot at (3,5)
    state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: 2, dy: 4 } });
    assert.equal(state.player.x, 3);
    assert.equal(state.player.y, 5);
    assert.equal(checkHotspot(state.player.x, state.player.y), 'terminal');

    // Hacker opens keypad modal and enters code '7492'
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: terminalCodeClue });
    assert.equal(state.puzzles.terminal.solved, true);
    assert.equal(soundEngineMock.history.some(h => h.type === 'success'), true);

    // -------------------------------------------------------------
    // PHASE 4: GM MONITORS PROGRESS & INJECTS HAZARD
    // -------------------------------------------------------------
    // Switch to GM role
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'gm' });
    assert.equal(state.role, 'gm');

    // GM verifies 1/3 progress and activates Overload glitch hazard
    state = gameReducer(state, { type: 'TOGGLE_GM_EVENT', payload: 'overload' });
    assert.equal(state.gmEvents.overloadActive, true);
    assert.equal(soundEngineMock.history.some(h => h.type === 'overloadGlitch'), true);

    // -------------------------------------------------------------
    // PHASE 5: HACKER SOLVES ENERGY MATRIX (PUZZLE 2)
    // -------------------------------------------------------------
    // Switch back to Hacker
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });

    // Move avatar to Energy Matrix hotspot at (7,2)
    state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: 4, dy: -3 } });
    assert.equal(state.player.x, 7);
    assert.equal(state.player.y, 2);
    assert.equal(checkHotspot(state.player.x, state.player.y), 'energyMatrix');

    // Connect node graph wires: [0,1], [1,2], [2,3]
    state = gameReducer(state, { type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 0, nodeB: 1 } });
    state = gameReducer(state, { type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 1, nodeB: 2 } });
    state = gameReducer(state, { type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 2, nodeB: 3 } });

    assert.equal(state.puzzles.energyMatrix.solved, true);

    // -------------------------------------------------------------
    // PHASE 6: GM BROADCASTS DIALOGUE & HINT
    // -------------------------------------------------------------
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'gm' });
    state = gameReducer(state, {
      type: 'BROADCAST_NPC_DIALOGUE',
      payload: 'AI Guide: Final safe box unlocked. Align audio frequency to 440Hz!'
    });
    assert.equal(state.gmEvents.npcDialogue, 'AI Guide: Final safe box unlocked. Align audio frequency to 440Hz!');

    // -------------------------------------------------------------
    // PHASE 7: HACKER SOLVES SAFE BOX (PUZZLE 3)
    // -------------------------------------------------------------
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });

    // Move avatar to Safe Box hotspot at (8,8)
    state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: 1, dy: 6 } });
    assert.equal(state.player.x, 8);
    assert.equal(state.player.y, 8);
    assert.equal(checkHotspot(state.player.x, state.player.y), 'safeBox');

    // Hacker tunes safe dial to match target pitch (440Hz)
    state = gameReducer(state, { type: 'SET_SAFE_DIAL_PITCH', payload: targetPitchClue });
    assert.equal(state.puzzles.safeBox.currentPitch, 440);

    // Hacker inputs combination sequence [12, 34, 56]
    state = gameReducer(state, { type: 'SUBMIT_SAFE_COMBINATION', payload: safeCombinationClue });
    assert.equal(state.puzzles.safeBox.solved, true);

    // -------------------------------------------------------------
    // PHASE 8: ESCAPE VICTORY & FANFARE
    // -------------------------------------------------------------
    assert.equal(isAllPuzzlesSolved(state), true);
    soundEngineMock.playVictoryFanfare();
    assert.equal(soundEngineMock.history.some(h => h.type === 'victoryFanfare'), true);

    // -------------------------------------------------------------
    // PHASE 9: REPLAYABILITY & THEME SWAP RESET
    // -------------------------------------------------------------
    state = gameReducer(state, { type: 'RESTART_GAME' });
    state = gameReducer(state, { type: 'SET_THEME', payload: 'magic' });
    assert.equal(state.theme, 'magic');
    assert.equal(state.puzzles.terminal.solved, false);
    assert.equal(isAllPuzzlesSolved(state), false);
  });

  return testResults;
}
