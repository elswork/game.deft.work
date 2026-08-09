import React, { useEffect } from 'react';
import { useGame } from '../../context/GameContext.js';
import { soundEngine } from '../../utils/soundEngine.js';

export function HackTerminal({ isOpen = true, onClose, viewMode, onSolved }) {
  const { state, actions } = useGame();
  const currentRole = viewMode || state.role;
  const terminal = state.puzzles.terminal;

  // Keyboard shortcut listener for Hacker keypad
  useEffect(() => {
    if (!isOpen || currentRole !== 'hacker' || terminal.solved) return;

    const handleKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        if ((terminal.currentInput || '').length < 4) {
          soundEngine.playBeep(800);
          actions.updateTerminalInput((terminal.currentInput || '') + e.key);
        }
      } else if (e.key === 'Enter') {
        handleSubmit();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        soundEngine.playClick();
        actions.clearTerminalInput();
      } else if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentRole, terminal.currentInput, terminal.solved]);

  if (!isOpen) return null;

  const handleDigit = (digit) => {
    if (terminal.solved || (terminal.currentInput || '').length >= 4) return;
    soundEngine.playBeep(800);
    actions.updateTerminalInput((terminal.currentInput || '') + digit);
  };

  const handleClear = () => {
    if (terminal.solved) return;
    soundEngine.playClick();
    actions.clearTerminalInput();
  };

  const handleSubmit = () => {
    if (terminal.solved) return;
    soundEngine.playClick();
    const inputToTest = terminal.currentInput;
    actions.submitTerminalCode();
    if (inputToTest === terminal.code && onSolved) {
      onSolved();
    }
  };

  return (
    <div className="modal-backdrop hack-terminal-backdrop" style={styles.backdrop} onClick={onClose}>
      <div
        className="glass-panel hack-terminal-modal"
        style={{
          ...styles.modalContent,
          borderColor: terminal.solved ? '#00ff80' : 'var(--accent, #00f0ff)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.3rem' }}>⌨️</span>
            <h3 style={styles.title}>HACK TERMINAL (SECTOR ALPHA)</h3>
          </div>
          {onClose && (
            <button style={styles.closeBtn} onClick={onClose} aria-label="Close modal">
              ✕
            </button>
          )}
        </div>

        {/* View Mode Switch */}
        {currentRole === 'analyst' ? (
          <div className="analyst-clue-notebook" style={styles.analystBox}>
            <h4 style={{ margin: '0 0 10px 0', color: 'var(--accent, #00f0ff)', fontSize: '0.95rem' }}>
              ✏️ DECIPHERING NOTEBOOK INTEL
            </h4>

            <div style={styles.formulaCard}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted, #94a3b8)', marginBottom: '4px' }}>
                Terminal Security Override Passcode:
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#38bdf8', letterSpacing: '4px' }}>
                {terminal.code || '7492'}
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)', marginTop: '8px', margin: '8px 0 0 0' }}>
                Communicate passcode sequence <strong>{terminal.code || '7492'}</strong> to Hacker (P2) to bypass primary firewall!
              </p>
            </div>

            <div style={styles.statusInfoRow}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)' }}>Security Attempts Logged: </span>
                <strong style={{ color: terminal.attempts >= 3 ? '#ef4444' : '#ff9900' }}>{terminal.attempts}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)' }}>Terminal Status: </span>
                <strong style={{ color: terminal.solved ? '#00ff80' : '#ff9900' }}>
                  {terminal.solved ? '✅ BYPASSED' : '🔒 LOCKED'}
                </strong>
              </div>
            </div>

            <button
              style={styles.broadcastBtn}
              onClick={() => {
                soundEngine.playBeep(600);
                actions.sendHint(`[ANALYST INTEL] Terminal override passcode: ${terminal.code || '7492'}`, 'analyst');
              }}
            >
              📡 BROADCAST PASSCODE TO HACKER HUD
            </button>
          </div>
        ) : (
          <div className="hacker-keypad-panel" style={styles.hackerBox}>
            {/* LED Display Readout */}
            <div
              style={{
                ...styles.display,
                borderColor: terminal.solved ? '#00ff80' : 'var(--accent, #00f0ff)',
                color: terminal.solved ? '#00ff80' : 'var(--accent, #00f0ff)'
              }}
            >
              {terminal.solved
                ? `${terminal.code || '7492'} [ACCESS GRANTED]`
                : (terminal.currentInput || '').padEnd(4, '_')}
            </div>

            {/* Keypad Grid */}
            <div style={styles.keypadGrid}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'ENTER'].map((btn) => (
                <button
                  key={btn}
                  disabled={terminal.solved}
                  onClick={() => {
                    if (btn === 'CLR') handleClear();
                    else if (btn === 'ENTER') handleSubmit();
                    else handleDigit(btn);
                  }}
                  style={{
                    ...styles.keypadBtn,
                    opacity: terminal.solved ? 0.5 : 1,
                    cursor: terminal.solved ? 'not-allowed' : 'pointer',
                    background: btn === 'ENTER'
                      ? 'rgba(0, 255, 128, 0.2)'
                      : btn === 'CLR'
                      ? 'rgba(239, 68, 68, 0.2)'
                      : 'rgba(0, 240, 255, 0.1)',
                    borderColor: btn === 'ENTER'
                      ? '#00ff80'
                      : btn === 'CLR'
                      ? '#ef4444'
                      : 'var(--accent, #00f0ff)',
                    color: btn === 'ENTER'
                      ? '#00ff80'
                      : btn === 'CLR'
                      ? '#ef4444'
                      : 'var(--accent, #00f0ff)'
                  }}
                >
                  {btn}
                </button>
              ))}
            </div>

            {/* Attempt Penalty & Status Footer */}
            <div style={styles.footer}>
              <span style={{ fontSize: '0.8rem', color: terminal.attempts >= 3 ? '#ef4444' : 'var(--text-muted, #94a3b8)' }}>
                ATTEMPTS FAILED: <strong>{terminal.attempts}</strong>
                {terminal.attempts >= 3 && ' ⚠️ FIREWALL ALERT'}
              </span>
              {terminal.solved ? (
                <span style={{ color: '#00ff80', fontWeight: 'bold', fontSize: '0.85rem' }}>
                  ✅ SECTOR OVERRIDE COMPLETE
                </span>
              ) : (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)' }}>
                  Enter 4-digit security passcode
                </span>
              )}
            </div>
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
    maxWidth: '440px',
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
    fontSize: '1rem',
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
  analystBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  formulaCard: {
    background: 'rgba(0, 0, 0, 0.4)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '8px',
    padding: '14px',
    textAlign: 'center'
  },
  statusInfoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    background: 'rgba(0, 0, 0, 0.3)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '6px',
    padding: '10px'
  },
  broadcastBtn: {
    background: 'var(--accent, #00f0ff)',
    color: '#000',
    border: 'none',
    padding: '10px',
    borderRadius: '6px',
    fontWeight: 'bold',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  hackerBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  display: {
    width: '100%',
    background: '#000',
    border: '2px solid var(--accent, #00f0ff)',
    borderRadius: '8px',
    fontSize: '1.8rem',
    fontFamily: 'monospace',
    letterSpacing: '6px',
    textAlign: 'center',
    padding: '12px 0',
    boxSizing: 'border-box'
  },
  keypadGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '10px'
  },
  keypadBtn: {
    padding: '14px',
    fontSize: '1.1rem',
    fontWeight: 'bold',
    fontFamily: 'monospace',
    borderRadius: '6px',
    border: '1px solid var(--accent, #00f0ff)',
    transition: 'all 0.15s ease'
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(0, 0, 0, 0.4)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '6px',
    padding: '8px 12px'
  }
};
