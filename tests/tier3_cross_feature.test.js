import assert from 'node:assert/strict';
import { INITIAL_STATE, gameReducer, soundEngineMock } from './mocks/gameEngineMock.js';

export function runTier3Tests() {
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

  // --- CROSS-FEATURE SCENARIOS ---

  test('T3.1: GM Alarm Siren active while Hacker solves Terminal keypad', () => {
    // 1. GM activates Alarm Siren
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'alarm' });
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(soundEngineMock.history[0].type, 'alarmSiren');

    // 2. Role set to Hacker
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });
    assert.equal(state.role, 'hacker');

    // 3. Hacker submits correct passcode
    state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
    assert.equal(state.puzzles.terminal.solved, true);

    // 4. Verify Alarm remains active AND Success sound was triggered
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(soundEngineMock.history.some(h => h.type === 'success'), true);
  });

  test('T3.2: 30-Second Map Regeneration during active Puzzle Interaction', () => {
    // 1. Hacker interacts with Energy Matrix
    let state = gameReducer(INITIAL_STATE, {
      type: 'TOGGLE_MATRIX_CONNECTION', payload: { nodeA: 0, nodeB: 1 }
    });
    assert.deepEqual(state.puzzles.energyMatrix.connections, [[0, 1]]);

    // 2. Map Morph timer hits 0 (re-generation triggered)
    state = { ...state, map: { ...state.map, morphTimer: 1 } };
    state = gameReducer(state, { type: 'TICK_MAP_REGEN' });

    // 3. Verify matrix connection state is preserved post-morph
    assert.deepEqual(state.puzzles.energyMatrix.connections, [[0, 1]]);
    assert.equal(state.map.morphTimer, 30);
    assert.equal(state.map.morphCount, 1);
  });

  test('T3.3: Role Switch while Safe Box countdown timer is running', () => {
    // 1. Safe Box timer ticks down 5 seconds in Hacker view
    let state = INITIAL_STATE;
    for (let i = 0; i < 5; i++) {
      state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
    }
    assert.equal(state.puzzles.safeBox.timerSeconds, 55);

    // 2. Switch role to Analyst to check clues
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'analyst' });
    assert.equal(state.role, 'analyst');

    // 3. Timer ticks 5 more seconds
    for (let i = 0; i < 5; i++) {
      state = gameReducer(state, { type: 'TICK_SAFE_TIMER' });
    }
    assert.equal(state.puzzles.safeBox.timerSeconds, 50);

    // 4. Switch role back to Hacker
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });
    assert.equal(state.puzzles.safeBox.timerSeconds, 50);
  });

  test('T3.4: Visual Theme Change while GM Hazard overlays (Alarm + Fog + Overload) are active', () => {
    // 1. GM turns on all 3 hazard overlays
    let state = gameReducer(INITIAL_STATE, { type: 'TOGGLE_GM_EVENT', payload: 'alarm' });
    state = gameReducer(state, { type: 'TOGGLE_GM_EVENT', payload: 'fog' });
    state = gameReducer(state, { type: 'TOGGLE_GM_EVENT', payload: 'overload' });
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(state.gmEvents.fogActive, true);
    assert.equal(state.gmEvents.overloadActive, true);

    // 2. Change visual theme from Tech to Magic
    state = gameReducer(state, { type: 'SET_THEME', payload: 'magic' });
    assert.equal(state.theme, 'magic');

    // 3. Verify all 3 hazard events remain active under new theme skin
    assert.equal(state.gmEvents.alarmActive, true);
    assert.equal(state.gmEvents.fogActive, true);
    assert.equal(state.gmEvents.overloadActive, true);
  });

  test('T3.5: Frustration Detection -> GM Adaptive Hint Injection -> Player HUD Notification', () => {
    let state = INITIAL_STATE;

    // 1. Hacker fails terminal 3 times
    for (let i = 0; i < 3; i++) {
      state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '0000' });
    }
    assert.equal(state.frustrationFlagged, true);

    // 2. Switch to GM view, GM detects frustration flag and sends adaptive hint
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'gm' });
    state = gameReducer(state, {
      type: 'SEND_GM_HINT',
      payload: 'Adaptive Hint: Terminal passcode is written in sector notes (7492)'
    });

    // 3. Verify hint registered in state & beep sound recorded
    assert.equal(state.gmEvents.hintsSent.length, 1);
    assert.ok(state.gmEvents.hintsSent[0].text.includes('7492'));
    assert.equal(soundEngineMock.history.some(h => h.type === 'beep'), true);

    // 4. Switch back to Analyst view and verify hint delivery
    state = gameReducer(state, { type: 'SET_ROLE', payload: 'analyst' });
    assert.equal(state.gmEvents.hintsSent.length, 1);
  });

  test('T3.6: Concurrent Web Audio API SFX synth event sequencing', () => {
    // Trigger alarm, pitch tone, beep, click, and success sound in rapid succession
    soundEngineMock.playAlarmSiren(true);
    soundEngineMock.playPitchTone(440);
    soundEngineMock.playBeep(800);
    soundEngineMock.playClick();
    soundEngineMock.playSuccess();

    assert.equal(soundEngineMock.history.length, 5);
    assert.equal(soundEngineMock.history[0].type, 'alarmSiren');
    assert.equal(soundEngineMock.history[1].type, 'pitchTone');
    assert.equal(soundEngineMock.history[2].type, 'beep');
    assert.equal(soundEngineMock.history[3].type, 'click');
    assert.equal(soundEngineMock.history[4].type, 'success');
  });

  return testResults;
}
