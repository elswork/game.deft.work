import { initialState, gameReducer as prodGameReducer, checkHotspot, isAllPuzzlesSolved } from '../../src/context/GameContext.js';
import { soundEngine } from '../../src/utils/soundEngine.js';

export const INITIAL_STATE = initialState;
export { checkHotspot, isAllPuzzlesSolved };

export const soundEngineMock = {
  history: [],
  reset() {
    this.history = [];
  },
  setMuted(muted) {
    soundEngine.setMuted(muted);
  },
  isMuted() {
    return soundEngine.isMuted();
  },
  playClick() {
    soundEngine.playClick();
  },
  playBeep(frequency = 800) {
    soundEngine.playBeep(frequency);
  },
  playSuccess() {
    soundEngine.playSuccess();
  },
  playFailure() {
    soundEngine.playFailure();
  },
  playAlarmSiren(active) {
    soundEngine.playAlarmSiren(active);
  },
  playOverloadGlitch() {
    soundEngine.playOverloadGlitch();
  },
  playPitchTone(freq) {
    soundEngine.playPitchTone(freq);
  },
  playVictoryFanfare() {
    soundEngine.playVictoryFanfare();
  }
};

// Wire soundEngine.onEvent to record history for soundEngineMock test assertions
soundEngine.onEvent((evt) => {
  soundEngineMock.history.push(evt);
});

export function gameReducer(state, action) {
  return prodGameReducer(state, action);
}
