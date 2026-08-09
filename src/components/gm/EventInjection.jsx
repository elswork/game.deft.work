import React from 'react';
import { useGame } from '../../context/GameContext';
import { soundEngine } from '../../utils/soundEngine';

export function EventInjection() {
  const { state, actions, dispatch } = useGame();
  const { alarmActive, fogActive, overloadActive } = state.gmEvents;

  const handleToggleAlarm = () => {
    const next = !alarmActive;
    if (actions.toggleHazard) {
      actions.toggleHazard('alarm', next);
    } else if (actions.toggleAlarm) {
      actions.toggleAlarm(next);
      soundEngine.playAlarmSiren(next);
    } else {
      dispatch({ type: 'TOGGLE_HAZARD', payload: { hazard: 'alarm', value: next } });
    }
  };

  const handleToggleFog = () => {
    soundEngine.playClick();
    if (actions.toggleHazard) {
      actions.toggleHazard('fog');
    } else if (actions.toggleFog) {
      actions.toggleFog();
    } else {
      dispatch({ type: 'TOGGLE_HAZARD', payload: 'fog' });
    }
  };

  const handleToggleOverload = () => {
    const next = !overloadActive;
    if (actions.toggleHazard) {
      actions.toggleHazard('overload', next);
    } else if (actions.toggleOverload) {
      actions.toggleOverload(next);
      if (next) soundEngine.playOverloadGlitch();
    } else {
      dispatch({ type: 'TOGGLE_HAZARD', payload: { hazard: 'overload', value: next } });
    }
  };

  const handleClearAll = () => {
    soundEngine.playClick();
    if (actions.clearHazards) {
      actions.clearHazards();
    } else {
      dispatch({ type: 'CLEAR_HAZARDS' });
    }
  };

  return (
    <div className="event-injection-panel" style={styles.container}>
      <div style={styles.headerRow}>
        <h3 style={styles.title}>🚨 ENVIRONMENTAL HAZARD CONTROLS</h3>
        {(alarmActive || fogActive || overloadActive) && (
          <button onClick={handleClearAll} style={styles.clearBtn}>CLEAR ALL HAZARDS</button>
        )}
      </div>

      <div style={styles.hazardBtnGroup}>
        <button
          onClick={handleToggleAlarm}
          style={{
            ...styles.hazardBtn,
            background: alarmActive ? '#ef4444' : 'transparent',
            color: alarmActive ? '#fff' : '#ef4444',
            borderColor: '#ef4444'
          }}
        >
          {alarmActive ? '⚠️ STOP ALARM SIREN' : '🚨 TRIGGER ALARM SIREN'}
        </button>

        <button
          onClick={handleToggleFog}
          style={{
            ...styles.hazardBtn,
            background: fogActive ? '#a855f7' : 'transparent',
            color: fogActive ? '#fff' : '#a855f7',
            borderColor: '#a855f7'
          }}
        >
          {fogActive ? '🌫️ CLEAR FOG OVERLAY' : '🌫️ INJECT FOG OVERLAY'}
        </button>

        <button
          onClick={handleToggleOverload}
          style={{
            ...styles.hazardBtn,
            background: overloadActive ? '#00f0ff' : 'transparent',
            color: overloadActive ? '#000' : '#00f0ff',
            borderColor: '#00f0ff'
          }}
        >
          {overloadActive ? '⚡ STOP OVERLOAD GLITCH' : '⚡ TRIGGER OVERLOAD GLITCH'}
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    background: 'rgba(0, 0, 0, 0.3)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '8px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: { margin: 0, fontSize: '0.85rem', color: 'var(--text-main, #ffffff)', letterSpacing: '0.5px' },
  clearBtn: { background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#ef4444', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 'bold' },
  hazardBtnGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
  hazardBtn: { border: '1px solid', padding: '10px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', letterSpacing: '1px' }
};
