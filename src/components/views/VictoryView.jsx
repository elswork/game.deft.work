import React, { useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { soundEngine } from '../../utils/soundEngine';

export function VictoryView() {
  const { state, actions, roomMeta, leaveRoom } = useGame();

  useEffect(() => {
    if (state.gameStatus === 'escaped') {
      soundEngine.playVictoryFanfare();
    } else if (state.gameStatus === 'failed') {
      soundEngine.playFailure();
    }
  }, [state.gameStatus]);

  const isWon = state.gameStatus === 'escaped';

  return (
    <div style={styles.backdrop}>
      <div style={{ ...styles.card, borderColor: isWon ? '#00ff80' : '#ef4444' }}>
        <h1 style={{ ...styles.title, color: isWon ? '#00ff80' : '#ef4444' }}>
          {isWon ? '🎉 MISSION ACCOMPLISHED!' : '⚠️ MISSION FAILED!'}
        </h1>
        <h2 style={{ color: 'var(--text-main)', marginTop: 0 }}>
          {isWon ? 'SECTOR ALPHA ESCAPED SUCCESSFUL' : 'CRITICAL LOCKDOWN TIMEOUT'}
        </h2>

        <p style={{ lineHeight: '1.6', color: 'var(--text-muted)' }}>
          {isWon
            ? 'Operative Analyst (P1) and Hacker (P2) synchronized deciphering clues and solved all room security locks.'
            : 'The room security system timed out. Sector Alpha remains locked down.'}
        </p>

        <div style={styles.statsGrid}>
          <div style={styles.statBox}>
            <span>{roomMeta ? 'ROOM:' : 'ROLE:'}</span>
            <strong>{roomMeta ? roomMeta.code : state.role.toUpperCase()}</strong>
          </div>
          <div style={styles.statBox}>
            <span>THEME:</span>
            <strong>{state.theme.toUpperCase()}</strong>
          </div>
          <div style={styles.statBox}>
            <span>TIME LEFT:</span>
            <strong>{state.puzzles.safeBox.timerSeconds}s</strong>
          </div>
          <div style={styles.statBox}>
            <span>PUZZLES:</span>
            <strong>
              {[
                state.puzzles.terminal.solved,
                state.puzzles.energyMatrix.solved,
                state.puzzles.safeBox.solved
              ].filter(Boolean).length} / 3
            </strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              soundEngine.playClick();
              actions.resetGame();
            }}
            style={{ ...styles.restartBtn, background: isWon ? '#00ff80' : '#ef4444' }}
          >
            {roomMeta ? 'NUEVOS PUZZLES' : 'RESTART SIMULATION'}
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              leaveRoom();
            }}
            style={styles.lobbyBtn}
          >
            VOLVER AL LOBBY
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: 'calc(100vh - 80px)',
    background: 'rgba(5, 5, 5, 0.9)'
  },
  card: {
    background: 'var(--bg-color)',
    border: '2px solid',
    borderRadius: '16px',
    padding: '40px',
    maxWidth: '550px',
    width: '90%',
    textAlign: 'center',
    boxShadow: '0 0 30px rgba(0,0,0,0.8)'
  },
  title: {
    fontSize: '2rem',
    margin: '0 0 10px 0',
    letterSpacing: '2px'
  },
  statsGrid: {
    display: 'flex',
    justifyContent: 'space-around',
    margin: '25px 0',
    background: 'rgba(255,255,255,0.05)',
    padding: '15px',
    borderRadius: '8px'
  },
  statBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '0.8rem'
  },
  restartBtn: {
    color: '#000',
    border: 'none',
    padding: '14px 28px',
    borderRadius: '8px',
    fontSize: '1rem',
    fontWeight: 'bold',
    letterSpacing: '1px',
    cursor: 'pointer'
  },
  lobbyBtn: {
    color: 'var(--text-main)',
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid var(--border-color)',
    padding: '14px 24px',
    borderRadius: '8px',
    fontSize: '0.95rem',
    fontWeight: 'bold',
    letterSpacing: '1px',
    cursor: 'pointer'
  }
};
