import React, { useEffect } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { Header } from './components/common/Header';
import { AnalystView } from './components/views/AnalystView';
import { HackerView } from './components/views/HackerView';
import { GMDashboardView } from './components/views/GMDashboardView';
import { VictoryView } from './components/views/VictoryView';
import { TouchControls } from './components/canvas/TouchControls';
import { HazardOverlay } from './components/common/HazardOverlay';
import { LobbyView } from './components/lobby/LobbyView';
import './App.css';

function MainShell() {
  const { state, isInLobby } = useGame();

  // Dynamic DOM theme binding
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-role', state.role);
  }, [state.theme, state.role]);

  if (isInLobby) {
    return (
      <div className="app-container" data-theme={state.theme} data-role={state.role}>
        <LobbyView />
      </div>
    );
  }

  const isGameOver = state.gameStatus !== 'playing';

  return (
    <div className="app-container" data-theme={state.theme} data-role={state.role}>
      <Header />
      <HazardOverlay />

      <main className="main-viewport" style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
        {isGameOver ? (
          <VictoryView />
        ) : (
          <>
            {state.role === 'analyst' && <AnalystView />}
            {state.role === 'hacker' && <HackerView />}
            {state.role === 'gm' && <GMDashboardView />}
          </>
        )}
      </main>

      {/* Render touch controls on mobile & touch devices */}
      {!isGameOver && (
        <TouchControls
          onDirectionChange={(_vec) => {
            if (_vec) {
              window.dispatchEvent(new CustomEvent('touch-direction', { detail: _vec }));
            }
          }}
          onActionPress={() => {
            // Trigger E key or touch action
            const event = new KeyboardEvent('keydown', { key: 'e', bubbles: true });
            window.dispatchEvent(event);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <MainShell />
    </GameProvider>
  );
}
