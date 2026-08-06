import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [theme, setTheme] = useState('neutral');

  // Aplicar el tema dinámico al cambiar el estado
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <div className="gm-dashboard">
      <header className="glass-panel top-bar">
        <h1>GM Dashboard</h1>
        <div className="theme-selector">
          <button onClick={() => setTheme('tech')} className={theme === 'tech' ? 'active' : ''}>Cyber</button>
          <button onClick={() => setTheme('magic')} className={theme === 'magic' ? 'active' : ''}>Magic</button>
          <button onClick={() => setTheme('neutral')} className={theme === 'neutral' ? 'active' : ''}>Neutral</button>
        </div>
      </header>

      <div className="main-content">
        {/* Panel Izquierdo: Control de Asimetría */}
        <aside className="glass-panel sidebar">
          <h2>Players (Asymmetric View)</h2>
          <ul className="player-list">
            <li>
              <span>Player 1 (Analyst)</span>
              <div className="status online"></div>
            </li>
            <li>
              <span>Player 2 (Hacker)</span>
              <div className="status online"></div>
            </li>
          </ul>
          <button className="action-btn" style={{marginTop: 'auto'}}>Toggle Filters</button>
        </aside>

        {/* Escenario Central: Inyección de Puzles */}
        <section className="glass-panel center-stage">
          <h2>Active Puzzle Module: Grid Lock</h2>
          <div className="puzzle-preview">
            <p style={{fontStyle: 'italic', color: 'var(--text-muted)'}}>
              AI Generated Prompt: "A metallic vault door with glowing neon runes"
            </p>
            <div className="art-box"></div>
            <p><strong>Logic:</strong> Math sequence (4 digits)</p>
          </div>
          <button className="action-btn">Inject Puzzle to Players</button>
        </section>

        {/* Panel Derecho: Intervención de NPCs */}
        <aside className="glass-panel sidebar right">
          <h2>NPC Control Override</h2>
          <textarea placeholder="Write a direct message or voice-prompt to the players as the AI Guide..."></textarea>
          <button className="action-btn">Send (Override Mode)</button>
        </aside>
      </div>
    </div>
  );
}

export default App;
