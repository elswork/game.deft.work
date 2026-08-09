import React from 'react';
import { useGame } from '../../context/GameContext';

export function HazardOverlay() {
  const { state } = useGame();
  const { alarmActive, fogActive, overloadActive } = state.gmEvents;

  if (!alarmActive && !fogActive && !overloadActive) return null;

  return (
    <div className="hazard-overlay-layer" style={styles.layer}>
      {/* Alarm Red Strobe */}
      {alarmActive && (
        <div className="alarm-strobe" style={styles.alarmStrobe} />
      )}

      {/* Fog Overlay */}
      {fogActive && (
        <div className="fog-overlay" style={styles.fogOverlay}>
          <div style={styles.fogCloud1} />
          <div style={styles.fogCloud2} />
        </div>
      )}

      {/* Overload Glitch Lines */}
      {overloadActive && (
        <div className="overload-glitch" style={styles.overloadGlitch}>
          <div style={styles.scanline} />
          <div style={styles.glitchLine} />
        </div>
      )}
    </div>
  );
}

const styles = {
  layer: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
    zIndex: 999
  },
  alarmStrobe: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(circle, rgba(255, 0, 0, 0.25) 0%, rgba(255, 0, 0, 0) 80%)',
    animation: 'alarmPulse 0.8s infinite alternate'
  },
  fogOverlay: {
    position: 'absolute',
    inset: 0,
    background: 'rgba(200, 210, 230, 0.08)',
    backdropFilter: 'blur(2px)'
  },
  fogCloud1: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    background: 'radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.1), transparent 60%)'
  },
  fogCloud2: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    background: 'radial-gradient(circle at 70% 70%, rgba(255, 255, 255, 0.1), transparent 60%)'
  },
  overloadGlitch: {
    position: 'absolute',
    inset: 0,
    background: 'repeating-linear-gradient(0deg, rgba(0, 255, 255, 0.03), rgba(0, 255, 255, 0.03) 2px, transparent 2px, transparent 4px)'
  },
  scanline: {
    position: 'absolute',
    width: '100%',
    height: '4px',
    background: 'rgba(0, 240, 255, 0.4)',
    top: '40%',
    boxShadow: '0 0 10px #00f0ff'
  },
  glitchLine: {
    position: 'absolute',
    width: '100%',
    height: '2px',
    background: 'rgba(255, 0, 128, 0.5)',
    top: '70%',
    boxShadow: '0 0 10px #ff0080'
  }
};
