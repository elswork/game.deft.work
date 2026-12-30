import React from 'react';
import { useGame } from '../../context/GameContext';
import { soundEngine } from '../../utils/soundEngine';

export function Header() {
  const { state, actions, roomMeta, connectionStatus, leaveRoom } = useGame();
  const [dismissedHintKey, setDismissedHintKey] = React.useState(null);
  const [copiedRoom, setCopiedRoom] = React.useState(false);

  const handleCopyInvite = async () => {
    if (!roomMeta?.code) return;
    soundEngine.playClick();
    const url = `${window.location.origin}/?room=${roomMeta.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedRoom(true);
      setTimeout(() => setCopiedRoom(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRoleChange = (newRole) => {
    soundEngine.playClick();
    actions.setRole(newRole);
  };

  const handleThemeChange = (newTheme) => {
    soundEngine.playClick();
    actions.setTheme(newTheme);
  };

  const toggleFullscreen = () => {
    soundEngine.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        actions.setFullscreen(true);
      }).catch(err => console.warn('Fullscreen request failed:', err));
    } else {
      document.exitFullscreen().then(() => {
        actions.setFullscreen(false);
      }).catch(err => console.warn('Exit fullscreen failed:', err));
    }
  };

  // Synchronize state.isFullscreen with native browser Fullscreen API events
  React.useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      actions.setFullscreen(isFull);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, [actions]);

  // Hint dismiss logic and auto-timeout
  const latestHint = state.gmEvents.hintsSent && state.gmEvents.hintsSent.length > 0
    ? state.gmEvents.hintsSent[state.gmEvents.hintsSent.length - 1]
    : null;

  const currentHintKey = latestHint ? (latestHint.id || `${latestHint.timestamp}_${latestHint.text}`) : null;
  const isHintVisible = Boolean(latestHint && currentHintKey && dismissedHintKey !== currentHintKey);

  const handleDismissHint = () => {
    soundEngine.playClick();
    if (currentHintKey) {
      setDismissedHintKey(currentHintKey);
    }
  };

  React.useEffect(() => {
    if (currentHintKey && dismissedHintKey !== currentHintKey) {
      const timer = setTimeout(() => {
        setDismissedHintKey(currentHintKey);
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [currentHintKey, dismissedHintKey]);

  // Calculate solved puzzles count
  const solvedCount = [
    state.puzzles.terminal.solved,
    state.puzzles.energyMatrix.solved,
    state.puzzles.safeBox.solved
  ].filter(Boolean).length;

  const hasActiveHazard = state.gmEvents.alarmActive || state.gmEvents.overloadActive || state.gmEvents.fogActive;

  return (
    <header className="glass-panel main-header" style={styles.header}>
      {/* Brand Title */}
      <div style={styles.brandGroup}>
        <h1 style={styles.title}>ESCAPE ROOM RPG</h1>
        <span style={styles.subtitle}>M1 ASYMMETRIC ENGINE</span>
      </div>

      {/* Role Switcher */}
      <div className="role-selector" style={styles.btnGroup}>
        <button
          className={state.role === 'analyst' ? 'active' : ''}
          onClick={() => handleRoleChange('analyst')}
          style={{ ...styles.btn, ...(state.role === 'analyst' ? styles.activeBtn : {}) }}
        >
          P1 Analyst
        </button>
        <button
          className={state.role === 'hacker' ? 'active' : ''}
          onClick={() => handleRoleChange('hacker')}
          style={{ ...styles.btn, ...(state.role === 'hacker' ? styles.activeBtn : {}) }}
        >
          P2 Hacker
        </button>
        <button
          className={state.role === 'gm' ? 'active' : ''}
          onClick={() => handleRoleChange('gm')}
          style={{ ...styles.btn, ...(state.role === 'gm' ? styles.activeBtn : {}) }}
        >
          GM Dashboard
        </button>
      </div>

      {/* Theme Selector */}
      <div className="theme-selector" style={styles.btnGroup}>
        <button
          className={state.theme === 'tech' ? 'active' : ''}
          onClick={() => handleThemeChange('tech')}
          style={{ ...styles.btn, ...(state.theme === 'tech' ? styles.activeBtn : {}) }}
        >
          Cyber
        </button>
        <button
          className={state.theme === 'magic' ? 'active' : ''}
          onClick={() => handleThemeChange('magic')}
          style={{ ...styles.btn, ...(state.theme === 'magic' ? styles.activeBtn : {}) }}
        >
          Magic
        </button>
        <button
          className={state.theme === 'neutral' ? 'active' : ''}
          onClick={() => handleThemeChange('neutral')}
          style={{ ...styles.btn, ...(state.theme === 'neutral' ? styles.activeBtn : {}) }}
        >
          Neutral
        </button>
      </div>

      {/* Fullscreen & Status Telemetry */}
      <div style={styles.rightGroup}>
        {roomMeta && (
          <button
            onClick={handleCopyInvite}
            style={{
              ...styles.roomChip,
              borderColor: connectionStatus === 'connected' ? '#00ff80' : '#f59e0b'
            }}
            title="Copiar enlace de invitación a la sala"
          >
            <span>{connectionStatus === 'connected' ? '🟢' : '🟡'}</span>
            <strong>{copiedRoom ? 'COPIADO!' : `SALA ${roomMeta.code}`}</strong>
            <span style={{ opacity: 0.75 }}>({roomMeta.playerCount})</span>
          </button>
        )}

        <button
          onClick={() => { soundEngine.playClick(); leaveRoom(); }}
          style={styles.iconBtn}
          title="Volver al Lobby"
          aria-label="Volver al Lobby"
        >
          ⌂
        </button>

        <button
          onClick={toggleFullscreen}
          style={styles.iconBtn}
          title="Toggle Fullscreen"
          aria-label="Toggle Fullscreen"
        >
          {state.isFullscreen ? '🗗' : '⛶'}
        </button>

        <div style={styles.telemetryGroup}>
          <span style={styles.badgeRole}>{state.role.toUpperCase()}</span>
          <span style={styles.badgePos}>POS: ({state.player.x}, {state.player.y})</span>
          <span style={styles.badgePuzzle}>SOLVED: {solvedCount}/3</span>
          {hasActiveHazard && (
            <span style={styles.badgeHazard} className="pulse-hazard">
              ⚠️ HAZARD
            </span>
          )}
        </div>
      </div>

      {/* NPC Broadcast Banner & HUD Hints Feed */}
      {(state.gmEvents.npcDialogue || isHintVisible) && (
        <div className="header-broadcast-bar" style={styles.broadcastBar}>
          {state.gmEvents.npcDialogue && (
            <div className="npc-broadcast-banner" style={styles.npcBanner}>
              <span style={styles.npcIcon}>🗣️ [BROADCAST]:</span>
              <span style={styles.npcText}>{state.gmEvents.npcDialogue}</span>
            </div>
          )}
          {isHintVisible && (
            <div className="hud-hint-banner" style={styles.hintBanner}>
              <span style={styles.hintIcon}>💡 [HINT]:</span>
              <span style={styles.hintText}>{latestHint.text}</span>
              <button
                className="dismiss-hint-btn"
                onClick={handleDismissHint}
                style={styles.dismissBtn}
                title="Dismiss hint"
                aria-label="Dismiss hint"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 20px',
    borderRadius: '12px',
    margin: '10px 10px 0 10px',
    flexWrap: 'wrap',
    gap: '12px'
  },
  brandGroup: {
    display: 'flex',
    flexDirection: 'column'
  },
  title: {
    margin: 0,
    fontSize: '1.25rem',
    letterSpacing: '2px',
    fontWeight: 'bold',
    textShadow: '0 0 10px var(--accent)',
    lineHeight: '1.1'
  },
  subtitle: {
    fontSize: '0.65rem',
    color: 'var(--text-muted)',
    letterSpacing: '1.5px',
    marginTop: '2px'
  },
  btnGroup: {
    display: 'flex',
    gap: '6px'
  },
  btn: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-muted)',
    padding: '6px 14px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '0.85rem',
    fontWeight: '600',
    transition: 'all 0.3s ease'
  },
  activeBtn: {
    background: 'var(--accent)',
    color: 'var(--bg-color)',
    borderColor: 'var(--accent)',
    boxShadow: '0 0 12px var(--accent)'
  },
  rightGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap'
  },
  roomChip: {
    background: 'rgba(0, 255, 128, 0.1)',
    border: '1px solid #00ff80',
    color: 'var(--text-main)',
    padding: '5px 10px',
    borderRadius: '6px',
    fontSize: '0.75rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    letterSpacing: '0.8px'
  },
  iconBtn: {
    background: 'transparent',
    border: '1px solid var(--border-color)',
    color: 'var(--text-main)',
    width: '34px',
    height: '34px',
    borderRadius: '6px',
    fontSize: '1.1rem',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  telemetryGroup: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  },
  badgeRole: {
    background: 'rgba(56, 189, 248, 0.15)',
    border: '1px solid #38bdf8',
    color: '#38bdf8',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: 'bold'
  },
  badgePos: {
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-muted)',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '0.75rem'
  },
  badgePuzzle: {
    background: 'rgba(0, 255, 128, 0.15)',
    border: '1px solid #00ff80',
    color: '#00ff80',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: 'bold'
  },
  badgeHazard: {
    background: 'rgba(239, 68, 68, 0.2)',
    border: '1px solid #ef4444',
    color: '#ef4444',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: 'bold'
  },
  broadcastBar: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginTop: '6px'
  },
  npcBanner: {
    background: 'rgba(56, 189, 248, 0.15)',
    border: '1px solid #38bdf8',
    color: '#ffffff',
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    boxShadow: '0 0 10px rgba(56, 189, 248, 0.2)'
  },
  npcIcon: {
    color: '#38bdf8',
    fontWeight: 'bold',
    letterSpacing: '0.5px'
  },
  npcText: {
    fontWeight: '600'
  },
  hintBanner: {
    background: 'rgba(245, 158, 11, 0.15)',
    border: '1px solid #f59e0b',
    color: '#ffffff',
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  hintIcon: {
    color: '#f59e0b',
    fontWeight: 'bold'
  },
  hintText: {
    color: '#fef08a'
  },
  dismissBtn: {
    background: 'transparent',
    border: 'none',
    color: '#f59e0b',
    cursor: 'pointer',
    marginLeft: 'auto',
    fontSize: '0.85rem',
    fontWeight: 'bold',
    padding: '0 4px',
    lineHeight: '1'
  }
};
