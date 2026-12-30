import React, { useEffect, useState, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import { soundEngine } from '../../utils/soundEngine';

const ROLE_OPTIONS = [
  { id: 'analyst', label: 'P1 Analyst', icon: '📜', desc: 'Planos, pistas y claves físicas' },
  { id: 'hacker', label: 'P2 Hacker', icon: '💻', desc: 'Terminal, matriz y caja fuerte' },
  { id: 'gm', label: 'Game Master', icon: '🎛️', desc: 'Eventos, pistas y monitor en vivo' }
];

const DIFFICULTY_OPTIONS = [
  { id: 'relaxed', label: 'Relajado', detail: '180s · 3 nodos' },
  { id: 'normal', label: 'Normal', detail: '120s · 4 nodos' },
  { id: 'hard', label: 'Extremo', detail: '75s · 5 nodos' }
];

const THEME_OPTIONS = [
  { id: 'tech', label: 'Cyber' },
  { id: 'magic', label: 'Magic' },
  { id: 'neutral', label: 'Neutral' }
];

function formatSeconds(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function LobbyView() {
  const {
    state,
    actions,
    playerName,
    setPlayerName,
    roomError,
    setRoomError,
    connectionStatus,
    createRoom,
    joinRoom,
    startSolo
  } = useGame();

  const [selectedRole, setSelectedRole] = useState('analyst');
  const [selectedDifficulty, setSelectedDifficulty] = useState('normal');
  const [joinCode, setJoinCode] = useState('');
  const [activeRooms, setActiveRooms] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [isCreating, setIsCreating] = useState(false);

  const fetchLobbyData = useCallback(async () => {
    try {
      const [roomsRes, lbRes] = await Promise.all([
        fetch('/api/rooms'),
        fetch('/api/leaderboard')
      ]);
      if (roomsRes.ok) {
        const data = await roomsRes.json();
        setActiveRooms(data.rooms || []);
      }
      if (lbRes.ok) {
        const data = await lbRes.json();
        setLeaderboard(data.leaderboard || []);
      }
    } catch {
      // Server may be offline in pure static preview
    }
  }, []);

  useEffect(() => {
    fetchLobbyData();
    const timer = setInterval(fetchLobbyData, 5000);
    return () => clearInterval(timer);
  }, [fetchLobbyData]);

  const handleCreateRoom = async () => {
    soundEngine.playClick();
    setIsCreating(true);
    await createRoom({
      theme: state.theme,
      difficulty: selectedDifficulty,
      role: selectedRole,
      name: playerName
    });
    setIsCreating(false);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    soundEngine.playClick();
    joinRoom({
      code: joinCode,
      role: selectedRole,
      name: playerName
    });
  };

  return (
    <div style={styles.page}>
      <div style={styles.wrapper}>
        {/* Hero */}
        <header style={styles.hero}>
          <div style={styles.heroBadge}>● MULTIJUGADOR EN TIEMPO REAL · SECTOR ALFA</div>
          <h1 style={styles.title}>ESCAPE ROOM RPG</h1>
          <p style={styles.subtitle}>
            Coopera en vivo desde distintos dispositivos como <strong>Analyst</strong>, <strong>Hacker</strong> y <strong>Game Master</strong>.
            Cada sala genera códigos, circuitos y frecuencias acústicas aleatorias.
          </p>

          <div style={styles.themeBar}>
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  soundEngine.playClick();
                  actions.setTheme(t.id);
                }}
                style={{
                  ...styles.chipBtn,
                  ...(state.theme === t.id ? styles.chipActive : {})
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {roomError && (
          <div style={styles.errorBanner}>
            <span>⚠️ {roomError}</span>
            <button onClick={() => setRoomError('')} style={styles.dismissBtn}>✕</button>
          </div>
        )}

        {/* Main Grid */}
        <div style={styles.grid}>
          {/* Left: Player + Create / Join */}
          <section className="glass-panel" style={styles.panel}>
            <h2 style={styles.panelTitle}>1. Tu operativo</h2>
            <input
              type="text"
              placeholder="Tu alias (ej. Nova)"
              value={playerName}
              maxLength={24}
              onChange={(e) => setPlayerName(e.target.value)}
              style={styles.input}
            />

            <div style={styles.roleGrid}>
              {ROLE_OPTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedRole(r.id);
                  }}
                  style={{
                    ...styles.roleCard,
                    ...(selectedRole === r.id ? styles.roleCardActive : {})
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>{r.icon}</span>
                  <strong style={{ fontSize: '0.85rem' }}>{r.label}</strong>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{r.desc}</span>
                </button>
              ))}
            </div>

            <h2 style={{ ...styles.panelTitle, marginTop: '18px' }}>2. Crear sala dinámica</h2>
            <div style={styles.diffRow}>
              {DIFFICULTY_OPTIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedDifficulty(d.id);
                  }}
                  style={{
                    ...styles.diffBtn,
                    ...(selectedDifficulty === d.id ? styles.diffBtnActive : {})
                  }}
                >
                  <strong>{d.label}</strong>
                  <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>{d.detail}</span>
                </button>
              ))}
            </div>

            <div style={styles.ctaRow}>
              <button
                onClick={handleCreateRoom}
                disabled={isCreating || connectionStatus === 'connecting'}
                style={styles.primaryBtn}
              >
                {isCreating ? 'CREANDO SALA...' : 'CREAR SALA'}
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  startSolo({
                    theme: state.theme,
                    difficulty: selectedDifficulty,
                    role: selectedRole
                  });
                }}
                style={styles.secondaryBtn}
              >
                MODO SOLO
              </button>
            </div>

            <h2 style={{ ...styles.panelTitle, marginTop: '18px' }}>3. Unirse con código</h2>
            <form onSubmit={handleJoinSubmit} style={styles.joinForm}>
              <input
                type="text"
                placeholder="EJ: K7M2"
                value={joinCode}
                maxLength={6}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                style={{ ...styles.input, textTransform: 'uppercase', letterSpacing: '3px', fontWeight: 'bold' }}
              />
              <button type="submit" style={styles.joinBtn}>ENTRAR</button>
            </form>
          </section>

          {/* Right: Active Rooms & Hall of Fame */}
          <div style={styles.rightCol}>
            <section className="glass-panel" style={styles.panel}>
              <div style={styles.panelHeaderRow}>
                <h2 style={styles.panelTitle}>Salas activas ({activeRooms.length})</h2>
                <button onClick={fetchLobbyData} style={styles.refreshBtn}>↻</button>
              </div>
              {activeRooms.length === 0 ? (
                <p style={styles.emptyText}>No hay salas abiertas ahora mismo. Crea la primera y comparte el enlace.</p>
              ) : (
                <div style={styles.list}>
                  {activeRooms.map((room) => (
                    <div key={room.code} style={styles.roomItem}>
                      <div>
                        <div style={styles.roomCodeRow}>
                          <strong style={styles.roomCode}>{room.code}</strong>
                          <span style={styles.badge}>{room.difficultyLabel}</span>
                          <span style={styles.badge}>{room.theme.toUpperCase()}</span>
                        </div>
                        <div style={styles.roomMeta}>
                          {room.playerCount} conectado(s) · {room.solvedCount}/3 puzzles · {room.gameStatus === 'escaped' ? 'COMPLETADA' : room.gameStatus === 'failed' ? 'BLOQUEADA' : 'EN CURSO'}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          joinRoom({ code: room.code, role: selectedRole, name: playerName });
                        }}
                        style={styles.quickJoinBtn}
                      >
                        Unirse
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="glass-panel" style={styles.panel}>
              <h2 style={styles.panelTitle}>🏆 Mejores escapes</h2>
              {leaderboard.length === 0 ? (
                <p style={styles.emptyText}>Aún no hay escapes registrados. ¡Estrena el marcador!</p>
              ) : (
                <div style={styles.list}>
                  {leaderboard.slice(0, 6).map((entry, idx) => (
                    <div key={`${entry.roomCode}_${entry.completedAt}_${idx}`} style={styles.lbItem}>
                      <span style={styles.lbRank}>#{idx + 1}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                          {entry.players.join(', ')}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {entry.roomCode} · {entry.difficulty} · {entry.theme} · {entry.attempts} fallo(s)
                        </div>
                      </div>
                      <strong style={{ color: 'var(--accent)', fontSize: '0.95rem' }}>
                        {formatSeconds(entry.elapsedSeconds)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    width: '100%',
    padding: '24px 16px 40px',
    boxSizing: 'border-box',
    overflowY: 'auto',
    display: 'flex',
    justifyContent: 'center'
  },
  wrapper: {
    width: '100%',
    maxWidth: '1100px',
    display: 'flex',
    flexDirection: 'column',
    gap: '18px'
  },
  hero: {
    textAlign: 'center',
    padding: '12px 10px 4px'
  },
  heroBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '999px',
    border: '1px solid var(--accent)',
    color: 'var(--accent)',
    fontSize: '0.72rem',
    letterSpacing: '1.5px',
    fontWeight: 700,
    marginBottom: '10px'
  },
  title: {
    margin: 0,
    fontSize: 'clamp(1.9rem, 4.5vw, 3rem)',
    letterSpacing: '3px',
    textShadow: '0 0 18px var(--accent)'
  },
  subtitle: {
    margin: '8px auto 14px',
    maxWidth: '680px',
    color: 'var(--text-muted)',
    fontSize: '0.95rem',
    lineHeight: 1.5
  },
  themeBar: {
    display: 'inline-flex',
    gap: '8px'
  },
  chipBtn: {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-muted)',
    padding: '6px 14px',
    borderRadius: '999px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 600
  },
  chipActive: {
    background: 'var(--accent)',
    color: 'var(--bg-color)',
    borderColor: 'var(--accent)'
  },
  errorBanner: {
    background: 'rgba(239, 68, 68, 0.16)',
    border: '1px solid #ef4444',
    color: '#fecaca',
    padding: '10px 14px',
    borderRadius: '10px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.88rem'
  },
  dismissBtn: {
    background: 'transparent',
    border: 'none',
    color: '#fecaca',
    cursor: 'pointer',
    fontSize: '1rem'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '16px',
    alignItems: 'start'
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  panel: {
    padding: '18px',
    borderRadius: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  panelHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  panelTitle: {
    margin: 0,
    fontSize: '0.95rem',
    letterSpacing: '1px',
    color: 'var(--accent)',
    textTransform: 'uppercase'
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    background: 'rgba(0,0,0,0.35)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-main)',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '0.95rem',
    fontFamily: 'inherit'
  },
  roleGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px'
  },
  roleCard: {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-main)',
    borderRadius: '10px',
    padding: '10px 8px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: '4px',
    cursor: 'pointer'
  },
  roleCardActive: {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 12px rgba(0, 240, 255, 0.25)',
    background: 'rgba(255,255,255,0.1)'
  },
  diffRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px'
  },
  diffBtn: {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-main)',
    borderRadius: '8px',
    padding: '8px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    cursor: 'pointer',
    fontSize: '0.82rem'
  },
  diffBtnActive: {
    borderColor: 'var(--accent)',
    background: 'rgba(255,255,255,0.12)',
    color: 'var(--accent)'
  },
  ctaRow: {
    display: 'flex',
    gap: '10px',
    marginTop: '4px'
  },
  primaryBtn: {
    flex: 2,
    background: 'var(--accent)',
    color: 'var(--bg-color)',
    border: 'none',
    borderRadius: '8px',
    padding: '12px',
    fontWeight: 800,
    letterSpacing: '1px',
    cursor: 'pointer'
  },
  secondaryBtn: {
    flex: 1,
    background: 'rgba(255,255,255,0.06)',
    color: 'var(--text-main)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '12px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  joinForm: {
    display: 'flex',
    gap: '8px'
  },
  joinBtn: {
    background: 'rgba(255,255,255,0.12)',
    color: 'var(--text-main)',
    border: '1px solid var(--accent)',
    borderRadius: '8px',
    padding: '0 18px',
    fontWeight: 700,
    cursor: 'pointer'
  },
  refreshBtn: {
    background: 'transparent',
    border: '1px solid var(--border-color)',
    color: 'var(--text-main)',
    borderRadius: '6px',
    padding: '2px 8px',
    cursor: 'pointer'
  },
  emptyText: {
    margin: 0,
    color: 'var(--text-muted)',
    fontSize: '0.85rem'
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  roomItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    borderRadius: '10px',
    background: 'rgba(0,0,0,0.28)',
    border: '1px solid var(--border-color)'
  },
  roomCodeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap'
  },
  roomCode: {
    fontSize: '1rem',
    letterSpacing: '2px',
    color: 'var(--accent)'
  },
  badge: {
    fontSize: '0.68rem',
    padding: '2px 6px',
    borderRadius: '4px',
    background: 'rgba(255,255,255,0.08)',
    color: 'var(--text-muted)'
  },
  roomMeta: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '3px'
  },
  quickJoinBtn: {
    background: 'var(--accent)',
    color: 'var(--bg-color)',
    border: 'none',
    borderRadius: '6px',
    padding: '6px 12px',
    fontWeight: 700,
    cursor: 'pointer',
    fontSize: '0.8rem'
  },
  lbItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 10px',
    borderRadius: '8px',
    background: 'rgba(0,0,0,0.25)',
    border: '1px solid var(--border-color)'
  },
  lbRank: {
    fontWeight: 800,
    color: 'var(--accent)',
    width: '28px'
  }
};
