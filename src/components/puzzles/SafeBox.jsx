import React, { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext.js';
import { soundEngine } from '../../utils/soundEngine.js';

export function SafeBox({ isOpen = true, role: propRole, onClose, onSolved }) {
  const { state, actions } = useGame();
  const currentRole = propRole || state.role;
  const safeBoxState = state.puzzles.safeBox;

  // Local state for tumbler combination dials [tumbler1, tumbler2, tumbler3]
  const [tumblers, setTumblers] = useState(safeBoxState.combination || [15, 42, 88]);
  const [feedback, setFeedback] = useState(null);

  const currentPitch = safeBoxState.currentPitch !== undefined ? safeBoxState.currentPitch : 200;
  const targetPitch = safeBoxState.targetPitch !== undefined ? safeBoxState.targetPitch : 440;
  const pitchDelta = Math.abs(currentPitch - targetPitch);
  const isPitchInTune = pitchDelta <= 5;

  // Countdown timer effect
  useEffect(() => {
    if (!isOpen || safeBoxState.solved || safeBoxState.timerSeconds <= 0) return;

    const timer = setInterval(() => {
      actions.tickSafeTimer();
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, safeBoxState.solved, safeBoxState.timerSeconds, actions]);

  if (!isOpen) return null;

  // Pitch slider handler
  const handlePitchChange = (e) => {
    const val = parseInt(e.target.value, 10);
    actions.updateSafePitch(val);
  };

  const handleTestTone = () => {
    soundEngine.playPitchTone(currentPitch);
  };

  // Tumbler adjustment
  const adjustTumbler = (idx, delta) => {
    soundEngine.playClick();
    setTumblers((prev) => {
      const next = [...prev];
      let val = (next[idx] + delta) % 100;
      if (val < 0) val += 100;
      next[idx] = val;
      return next;
    });
  };

  // Submit combination and check pitch lock
  const handleSubmit = () => {
    if (safeBoxState.solved) return;

    if (safeBoxState.timerSeconds <= 0) {
      soundEngine.playFailure();
      setFeedback({ type: 'error', msg: 'VAULT LOCKOUT: Timer expired!' });
      return;
    }

    actions.submitSafeDial(tumblers);

    const targetCombo = safeBoxState.combination || [15, 42, 88];
    const isComboMatched =
      Array.isArray(tumblers) &&
      tumblers.length === targetCombo.length &&
      tumblers.every((val, i) => val === targetCombo[i]);

    if (isPitchInTune && isComboMatched) {
      soundEngine.playVictoryFanfare();
      setFeedback({ type: 'success', msg: '🎉 VAULT OPENED! REINFORCED SAFE UNLOCKED!' });
      if (onSolved) onSolved();
    } else {
      soundEngine.playFailure();
      if (!isPitchInTune && !isComboMatched) {
        setFeedback({ type: 'error', msg: '❌ UNLOCK FAILED: Pitch out of tune & wrong combination!' });
      } else if (!isPitchInTune) {
        setFeedback({ type: 'error', msg: '❌ UNLOCK FAILED: Pitch resonance out of tune (±5 Hz required)!' });
      } else {
        setFeedback({ type: 'error', msg: '❌ UNLOCK FAILED: Combination tumbler values incorrect!' });
      }
    }
  };

  return (
    <div className="safebox-backdrop" style={styles.backdrop} onClick={onClose}>
      <div
        className="safebox-modal-content glass-panel"
        style={{
          ...styles.modalContent,
          borderColor: safeBoxState.solved ? '#00ff80' : 'var(--accent, #00f0ff)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.4rem' }}>🔒</span>
            <h3 style={styles.title}>SAFE BOX VAULT LOCK</h3>
          </div>
          {onClose && (
            <button style={styles.closeBtn} onClick={onClose} aria-label="Close modal">
              ✕
            </button>
          )}
        </div>

        {/* Status Bar */}
        <div style={styles.statusBar}>
          <div style={styles.timerBox}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)' }}>COUNTDOWN TIMER:</span>
            <span
              style={{
                ...styles.timerValue,
                color: safeBoxState.solved
                  ? '#00ff80'
                  : safeBoxState.timerSeconds < 15
                  ? '#ef4444'
                  : 'var(--accent, #00f0ff)'
              }}
            >
              {safeBoxState.timerSeconds}s
            </span>
          </div>
          <div style={styles.statusBadge}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)' }}>VAULT STATUS:</span>
            <span
              style={{
                fontWeight: 'bold',
                color: safeBoxState.solved
                  ? '#00ff80'
                  : safeBoxState.timerSeconds <= 0
                  ? '#ef4444'
                  : '#ff9900'
              }}
            >
              {safeBoxState.solved ? 'UNLOCKED' : safeBoxState.timerSeconds <= 0 ? 'LOCKED OUT' : 'DIAL LOCKED'}
            </span>
          </div>
        </div>

        {/* View Mode: Analyst Intel vs Hacker Controls */}
        {currentRole === 'analyst' ? (
          <div style={styles.analystSection}>
            <h4 style={styles.sectionHeading}>📜 ANALYST ACOUSTIC BLUEPRINT & CLUES</h4>

            <div style={styles.infoCard}>
              <div style={styles.infoRow}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted, #94a3b8)' }}>Target Resonance Pitch:</span>
                <strong style={{ color: '#00f0ff', fontSize: '1.1rem' }}>{targetPitch} Hz (A4 Concert)</strong>
              </div>
              <p style={styles.infoDesc}>
                Communicate this frequency to Hacker P2! The dial frequency must be tuned within ±5 Hz of this pitch.
              </p>
            </div>

            <div style={styles.infoCard}>
              <div style={styles.infoRow}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted, #94a3b8)' }}>Combination Blueprint:</span>
                <strong style={{ color: '#00ff80', fontSize: '1.2rem', letterSpacing: '2px' }}>
                  {safeBoxState.combination ? safeBoxState.combination.join(' - ') : '15 - 42 - 88'}
                </strong>
              </div>
              <p style={styles.infoDesc}>
                3-Tumbler Dial Sequence scrawled on physical vault documentation.
              </p>
            </div>

            <button
              style={styles.actionBtn}
              onClick={() => {
                soundEngine.playBeep(600);
                const comboStr = safeBoxState.combination ? safeBoxState.combination.join('-') : '15-42-88';
                actions.sendHint(`[ANALYST INTEL] Safe Box target pitch = ${targetPitch} Hz, Combination = ${comboStr}.`, 'analyst');
              }}
            >
              📡 BROADCAST INTEL CLUE TO HACKER HUD
            </button>
          </div>
        ) : (
          <div style={styles.hackerSection}>
            {/* Audio Pitch Tuner */}
            <div style={styles.controlBox}>
              <div style={styles.controlHeader}>
                <span>🎵 ACOUSTIC PITCH FREQUENCY TUNER</span>
                <span style={{ color: isPitchInTune ? '#00ff80' : '#ff9900', fontSize: '0.8rem' }}>
                  {isPitchInTune ? 'MATCHED (±5Hz)' : `DELTA: ${pitchDelta} Hz`}
                </span>
              </div>

              <div style={styles.tunerRow}>
                <input
                  type="range"
                  min="100"
                  max="1000"
                  step="1"
                  value={currentPitch}
                  onChange={handlePitchChange}
                  style={styles.slider}
                  disabled={safeBoxState.solved || safeBoxState.timerSeconds <= 0}
                />
                <span style={styles.pitchFreqDisplay}>{currentPitch} Hz</span>
              </div>

              {/* Pitch Visual Meter */}
              <div style={styles.meterContainer}>
                <div
                  style={{
                    ...styles.meterFill,
                    width: `${Math.min(100, (currentPitch / 1000) * 100)}%`,
                    background: isPitchInTune ? '#00ff80' : 'var(--accent, #00f0ff)'
                  }}
                />
              </div>

              <button
                style={styles.toneBtn}
                onClick={handleTestTone}
                disabled={safeBoxState.timerSeconds <= 0}
              >
                🔊 PLAY RESONANCE TONE ({currentPitch} Hz)
              </button>
            </div>

            {/* Tumbler Dials */}
            <div style={styles.controlBox}>
              <div style={styles.controlHeader}>
                <span>🔢 3-TUMBLER COMBINATION DIALS</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)' }}>VALUE RANGE [00 - 99]</span>
              </div>

              <div style={styles.tumblerRow}>
                {tumblers.map((val, idx) => (
                  <div key={idx} style={styles.tumblerCard}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #94a3b8)' }}>TUMBLER {idx + 1}</span>
                    <button
                      style={styles.dialStepBtn}
                      onClick={() => adjustTumbler(idx, 1)}
                      disabled={safeBoxState.solved || safeBoxState.timerSeconds <= 0}
                    >
                      ▲
                    </button>
                    <div style={styles.tumblerDisplay}>
                      {String(val).padStart(2, '0')}
                    </div>
                    <button
                      style={styles.dialStepBtn}
                      onClick={() => adjustTumbler(idx, -1)}
                      disabled={safeBoxState.solved || safeBoxState.timerSeconds <= 0}
                    >
                      ▼
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Unlock Button & Feedback */}
            <button
              style={{
                ...styles.unlockBtn,
                opacity: safeBoxState.solved || safeBoxState.timerSeconds <= 0 ? 0.6 : 1,
                cursor: safeBoxState.solved || safeBoxState.timerSeconds <= 0 ? 'not-allowed' : 'pointer'
              }}
              onClick={handleSubmit}
              disabled={safeBoxState.solved || safeBoxState.timerSeconds <= 0}
            >
              {safeBoxState.solved ? '✅ VAULT SOLVED & OPEN' : '🔓 ENGAGE VAULT UNLOCK'}
            </button>

            {feedback && (
              <div
                style={{
                  ...styles.feedbackBox,
                  background: feedback.type === 'success' ? 'rgba(0, 255, 128, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                  borderColor: feedback.type === 'success' ? '#00ff80' : '#ef4444',
                  color: feedback.type === 'success' ? '#00ff80' : '#ef4444'
                }}
              >
                {feedback.msg}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0, 0, 0, 0.8)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: '16px'
  },
  modalContent: {
    background: 'rgba(15, 23, 42, 0.92)',
    backdropFilter: 'blur(16px)',
    border: '2px solid var(--accent, #00f0ff)',
    boxShadow: '0 0 30px rgba(0, 240, 255, 0.25)',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '500px',
    padding: '20px',
    color: 'var(--text-main, #ffffff)',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    boxSizing: 'border-box'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    paddingBottom: '10px'
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
    color: 'var(--accent, #00f0ff)',
    letterSpacing: '1px'
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: '1.2rem',
    cursor: 'pointer'
  },
  statusBar: {
    display: 'flex',
    justifyContent: 'space-between',
    background: 'rgba(0, 0, 0, 0.4)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '8px',
    padding: '10px 14px'
  },
  timerBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  timerValue: {
    fontFamily: 'monospace',
    fontSize: '1.2rem',
    fontWeight: 'bold'
  },
  statusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  analystSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  sectionHeading: {
    margin: 0,
    fontSize: '0.9rem',
    color: 'var(--accent, #00f0ff)'
  },
  infoCard: {
    background: 'rgba(0, 0, 0, 0.3)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '8px',
    padding: '12px'
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '6px'
  },
  infoDesc: {
    margin: 0,
    fontSize: '0.8rem',
    color: 'var(--text-muted, #94a3b8)',
    lineHeight: '1.4'
  },
  actionBtn: {
    background: 'var(--accent, #00f0ff)',
    color: '#000',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '6px',
    fontWeight: 'bold',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  hackerSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  controlBox: {
    background: 'rgba(0, 0, 0, 0.3)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '8px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  controlHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.85rem',
    fontWeight: 'bold',
    color: 'var(--accent, #00f0ff)'
  },
  tunerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  slider: {
    flex: 1,
    accentColor: 'var(--accent, #00f0ff)',
    cursor: 'pointer'
  },
  pitchFreqDisplay: {
    fontFamily: 'monospace',
    fontWeight: 'bold',
    fontSize: '1rem',
    minWidth: '65px',
    textAlign: 'right'
  },
  meterContainer: {
    width: '100%',
    height: '8px',
    background: '#000',
    borderRadius: '4px',
    overflow: 'hidden',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))'
  },
  meterFill: {
    height: '100%',
    transition: 'all 0.15s ease'
  },
  toneBtn: {
    background: 'rgba(0, 240, 255, 0.15)',
    border: '1px solid var(--accent, #00f0ff)',
    color: 'var(--accent, #00f0ff)',
    padding: '8px',
    borderRadius: '6px',
    fontWeight: 'bold',
    fontSize: '0.8rem',
    cursor: 'pointer'
  },
  tumblerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '10px'
  },
  tumblerCard: {
    flex: 1,
    background: 'rgba(0, 0, 0, 0.4)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '6px',
    padding: '8px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px'
  },
  dialStepBtn: {
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    color: '#fff',
    padding: '4px 12px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  tumblerDisplay: {
    fontFamily: 'monospace',
    fontSize: '1.6rem',
    fontWeight: 'bold',
    color: 'var(--accent, #00f0ff)',
    background: '#000',
    padding: '4px 10px',
    borderRadius: '4px',
    border: '1px solid var(--accent, #00f0ff)'
  },
  unlockBtn: {
    background: '#ff9900',
    color: '#000',
    border: 'none',
    padding: '12px',
    borderRadius: '8px',
    fontWeight: 'bold',
    fontSize: '1rem',
    cursor: 'pointer',
    transition: 'transform 0.1s ease'
  },
  feedbackBox: {
    padding: '10px',
    borderRadius: '6px',
    border: '1px solid',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: '0.85rem'
  }
};
