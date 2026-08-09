import React, { useState } from 'react';
import { useGame } from '../../context/GameContext.js';
import { RoomCanvas } from '../canvas/RoomCanvas.jsx';
import { soundEngine } from '../../utils/soundEngine.js';
import { HackTerminal } from '../puzzles/HackTerminal.jsx';
import { EnergyMatrix } from '../puzzles/EnergyMatrix.jsx';
import { SafeBox } from '../puzzles/SafeBox.jsx';

export function HackerView() {
  const { state, actions } = useGame();
  const [activeModal, setActiveModal] = useState(null); // 'terminal' | 'energyMatrix' | 'safeBox' | null
  const [cmdInput, setCmdInput] = useState('');
  const [terminalLogs, setTerminalLogs] = useState([
    'SYSTEM READY. WAITING FOR OPERATIVE COMMANDS...',
    'CONNECTED TO SECTOR ALPHA CYBER MATRIX.'
  ]);

  const handleInteract = (puzzleType) => {
    soundEngine.playBeep(900);
    setActiveModal(puzzleType);
  };

  const handleCommandSubmit = (e) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;

    soundEngine.playClick();
    const cmd = cmdInput.trim().toLowerCase();
    const newLogs = [...terminalLogs, `> ${cmdInput}`];

    if (cmd === 'status') {
      newLogs.push(`SYSTEM STATUS: Terminal Solved=${state.puzzles.terminal.solved}, Energy Solved=${state.puzzles.energyMatrix.solved}, Safe Solved=${state.puzzles.safeBox.solved}`);
    } else if (cmd === 'scan') {
      newLogs.push('SCANNING NODES: [Node 1: HackTerminal @ 04,04] [Node 2: EnergyMatrix @ 20,04] [Node 3: SafeBox @ 12,13]');
    } else if (cmd === 'clear') {
      setTerminalLogs(['> CONSOLE CLEARED']);
      setCmdInput('');
      return;
    } else if (cmd.startsWith('code ')) {
      const code = cmd.split(' ')[1];
      actions.updateTerminalInput(code);
      actions.submitTerminalCode();
      newLogs.push(`TRYING CODE ${code}... RESULT: ${code === state.puzzles.terminal.code ? 'SUCCESS! ACCESS GRANTED' : 'ACCESS DENIED'}`);
    } else {
      newLogs.push(`UNKNOWN COMMAND: '${cmd}'. TRY: status, scan, code <code>, clear`);
    }

    setTerminalLogs(newLogs);
    setCmdInput('');
  };

  return (
    <div className="hacker-view-container" style={styles.container}>
      {/* Primary Canvas Column */}
      <div className="view-primary-canvas" style={styles.canvasCol}>
        <RoomCanvas
          role="hacker"
          theme={state.theme}
          gmEvents={state.gmEvents}
          onInteractPuzzle={handleInteract}
          onMapRegen={() => {
            soundEngine.playOverloadGlitch();
          }}
        />
      </div>

      {/* Right Cyber HUD Sidebar */}
      <div className="view-hud-sidebar glass-panel" style={styles.sidebarCol}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>💻 HACKER CYBER TERMINAL</h2>
          <span style={styles.roleSub}>MATRIX INTERFACE & OVERRIDES</span>
        </div>

        {/* Puzzle Node Consoles Grid */}
        <div className="puzzle-consoles-panel" style={styles.consolesGrid}>
          {/* Node 1: Hack Terminal */}
          <div
            style={{
              ...styles.consoleTile,
              borderColor: state.puzzles.terminal.solved ? '#00ff80' : '#00f0ff'
            }}
            onClick={() => handleInteract('terminal')}
          >
            <div style={styles.tileHeader}>
              <span>⌨️ HACK TERMINAL</span>
              <span style={{ color: state.puzzles.terminal.solved ? '#00ff80' : '#ff9900' }}>
                {state.puzzles.terminal.solved ? 'ONLINE (SOLVED)' : 'LOCKED'}
              </span>
            </div>
            <span style={styles.tileSub}>4-Digit Code Keypad</span>
          </div>

          {/* Node 2: Energy Matrix */}
          <div
            style={{
              ...styles.consoleTile,
              borderColor: state.puzzles.energyMatrix.solved ? '#00ff80' : '#00ff66'
            }}
            onClick={() => handleInteract('energyMatrix')}
          >
            <div style={styles.tileHeader}>
              <span>⚡ ENERGY MATRIX</span>
              <span style={{ color: state.puzzles.energyMatrix.solved ? '#00ff80' : '#ff9900' }}>
                {state.puzzles.energyMatrix.solved ? 'ONLINE (SOLVED)' : 'DISCONNECTED'}
              </span>
            </div>
            <span style={styles.tileSub}>Node Graph Wiring</span>
          </div>

          {/* Node 3: Safe Box */}
          <div
            style={{
              ...styles.consoleTile,
              borderColor: state.puzzles.safeBox.solved ? '#00ff80' : '#ff9900'
            }}
            onClick={() => handleInteract('safeBox')}
          >
            <div style={styles.tileHeader}>
              <span>🔒 SAFE BOX VAULT</span>
              <span style={{ color: state.puzzles.safeBox.solved ? '#00ff80' : '#ff9900' }}>
                {state.puzzles.safeBox.solved ? 'UNLOCKED' : 'DIAL LOCKED'}
              </span>
            </div>
            <span style={styles.tileSub}>Audio Pitch Dial Lock</span>
          </div>
        </div>

        {/* Interactive CRT Terminal Console */}
        <div className="terminal-shell" style={styles.terminalShell}>
          <div style={styles.crtHeader}>
            <span>&gt; CRT_SHELL_v2.0</span>
            <span style={{ color: '#00ff80' }}>● LIVE</span>
          </div>
          <div style={styles.crtBody}>
            {terminalLogs.map((log, idx) => (
              <div key={idx} style={styles.logLine}>{log}</div>
            ))}
          </div>
          <form onSubmit={handleCommandSubmit} style={styles.cmdForm}>
            <span style={{ color: '#00ff80', fontWeight: 'bold' }}>&gt;</span>
            <input
              type="text"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="type status, scan, code <code>..."
              style={styles.cmdInput}
            />
          </form>
        </div>

        {/* Telemetry & GM HUD Stream */}
        <div className="telemetry-panel" style={styles.telemetryBox}>
          <div style={styles.telemetryItem}>
            <span>CPU LOAD:</span>
            <span style={{ color: '#00ff80' }}>34%</span>
          </div>
          <div style={styles.telemetryItem}>
            <span>SIGNAL:</span>
            <span style={{ color: '#00ff80' }}>98% (STABLE)</span>
          </div>
          <div style={styles.telemetryItem}>
            <span>GM OVERRIDE:</span>
            <span style={{ color: state.gmEvents.overloadActive ? '#ef4444' : '#94a3b8' }}>
              {state.gmEvents.overloadActive ? 'GLITCH ACTIVE' : 'NOMINAL'}
            </span>
          </div>
        </div>
      </div>

      {/* Puzzle Modal Components */}
      {activeModal === 'terminal' && (
        <HackTerminal isOpen={true} onClose={() => setActiveModal(null)} viewMode="hacker" />
      )}
      {activeModal === 'energyMatrix' && (
        <EnergyMatrix isOpen={true} onClose={() => setActiveModal(null)} viewMode="hacker" />
      )}
      {activeModal === 'safeBox' && (
        <SafeBox isOpen={true} role="hacker" onClose={() => setActiveModal(null)} />
      )}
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
    fontSize: '1.1rem',
    color: 'var(--accent)',
    letterSpacing: '1px'
  },
  roleSub: {
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    letterSpacing: '1px'
  },
  consolesGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  consoleTile: {
    background: 'rgba(0, 0, 0, 0.3)',
    border: '1px solid',
    borderRadius: '6px',
    padding: '10px',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  tileHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.85rem',
    fontWeight: 'bold'
  },
  tileSub: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '4px',
    display: 'block'
  },
  terminalShell: {
    flex: 1,
    background: '#030a08',
    border: '1px solid #00ff80',
    borderRadius: '8px',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'monospace',
    overflow: 'hidden'
  },
  crtHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.75rem',
    borderBottom: '1px solid rgba(0, 255, 128, 0.3)',
    paddingBottom: '4px',
    marginBottom: '6px',
    color: '#00ff80'
  },
  crtBody: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '0.75rem',
    color: '#00ff80'
  },
  logLine: {
    lineHeight: '1.3'
  },
  cmdForm: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '6px',
    borderTop: '1px solid rgba(0, 255, 128, 0.3)',
    paddingTop: '6px'
  },
  cmdInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    color: '#00ff80',
    fontFamily: 'monospace',
    fontSize: '0.8rem',
    outline: 'none'
  },
  telemetryBox: {
    background: 'rgba(0,0,0,0.4)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    padding: '8px',
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.75rem'
  },
  telemetryItem: {
    display: 'flex',
    gap: '4px'
  }
};
