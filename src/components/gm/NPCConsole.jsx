import React, { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { soundEngine } from '../../utils/soundEngine';

export function NPCConsole() {
  const { state, actions, dispatch } = useGame();
  const [speaker, setSpeaker] = useState('AI Guide');
  const [npcInput, setNpcInput] = useState('');

  const handleSendNpc = (msgToSend) => {
    const text = (msgToSend !== undefined ? msgToSend : npcInput).trim();
    if (!text) return;
    soundEngine.playClick();
    if (actions.broadcastNpc) {
      actions.broadcastNpc(text, speaker);
    } else if (actions.setNpcDialogue) {
      const fullText = text.includes(':') ? text : `${speaker}: ${text}`;
      actions.setNpcDialogue(fullText);
    } else {
      dispatch({ type: 'BROADCAST_NPC', payload: { message: text, speaker } });
    }
    setNpcInput('');
  };

  const handleClear = () => {
    soundEngine.playClick();
    if (actions.broadcastNpc) {
      actions.broadcastNpc('');
    } else if (actions.setNpcDialogue) {
      actions.setNpcDialogue('');
    } else {
      dispatch({ type: 'BROADCAST_NPC', payload: '' });
    }
  };

  return (
    <div className="npc-console-panel" style={styles.container}>
      <div style={styles.headerRow}>
        <h3 style={styles.title}>🗣️ NPC NARRATIVE BROADCAST</h3>
        {state.gmEvents.npcDialogue && (
          <button onClick={handleClear} style={styles.clearBtn}>CLEAR BROADCAST</button>
        )}
      </div>

      <div style={styles.speakerRow}>
        {['AI Guide', 'Security', 'Glitch Entity'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => { soundEngine.playClick(); setSpeaker(s); }}
            style={{
              ...styles.speakerBtn,
              background: speaker === s ? 'var(--accent, #00f0ff)' : 'transparent',
              color: speaker === s ? 'var(--bg-color, #0a0a16)' : 'var(--text-muted, #94a3b8)'
            }}
          >
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); handleSendNpc(); }} style={{ display: 'flex', gap: '6px' }}>
        <input
          type="text"
          value={npcInput}
          onChange={(e) => setNpcInput(e.target.value)}
          placeholder={`Send message as ${speaker}...`}
          style={styles.textInput}
        />
        <button type="submit" style={styles.sendBtn}>BROADCAST</button>
      </form>

      {/* Preset Broadcast Options */}
      <div style={styles.presetsRow}>
        <button
          type="button"
          onClick={() => handleSendNpc('Security grid integrity failing! Evacuate sector immediately.')}
          style={styles.presetTag}
        >
          🚨 Security Alert
        </button>
        <button
          type="button"
          onClick={() => handleSendNpc('Re-routing emergency power to energy matrix core.')}
          style={styles.presetTag}
        >
          ⚡ Power Route
        </button>
        <button
          type="button"
          onClick={() => handleSendNpc('Acoustic lock resonance detected. Standby for unlock frequency.')}
          style={styles.presetTag}
        >
          🔒 Vault Resonance
        </button>
      </div>

      {state.gmEvents.npcDialogue && (
        <div style={styles.previewBox}>
          <span style={{ fontSize: '0.7rem', color: '#38bdf8' }}>ACTIVE TRANSMISSION:</span>
          <div style={styles.previewText}>{state.gmEvents.npcDialogue}</div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { background: 'rgba(0, 0, 0, 0.3)', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: { margin: 0, fontSize: '0.85rem', color: 'var(--text-main, #ffffff)', letterSpacing: '0.5px' },
  clearBtn: { background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#ef4444', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 'bold' },
  speakerRow: { display: 'flex', gap: '6px' },
  speakerBtn: { border: '1px solid var(--border-color, rgba(255,255,255,0.1))', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' },
  textInput: { flex: 1, background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', color: 'var(--text-main, #ffffff)', padding: '8px', borderRadius: '6px', fontFamily: 'inherit', fontSize: '0.8rem' },
  sendBtn: { background: 'var(--accent, #00f0ff)', color: 'var(--bg-color, #0a0a16)', border: 'none', padding: '8px 12px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit' },
  presetsRow: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  presetTag: { background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', color: 'var(--text-muted, #94a3b8)', padding: '3px 8px', borderRadius: '4px', fontSize: '0.7rem', cursor: 'pointer' },
  previewBox: { background: 'rgba(56, 189, 248, 0.1)', border: '1px solid #38bdf8', padding: '8px', borderRadius: '6px', marginTop: '4px' },
  previewText: { fontSize: '0.8rem', color: '#ffffff', marginTop: '2px', fontWeight: 'bold' }
};
