import React from 'react';
import { useGame, checkHotspot } from '../../context/GameContext';

export function PlayerMonitor() {
  const { state } = useGame();
  const { player, puzzles, frustrationFlagged } = state;

  const gridX = player.x;
  const gridY = player.y;

  const currentHotspot = checkHotspot(gridX, gridY) || 'Exploring Room';

  const solvedCount = [
    puzzles.terminal.solved,
    puzzles.energyMatrix.solved,
    puzzles.safeBox.solved
  ].filter(Boolean).length;

  const isFrustrated = frustrationFlagged || puzzles.terminal.attempts >= 3;

  return (
    <div className="player-monitor-panel" style={styles.container}>
      <h3 style={styles.title}>📡 LIVE PLAYER & PUZZLE MONITOR</h3>

      {/* Frustration Detector Alert Banner */}
      {isFrustrated && (
        <div className="frustration-badge" style={styles.frustrationAlert}>
          ⚠️ FRUSTRATION ALERT: Player has 3+ failed puzzle attempts!
        </div>
      )}

      {/* Role Telemetry Cards */}
      <div style={styles.cardGrid}>
        <div style={styles.playerCard}>
          <div style={styles.cardHeader}>
            <span style={{ color: '#38bdf8', fontWeight: 'bold' }}>🔵 Analyst (P1)</span>
            <span style={styles.statusOnline}>ONLINE</span>
          </div>
          <div style={styles.cardBody}>
            <div>Zone: {player.room || 'Main Chamber'}</div>
            <div>Grid: ({gridX}, {gridY})</div>
            <div>Proximity: <span style={{ color: 'var(--accent, #00f0ff)' }}>{currentHotspot}</span></div>
          </div>
        </div>

        <div style={styles.playerCard}>
          <div style={styles.cardHeader}>
            <span style={{ color: '#00ff80', fontWeight: 'bold' }}>🟢 Hacker (P2)</span>
            <span style={styles.statusOnline}>ONLINE</span>
          </div>
          <div style={styles.cardBody}>
            <div>Console: Cyber Terminal</div>
            <div>Matrix Node: Active</div>
            <div>Status: System Override</div>
          </div>
        </div>
      </div>

      {/* Puzzle Status Breakdown */}
      <div style={styles.puzzleSection}>
        <div style={styles.puzzleSectionHeader}>
          <span>PUZZLE PROGRESS</span>
          <span>{solvedCount}/3 SOLVED</span>
        </div>
        <div style={styles.puzzleGrid}>
          <div style={{ ...styles.puzzleBadge, borderColor: puzzles.terminal.solved ? '#00ff80' : '#ff9900' }}>
            <span>⌨️ Hack Terminal</span>
            <span>{puzzles.terminal.solved ? '✅ SOLVED' : `❌ ${puzzles.terminal.attempts} Attempts`}</span>
          </div>
          <div style={{ ...styles.puzzleBadge, borderColor: puzzles.energyMatrix.solved ? '#00ff80' : '#ff9900' }}>
            <span>⚡ Energy Matrix</span>
            <span>
              {puzzles.energyMatrix.solved
                ? '✅ SOLVED'
                : (!puzzles.energyMatrix.connections || puzzles.energyMatrix.connections.length === 0)
                ? 'UNATTEMPTED'
                : `❌ ${puzzles.energyMatrix.connections.length}/3 Wires`}
            </span>
          </div>
          <div style={{ ...styles.puzzleBadge, borderColor: puzzles.safeBox.solved ? '#00ff80' : '#ff9900' }}>
            <span>🔒 Safe Box Vault</span>
            <span>{puzzles.safeBox.solved ? '✅ UNLOCKED' : `⏳ ${puzzles.safeBox.timerSeconds}s Remaining`}</span>
          </div>
        </div>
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
    gap: '10px'
  },
  title: { margin: 0, fontSize: '0.85rem', color: 'var(--text-main, #ffffff)', letterSpacing: '0.5px' },
  frustrationAlert: {
    background: 'rgba(239, 68, 68, 0.2)',
    border: '1px solid #ef4444',
    color: '#ef4444',
    padding: '6px 10px',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: 'bold'
  },
  cardGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' },
  playerCard: { background: 'rgba(255, 255, 255, 0.04)', border: '1px solid var(--border-color, rgba(255,255,255,0.1))', borderRadius: '6px', padding: '8px' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '4px' },
  statusOnline: { color: '#10b981', fontSize: '0.7rem', fontWeight: 'bold' },
  cardBody: { fontSize: '0.7rem', color: 'var(--text-muted, #94a3b8)', display: 'flex', flexDirection: 'column', gap: '2px' },
  puzzleSection: { marginTop: '4px' },
  puzzleSectionHeader: { display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)', marginBottom: '6px' },
  puzzleGrid: { display: 'flex', flexDirection: 'column', gap: '4px' },
  puzzleBadge: { background: 'rgba(0, 0, 0, 0.4)', border: '1px solid', padding: '6px 10px', borderRadius: '4px', fontSize: '0.75rem', display: 'flex', justifyContent: 'space-between' }
};
