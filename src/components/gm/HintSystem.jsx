import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { soundEngine } from '../../utils/soundEngine';

export function HintSystem() {
  const { state, actions, dispatch } = useGame();
  const [hintInput, setHintInput] = useState('');

  const isFrustrated = state.frustrationFlagged || state.puzzles.terminal.attempts >= 3;

  const handleSendHint = (textToSend) => {
    const text = (textToSend !== undefined ? textToSend : hintInput).trim();
    if (!text) return;
    soundEngine.playClick();
    if (actions.sendHint) {
      actions.sendHint(text, 'gm');
    } else {
      dispatch({ type: 'SEND_HINT', payload: { text, type: 'gm' } });
    }
    setHintInput('');
  };

  return (
    <div className="hint-system-panel" style={styles.container}>
      <h3 style={styles.title}>💡 ADAPTIVE & MANUAL HINT INJECTION</h3>

      {isFrustrated && (
        <div className="frustration-notice" style={styles.frustrationNotice}>
          <span>⚡ FRUSTRATION DETECTED! Suggest sending hint:</span>
          <div style={styles.presetGroup}>
            <button
              type="button"
              onClick={() => handleSendHint(`Passcode is scrawled in Sector Alpha: ${state.puzzles.terminal.code}`)}
              style={styles.presetBtn}
            >
              Send Terminal Code
            </button>
            <button
              type="button"
              onClick={() => handleSendHint('Connect energy matrix sequentially: Node 0 -> Node 1 -> Node 2 -> Node 3')}
              style={styles.presetBtn}
            >
              Send Wire Diagram
            </button>
            <button
              type="button"
              onClick={() => handleSendHint(`Tune dial pitch to ${state.puzzles.safeBox.targetPitch} Hz`)}
              style={styles.presetBtn}
            >
              Send Pitch Clue
            </button>
          </div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); handleSendHint(); }} style={{ display: 'flex', gap: '6px' }}>
        <input
          type="text"
          value={hintInput}
          onChange={(e) => setHintInput(e.target.value)}
          placeholder="Inject custom hint to players..."
          style={styles.textInput}
        />
        <button type="submit" style={styles.sendBtn}>HINT</button>
      </form>

      {/* Hint Stream History */}
      {state.gmEvents.hintsSent.length > 0 && (
        <div style={styles.historyBox}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #94a3b8)' }}>
            SENT HINTS HISTORY ({state.gmEvents.hintsSent.length})
          </span>
          <div style={styles.historyList}>
            {state.gmEvents.hintsSent.slice(-3).map((hint, idx) => (
              <div key={hint.id || idx} style={styles.historyItem}>
                <span style={{ color: 'var(--accent, #00f0ff)' }}>[{hint.timestamp}]</span> {hint.text}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { background: 'rgba(0, 0, 0, 0.3)', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' },
  title: { margin: 0, fontSize: '0.85rem', color: 'var(--text-main, #ffffff)', letterSpacing: '0.5px' },
  frustrationNotice: { background: 'rgba(245, 158, 11, 0.15)', border: '1px solid #f59e0b', color: '#f59e0b', padding: '8px', borderRadius: '6px', fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '6px' },
  presetGroup: { display: 'flex', gap: '4px', flexWrap: 'wrap' },
  presetBtn: { background: '#f59e0b', color: '#000', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold', cursor: 'pointer' },
  textInput: { flex: 1, background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', color: 'var(--text-main, #ffffff)', padding: '8px', borderRadius: '6px', fontFamily: 'inherit', fontSize: '0.8rem' },
  sendBtn: { background: 'var(--accent, #00f0ff)', color: 'var(--bg-color, #0a0a16)', border: 'none', padding: '8px 12px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit' },
  historyBox: { display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' },
  historyList: { display: 'flex', flexDirection: 'column', gap: '4px' },
  historyItem: { fontSize: '0.75rem', background: 'rgba(255, 255, 255, 0.04)', padding: '4px 6px', borderRadius: '4px' }
};
