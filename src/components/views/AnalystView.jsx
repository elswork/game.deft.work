import React, { useState } from 'react';
import { useGame } from '../../context/GameContext.js';
import { RoomCanvas } from '../canvas/RoomCanvas.jsx';
import { soundEngine } from '../../utils/soundEngine.js';
import { HackTerminal } from '../puzzles/HackTerminal.jsx';
import { EnergyMatrix } from '../puzzles/EnergyMatrix.jsx';
import { SafeBox } from '../puzzles/SafeBox.jsx';
import { describePitch } from '../../../shared/puzzles.js';

export function AnalystView() {
  const { state, actions } = useGame();
  const [activeTab, setActiveTab] = useState('scribbles'); // 'scribbles' | 'blueprint' | 'clues'
  const [selectedClue, setSelectedClue] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // 'terminal' | 'energyMatrix' | 'safeBox' | null

  const handleInteract = (puzzleType) => {
    soundEngine.playBeep(600);
    actions.sendHint(`[ANALYST PROXIMITY] Operative near physical ${puzzleType} interface node.`, 'auto');
    setActiveModal(puzzleType);
  };

  return (
    <div className="analyst-view-container" style={styles.container}>
      {/* Primary Canvas Column */}
      <div className="view-primary-canvas" style={styles.canvasCol}>
        <RoomCanvas
          role="analyst"
          theme={state.theme}
          gmEvents={state.gmEvents}
          onInteractPuzzle={handleInteract}
          onMapRegen={() => {
            soundEngine.playOverloadGlitch();
          }}
        />
      </div>

      {/* Right HUD Sidebar */}
      <div className="view-hud-sidebar glass-panel" style={styles.sidebarCol}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>📜 ANALYST INTEL & BLUEPRINTS</h2>
          <span style={styles.roleSub}>PHYSICAL RECONNAISSANCE</span>
        </div>

        {/* Tab Buttons */}
        <div style={styles.tabsRow}>
          <button
            style={{ ...styles.tabBtn, ...(activeTab === 'scribbles' ? styles.activeTab : {}) }}
            onClick={() => { soundEngine.playClick(); setActiveTab('scribbles'); }}
          >
            Scribbles & Formulas
          </button>
          <button
            style={{ ...styles.tabBtn, ...(activeTab === 'blueprint' ? styles.activeTab : {}) }}
            onClick={() => { soundEngine.playClick(); setActiveTab('blueprint'); }}
          >
            Blueprint Schematic
          </button>
          <button
            style={{ ...styles.tabBtn, ...(activeTab === 'clues' ? styles.activeTab : {}) }}
            onClick={() => { soundEngine.playClick(); setActiveTab('clues'); }}
          >
            Clue Cards ({state.inventory.length})
          </button>
        </div>

        {/* Tab Content 1: Scribbles & Formulas */}
        {activeTab === 'scribbles' && (
          <div className="scribbles-panel" style={styles.panelBox}>
            <h3 style={styles.panelHeading}>✏️ DECIPHERING NOTES (WALL SCRIBBLES)</h3>

            <div style={styles.noteCard} onClick={() => setActiveModal('terminal')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={styles.noteTitle}>🔐 4-Digit Hack Terminal Clue</h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent, #00f0ff)', cursor: 'pointer' }}>[INSPECT]</span>
              </div>
              <p style={styles.noteText}>
                <em>Scrawled note on physical terminal casing:</em><br />
                "Sector Alpha Override Passcode is: <strong style={{ color: '#38bdf8' }}>{state.puzzles.terminal.code}</strong>. Communicate this sequence to Hacker P2!"
              </p>
            </div>

            <div style={styles.noteCard} onClick={() => setActiveModal('energyMatrix')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={styles.noteTitle}>⚡ Energy Matrix Wire Diagram</h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent, #00f0ff)', cursor: 'pointer' }}>[INSPECT]</span>
              </div>
              <p style={styles.noteText}>
                <em>Hand-drawn circuit diagram:</em><br />
                Target power flow pairs:{' '}
                <strong>
                  {(state.puzzles.energyMatrix.required || []).map(([a, b]) => `${a}-${b}`).join(', ')}
                </strong>.
              </p>
            </div>

            <div style={styles.noteCard} onClick={() => setActiveModal('safeBox')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={styles.noteTitle}>🔒 Safe Box Pitch & Combination</h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent, #00f0ff)', cursor: 'pointer' }}>[INSPECT]</span>
              </div>
              <p style={styles.noteText}>
                <em>Acoustic Tuning Note:</em><br />
                Target Resonance Frequency = <strong>{state.puzzles.safeBox.targetPitch} Hz</strong> ({describePitch(state.puzzles.safeBox.targetPitch)}).<br />
                Combination Sequence = <strong>{state.puzzles.safeBox.combination ? state.puzzles.safeBox.combination.join(' - ') : '15 - 42 - 88'}</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Tab Content 2: Blueprint Schematic */}
        {activeTab === 'blueprint' && (
          <div className="blueprint-panel" style={styles.panelBox}>
            <h3 style={styles.panelHeading}>📐 SECTOR ALPHA BLUEPRINT OVERLAY</h3>
            <div style={styles.blueprintGraph}>
              <div style={styles.blueprintRoom}>
                <div style={{ ...styles.nodeDot, left: '20%', top: '20%', borderColor: '#00f0ff' }}>
                  <span style={styles.dotLabel}>Terminal (04, 04)</span>
                </div>
                <div style={{ ...styles.nodeDot, left: '80%', top: '20%', borderColor: '#00ff66' }}>
                  <span style={styles.dotLabel}>Energy (20, 04)</span>
                </div>
                <div style={{ ...styles.nodeDot, left: '50%', top: '75%', borderColor: '#ff9900' }}>
                  <span style={styles.dotLabel}>Safe Vault (12, 13)</span>
                </div>

                {/* Player Quadrant Marker */}
                <div style={{
                  ...styles.playerMarker,
                  left: `${Math.min(90, Math.max(10, (state.player.x / 1600) * 100))}%`,
                  top: `${Math.min(90, Math.max(10, (state.player.y / 1152) * 100))}%`
                }}>
                  <span style={styles.playerPulse} />
                  P1
                </div>
              </div>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '8px' }}>
              Current Coordinates: Grid Sector ({Math.floor(state.player.x / 64)}, {Math.floor(state.player.y / 64)})
            </p>
          </div>
        )}

        {/* Tab Content 3: Clue Cards Inspector */}
        {activeTab === 'clues' && (
          <div className="clue-cards-panel" style={styles.panelBox}>
            <h3 style={styles.panelHeading}>🗂️ COLLECTED PHYSICAL CARDS</h3>
            <div style={styles.cardGrid}>
              {state.inventory.map((item, idx) => (
                <div
                  key={idx}
                  style={styles.inventoryCard}
                  onClick={() => {
                    soundEngine.playBeep(700);
                    setSelectedClue(item);
                  }}
                >
                  <span style={{ fontSize: '1.4rem' }}>📜</span>
                  <span style={styles.cardName}>{item.replace('_', ' ').toUpperCase()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GM NPC Dialogue & Hints Section */}
        <div className="gm-broadcast-panel" style={styles.broadcastBox}>
          <h4 style={styles.broadcastTitle}>📡 TRANSMISSION & HINTS STREAM</h4>
          <div style={styles.broadcastMessage}>
            <strong>AI GUIDE:</strong> {state.gmEvents.npcDialogue}
          </div>
          {state.gmEvents.hintsSent.length > 0 && (
            <div style={styles.hintsList}>
              {state.gmEvents.hintsSent.slice(-2).map(hint => (
                <div key={hint.id} style={styles.hintItem}>
                  <span style={{ color: 'var(--accent)' }}>[{hint.timestamp}]</span> {hint.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clue Inspector Modal */}
      {selectedClue && (
        <div style={styles.modalBackdrop} onClick={() => setSelectedClue(null)}>
          <div style={styles.modalContent} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: 0, color: 'var(--accent)' }}>DOCUMENT: {selectedClue.toUpperCase()}</h3>
            <p style={{ margin: '15px 0', lineHeight: '1.5' }}>
              Detailed physical document blueprint containing high-resolution schematics for Sector Alpha escape doors. Communicate all deciphered formulas with Hacker (P2) via voice or chat!
            </p>
            <button
              style={styles.closeBtn}
              onClick={() => { soundEngine.playClick(); setSelectedClue(null); }}
            >
              CLOSE INSPECTOR
            </button>
          </div>
        </div>
      )}

      {/* Puzzle Modal Overlay in Analyst View */}
      {activeModal === 'terminal' && (
        <HackTerminal isOpen={true} onClose={() => setActiveModal(null)} viewMode="analyst" />
      )}
      {activeModal === 'energyMatrix' && (
        <EnergyMatrix isOpen={true} onClose={() => setActiveModal(null)} viewMode="analyst" />
      )}
      {activeModal === 'safeBox' && (
        <SafeBox isOpen={true} onClose={() => setActiveModal(null)} role="analyst" />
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
  tabsRow: {
    display: 'flex',
    gap: '6px'
  },
  tabBtn: {
    flex: 1,
    background: 'rgba(0,0,0,0.3)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-muted)',
    padding: '8px 4px',
    fontSize: '0.75rem',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  activeTab: {
    background: 'var(--accent)',
    color: 'var(--bg-color)',
    borderColor: 'var(--accent)',
    fontWeight: 'bold'
  },
  panelBox: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    background: 'rgba(0, 0, 0, 0.25)',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    overflowY: 'auto'
  },
  panelHeading: {
    margin: 0,
    fontSize: '0.9rem',
    color: 'var(--text-main)',
    letterSpacing: '1px'
  },
  noteCard: {
    background: 'rgba(15, 23, 42, 0.6)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    padding: '10px',
    cursor: 'pointer',
    transition: 'border-color 0.2s ease'
  },
  noteTitle: {
    margin: '0 0 6px 0',
    fontSize: '0.85rem',
    color: 'var(--accent)'
  },
  noteText: {
    margin: 0,
    fontSize: '0.8rem',
    lineHeight: '1.4'
  },
  blueprintGraph: {
    width: '100%',
    height: '180px',
    background: '#040d1a',
    border: '1px stroke #1d4ed8',
    borderRadius: '8px',
    position: 'relative',
    padding: '10px'
  },
  blueprintRoom: {
    width: '100%',
    height: '100%',
    border: '2px dashed #38bdf8',
    position: 'relative'
  },
  nodeDot: {
    position: 'absolute',
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    border: '2px solid',
    background: '#000',
    transform: 'translate(-50%, -50%)'
  },
  dotLabel: {
    position: 'absolute',
    top: '14px',
    left: '-20px',
    fontSize: '9px',
    color: '#ffffff',
    whiteSpace: 'nowrap'
  },
  playerMarker: {
    position: 'absolute',
    width: '16px',
    height: '16px',
    borderRadius: '50%',
    background: '#38bdf8',
    color: '#000',
    fontSize: '9px',
    fontWeight: 'bold',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    transform: 'translate(-50%, -50%)'
  },
  playerPulse: {
    position: 'absolute',
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    border: '1px solid #38bdf8',
    animation: 'pulse 1.5s infinite'
  },
  cardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
    gap: '10px'
  },
  inventoryCard: {
    background: 'rgba(56, 189, 248, 0.1)',
    border: '1px solid #38bdf8',
    borderRadius: '6px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer'
  },
  cardName: {
    fontSize: '0.7rem',
    fontWeight: 'bold',
    textAlign: 'center'
  },
  broadcastBox: {
    background: 'rgba(0, 0, 0, 0.4)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  broadcastTitle: {
    margin: 0,
    fontSize: '0.8rem',
    color: 'var(--accent)'
  },
  broadcastMessage: {
    fontSize: '0.8rem',
    lineHeight: '1.3'
  },
  hintsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    marginTop: '4px'
  },
  hintItem: {
    fontSize: '0.75rem',
    background: 'rgba(255, 255, 255, 0.05)',
    padding: '4px 6px',
    borderRadius: '4px'
  },
  modalBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000
  },
  modalContent: {
    background: 'var(--bg-color)',
    border: '2px solid var(--accent)',
    padding: '24px',
    borderRadius: '12px',
    maxWidth: '450px',
    width: '90%'
  },
  closeBtn: {
    background: 'var(--accent)',
    color: 'var(--bg-color)',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '6px',
    fontWeight: 'bold',
    cursor: 'pointer'
  }
};
