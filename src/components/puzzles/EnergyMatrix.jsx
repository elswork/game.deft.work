import React, { useState } from 'react';
import { useGame } from '../../context/GameContext.js';
import { soundEngine } from '../../utils/soundEngine.js';

export function EnergyMatrix({ isOpen = true, onClose, viewMode, gridSize = 4, onSolved }) {
  const { state, actions } = useGame();
  const [selectedNode, setSelectedNode] = useState(null);
  const currentRole = viewMode || state.role;
  const matrix = state.puzzles.energyMatrix;

  if (!isOpen) return null;

  const totalNodes = gridSize * gridSize;

  const getNodeCoords = (idx) => {
    const col = idx % gridSize;
    const row = Math.floor(idx / gridSize);
    const step = 100 / gridSize;
    return {
      x: col * step + step / 2,
      y: row * step + step / 2
    };
  };

  const handleNodeClick = (nodeIdx) => {
    if (matrix.solved || currentRole !== 'hacker') return;

    soundEngine.playClick();

    if (selectedNode === null) {
      setSelectedNode(nodeIdx);
    } else if (selectedNode === nodeIdx) {
      // Deselect if clicking the same node
      setSelectedNode(null);
    } else {
      // Toggle connection between selectedNode and nodeIdx
      const pair = [selectedNode, nodeIdx];
      actions.toggleEnergyConnection(pair);
      setSelectedNode(null);

      // Check if this action solved it
      const currentConns = matrix.connections;
      const normPair = [Math.min(selectedNode, nodeIdx), Math.max(selectedNode, nodeIdx)];
      const alreadyExists = currentConns.some(c => c[0] === normPair[0] && c[1] === normPair[1]);
      const nextConns = alreadyExists
        ? currentConns.filter(c => !(c[0] === normPair[0] && c[1] === normPair[1]))
        : [...currentConns, normPair];

      const isSolvedNow = matrix.required.every(([rA, rB]) =>
        nextConns.some(([cA, cB]) => (cA === rA && cB === rB) || (cA === rB && cB === rA))
      );

      if (isSolvedNow && onSolved) {
        onSolved();
      }
    }
  };

  return (
    <div className="modal-backdrop energy-matrix-backdrop" style={styles.backdrop} onClick={onClose}>
      <div
        className="glass-panel energy-matrix-modal"
        style={{
          ...styles.modalContent,
          borderColor: matrix.solved ? '#00ff80' : 'var(--accent, #00f0ff)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.3rem' }}>⚡</span>
            <h3 style={styles.title}>ENERGY MATRIX CONNECTOR</h3>
          </div>
          {onClose && (
            <button style={styles.closeBtn} onClick={onClose} aria-label="Close modal">
              ✕
            </button>
          )}
        </div>

        {/* View Mode Switch */}
        {currentRole === 'analyst' ? (
          <div className="analyst-schematic-blueprint" style={styles.analystBox}>
            <h4 style={{ margin: '0 0 10px 0', color: 'var(--accent, #00f0ff)', fontSize: '0.95rem' }}>
              📐 POWER FLOW SCHEMATIC DIAGRAM
            </h4>

            <div style={styles.blueprintCard}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted, #94a3b8)', marginBottom: '8px' }}>
                Required Power Circuit Node Connections:
              </div>

              <div style={styles.diagramPath}>
                <span style={styles.pathNode}>NODE 0</span>
                <span style={{ color: '#00f0ff' }}>➔</span>
                <span style={styles.pathNode}>NODE 1</span>
                <span style={{ color: '#00f0ff' }}>➔</span>
                <span style={styles.pathNode}>NODE 2</span>
                <span style={{ color: '#00f0ff' }}>➔</span>
                <span style={styles.pathNode}>NODE 3</span>
              </div>

              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)', marginTop: '12px', lineHeight: '1.4' }}>
                Instruct Hacker (P2) to route energy wires through pairs:
                <strong style={{ color: '#00ff80' }}> (0,1) - (1,2) - (2,3) </strong>
                in the 4x4 matrix grid.
              </p>
            </div>

            <div style={styles.statusInfoRow}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)' }}>Active Wires: </span>
                <strong>{matrix.connections.length} / {matrix.required.length}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)' }}>Matrix Grid: </span>
                <strong style={{ color: matrix.solved ? '#00ff80' : '#ff9900' }}>
                  {matrix.solved ? '⚡ GRID ONLINE' : '⚠️ DISCONNECTED'}
                </strong>
              </div>
            </div>

            <button
              style={styles.broadcastBtn}
              onClick={() => {
                soundEngine.playBeep(600);
                actions.sendHint('[ANALYST INTEL] Energy Matrix target circuit path: Connect pairs (0,1) - (1,2) - (2,3).', 'analyst');
              }}
            >
              📡 BROADCAST SCHEMATIC TO HACKER HUD
            </button>
          </div>
        ) : (
          <div className="hacker-matrix-panel" style={styles.hackerBox}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)', textAlign: 'center' }}>
              {matrix.solved
                ? '⚡ MATRIX SOLVED & POWER GRID ONLINE'
                : selectedNode !== null
                ? `Node ${selectedNode} selected. Click another node to connect/disconnect wire.`
                : 'Click a node, then click a second node to connect/disconnect energy wire:'}
            </div>

            {/* 4x4 Grid Container with SVG Overlay */}
            <div style={styles.gridContainer}>
              {/* SVG Wires Overlay */}
              <svg style={styles.svgOverlay} viewBox="0 0 100 100" preserveAspectRatio="none">
                {matrix.connections.map(([nA, nB], idx) => {
                  const pA = getNodeCoords(nA);
                  const pB = getNodeCoords(nB);
                  return (
                    <line
                      key={idx}
                      x1={`${pA.x}%`}
                      y1={`${pA.y}%`}
                      x2={`${pB.x}%`}
                      y2={`${pB.y}%`}
                      stroke={matrix.solved ? '#00ff80' : '#00f0ff'}
                      strokeWidth="2.5"
                      strokeDasharray={matrix.solved ? 'none' : '4 2'}
                    />
                  );
                })}
              </svg>

              {/* 16 Nodes Rendered as Grid Buttons */}
              <div
                style={{
                  ...styles.nodeGrid,
                  gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                  gridTemplateRows: `repeat(${gridSize}, 1fr)`
                }}
              >
                {Array.from({ length: totalNodes }).map((_, idx) => {
                  const isSelected = selectedNode === idx;
                  const isConnected = matrix.connections.some(([a, b]) => a === idx || b === idx);
                  return (
                    <button
                      key={idx}
                      disabled={matrix.solved}
                      onClick={() => handleNodeClick(idx)}
                      style={{
                        ...styles.nodeBtn,
                        borderColor: isSelected
                          ? '#ff9900'
                          : matrix.solved
                          ? '#00ff80'
                          : isConnected
                          ? '#00f0ff'
                          : 'var(--border-color, rgba(255,255,255,0.15))',
                        background: isSelected
                          ? 'rgba(255, 153, 0, 0.4)'
                          : matrix.solved
                          ? 'rgba(0, 255, 128, 0.2)'
                          : isConnected
                          ? 'rgba(0, 240, 255, 0.2)'
                          : 'rgba(0, 0, 0, 0.5)',
                        color: isSelected
                          ? '#ff9900'
                          : matrix.solved
                          ? '#00ff80'
                          : isConnected
                          ? '#00f0ff'
                          : 'var(--text-main, #ffffff)',
                        boxShadow: isSelected
                          ? '0 0 12px rgba(255, 153, 0, 0.6)'
                          : isConnected
                          ? '0 0 8px rgba(0, 240, 255, 0.4)'
                          : 'none',
                        cursor: matrix.solved ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {idx}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div style={styles.footer}>
              {matrix.solved ? (
                <span style={{ color: '#00ff80', fontWeight: 'bold' }}>
                  ⚡ POWER GRID RESTORED - MATRIX ONLINE
                </span>
              ) : (
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #94a3b8)' }}>
                  Active Wires: {matrix.connections.length} | Target Required: {matrix.required.length}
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
    maxWidth: '480px',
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
  blueprintCard: {
    background: 'rgba(0, 0, 0, 0.4)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '8px',
    padding: '14px',
    textAlign: 'center'
  },
  diagramPath: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
    margin: '10px 0',
    flexWrap: 'wrap'
  },
  pathNode: {
    background: 'rgba(0, 240, 255, 0.15)',
    border: '1px solid #00f0ff',
    color: '#00f0ff',
    padding: '4px 8px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontWeight: 'bold',
    fontSize: '0.85rem'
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
    gap: '14px'
  },
  gridContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: '1 / 1',
    background: '#040d1a',
    border: '1px solid var(--border-color, rgba(0, 240, 255, 0.3))',
    borderRadius: '8px',
    padding: '10px',
    boxSizing: 'border-box'
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: 1
  },
  nodeGrid: {
    display: 'grid',
    gap: '10px',
    width: '100%',
    height: '100%',
    position: 'relative',
    zIndex: 2
  },
  nodeBtn: {
    width: '100%',
    height: '100%',
    borderRadius: '6px',
    border: '2px solid',
    fontFamily: 'monospace',
    fontWeight: 'bold',
    fontSize: '0.95rem',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    transition: 'all 0.15s ease'
  },
  footer: {
    textAlign: 'center',
    background: 'rgba(0, 0, 0, 0.4)',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    borderRadius: '6px',
    padding: '8px 12px'
  }
};
