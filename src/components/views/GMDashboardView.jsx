import React from 'react';
import { useGame } from '../../context/GameContext';
import { RoomCanvas } from '../canvas/RoomCanvas';
import { soundEngine } from '../../utils/soundEngine';
import { PlayerMonitor } from '../gm/PlayerMonitor';
import { EventInjection } from '../gm/EventInjection';
import { HintSystem } from '../gm/HintSystem';
import { NPCConsole } from '../gm/NPCConsole';

export function GMDashboardView() {
  const { state } = useGame();

  return (
    <div className="gm-view-container" style={styles.container}>
      {/* Canvas Omniscient Master View */}
      <div className="view-primary-canvas" style={styles.canvasCol}>
        <RoomCanvas
          role="gm"
          theme={state.theme}
          gmEvents={state.gmEvents}
          onInteractPuzzle={() => {}}
          onMapRegen={() => { soundEngine.playOverloadGlitch(); }}
        />
      </div>

      {/* GM Master Controls Sidebar */}
      <div className="view-hud-sidebar glass-panel" style={styles.sidebarCol}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>👁️ GM OMNISCIENT MASTER DASHBOARD</h2>
          <span style={styles.roleSub}>LIVE CONTROL & HAZARD INJECTION</span>
        </div>

        {/* Live Player & Puzzle Monitor */}
        <PlayerMonitor />

        {/* Environmental Hazard Control Injection */}
        <EventInjection />

        {/* NPC Dialogue Console Override */}
        <NPCConsole />

        {/* Adaptive & Manual Hint Injection */}
        <HintSystem />
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    width: '100%',
    height: 'calc(100vh - 80px)',
    gap: '15px',
    padding: '0 10px 10px 10px',
    boxSizing: 'border-box'
  },
  canvasCol: {
    flex: '2',
    height: '100%',
    minWidth: 0
  },
  sidebarCol: {
    flex: '1',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    height: '100%',
    overflowY: 'auto',
    minWidth: '320px'
  },
  sidebarHeader: {
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '8px'
  },
  sidebarTitle: {
    margin: 0,
    fontSize: '1.05rem',
    color: 'var(--accent)',
    letterSpacing: '1px'
  },
  roleSub: {
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    letterSpacing: '1px'
  }
};

