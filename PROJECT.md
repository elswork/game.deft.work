# Project: Escape Room RPG Web Platform

## Architecture
- **State Layer (`src/context/GameContext.jsx`)**: Central reactive store holding active perspective (`analyst` | `hacker` | `gm`), active theme (`tech` | `magic` | `neutral`), 2D room map grid, player position, camera offset, inventory, puzzle completion states (`hackTerminal`, `energyMatrix`, `safeBox`), and GM event overrides (`alarm`, `fog`, `overload`, `hints`, `npcMessage`).
- **Audio Synthesizer (`src/utils/soundEngine.js`)**: Pure Web Audio API synthesizer for procedural sound effects (UI clicks, keypad beeps, alarm sirens, power glitches, lock unlock tones, victory fanfare).
- **2D Exploration Engine (`src/components/canvas/RoomCanvas.jsx` & `useRoomEngine.js`)**: Canvas 2D engine rendering tilemaps, player avatar, camera follow with smooth lerp, collision detection (AABB), hot spots, and 30s procedural map refresh.
- **Asymmetric Perspective Views (`src/components/views/`)**:
  - `AnalystView.jsx`: Physical room view with wall blueprints, scribbled notes, physical safe lock combination clues.
  - `HackerView.jsx`: Cyber terminal overlay with keypad modal, energy node grid, encrypted data streams.
  - `GMDashboardView.jsx`: Omniscient master view with player position tracking, event injection triggers, NPC chat console, adaptive hints.
- **Interconnected Puzzles (`src/components/puzzles/`)**:
  - `HackTerminal.jsx`: 4-digit keypad puzzle. Analyst holds deciphering clue; Hacker enters code.
  - `EnergyMatrix.jsx`: Node graph puzzle. Analyst holds power flow diagram; Hacker connects matrix wires.
  - `SafeBox.jsx`: Timed dial & audio pitch lock. Analyst hears pitch tone / combination pattern; Hacker turns dial.
- **Chameleon Visual & Responsive System (`src/index.css` & `src/App.css`)**: Dynamic CSS skinning (`[data-theme="tech"]`, `[data-theme="magic"]`, `[data-theme="neutral"]`), glassmorphism, responsive mobile D-pad, Fullscreen API support.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Central Game State Context | React Context & reducer for shared asymmetric state, roles, puzzles, hazards | M1 | Survey |
| 2 | Pure Web Audio API SFX | Procedural audio synthesis engine for clicks, beeps, sirens, locks, victory | M1 | Survey |
| 3 | Asymmetric Role Views | Analyst (P1), Hacker (P2), GM view selector and unique rendering | M1 | Survey |
| 4 | 2D Canvas Room Engine | Interactive 2D tilemap canvas, player avatar, camera follow, AABB collisions | M1 | Survey |
| 5 | Dynamic Map Regeneration | 30-second map morphing/re-generation with obstacle updates | M1 | Survey |
| 6 | Responsive & Mobile D-Pad | Touch Virtual D-Pad, Action button, layout scaling, Fullscreen toggle | M1 | Survey |
| 7 | Hack Terminal Puzzle (4-Digit) | 4-digit code puzzle with Analyst clue & Hacker input keypad | M2 | Survey |
| 8 | Energy Matrix Puzzle | Interactive node connection graph puzzle with Analyst diagram | M2 | Survey |
| 9 | Safe Box Timed & Audio Lock | Timed dial lock with Web Audio pitch synthesis & Analyst combination clue | M2 | Survey |
| 10| Live Player Monitoring | GM live view tracking P1 & P2 coordinates, current puzzle, attempt counters | M3 | Survey |
| 11| Environmental Event Injection | GM toggles for Alarm (siren/red strobe), Fog overlay, Overload glitch FX | M3 | Survey |
| 12| Adaptive Hints & Frustration Detect| Automatic frustation detection + manual GM hint injection to player HUD | M3 | Survey |
| 13| NPC Broadcast & Dialogue Override| GM NPC console to send custom narrative notes and dialogue updates | M3 | Survey |
| 14| Chameleon Visual Skins | Cyberpunk Neon, Dark Magic Fantasy, Neutral Minimalist CSS themes & FX | M4 | Survey |
| 15| E2E Testing Suite | Comprehensive Tiers 1-4 test suite & validation runner | E2E | Survey |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Asymmetric Core & 2D Exploration Engine | Features 1-6: GameContext, soundEngine, Role Switching, RoomCanvas 2D, Map Regen, Mobile Touch | None | DONE |
| M2 | Interconnected Puzzle Suite | Features 7-9: HackTerminal, EnergyMatrix, SafeBox with Web Audio tones | M1 | DONE |
| M3 | Live GM Dashboard & Event System | Features 10-13: Live monitor, Event injection (Alarm/Fog/Overload), Hints, NPC console | M1 | DONE |
| M4 | Chameleon Theme Engine & UI Polish | Feature 14: Cyber, Magic, Neutral skins, glassmorphism, responsive polish | M1, M2, M3 | DONE |
| E2E | E2E Test Suite Creation | Feature 15: Create opaque-box E2E test runner and test cases (Tiers 1-4) | None (Parallel) | DONE |

## Interface Contracts
### `GameContext` State Schema
```javascript
{
  role: 'analyst' | 'hacker' | 'gm',
  theme: 'tech' | 'magic' | 'neutral',
  isFullscreen: boolean,
  player: { x: number, y: number, room: string },
  inventory: Array<string>,
  puzzles: {
    terminal: { solved: boolean, attempts: number, code: string },
    energyMatrix: { solved: boolean, connections: Array<[number, number]>, required: Array<[number, number]> },
    safeBox: { solved: boolean, timerSeconds: number, targetPitch: number, currentPitch: number, combination: Array<number> }
  },
  gmEvents: {
    alarmActive: boolean,
    fogActive: boolean,
    overloadActive: boolean,
    hintsSent: Array<{ timestamp: string, text: string }>,
    npcDialogue: string
  }
}
```

### `soundEngine.js` API
```javascript
export const soundEngine = {
  playClick: () => void,
  playBeep: (frequency = 800) => void,
  playSuccess: () => void,
  playFailure: () => void,
  playAlarmSiren: (active: boolean) => void,
  playOverloadGlitch: () => void,
  playPitchTone: (freq: number) => void,
  playVictoryFanfare: () => void
}
```

## Code Layout
```
src/
├── context/
│   └── GameContext.jsx          # Shared state & reducer
├── utils/
│   └── soundEngine.js           # Web Audio API synthesizer
├── hooks/
│   └── useRoomEngine.js         # Canvas 2D engine loop & controls
├── components/
│   ├── canvas/
│   │   ├── RoomCanvas.jsx       # 2D Canvas tilemap & player avatar
│   │   └── TouchControls.jsx    # Mobile Virtual D-Pad & Action button
│   ├── views/
│   │   ├── AnalystView.jsx      # P1 Analyst physical view
│   │   ├── HackerView.jsx       # P2 Hacker cyber view
│   │   ├── GMDashboardView.jsx  # GM Omniscient Master View
│   │   └── VictoryView.jsx      # Escaped / Victory Screen
│   ├── puzzles/
│   │   ├── HackTerminal.jsx     # 4-digit code puzzle
│   │   ├── EnergyMatrix.jsx     # Node grid connection puzzle
│   │   └── SafeBox.jsx          # Timed & audio lock puzzle
│   ├── gm/
│   │   ├── EventInjection.jsx   # Alarm, Fog, Overload controls
│   │   ├── PlayerMonitor.jsx    # Live P1/P2 state tracking
│   │   ├── HintSystem.jsx       # Adaptive & manual hints
│   │   └── NPCConsole.jsx       # NPC override broadcast
│   └── common/
│       ├── Header.jsx           # Role & Theme selector, Fullscreen toggle
│       └── HazardOverlay.jsx    # Alarm strobe, Fog particles, Overload glitch
├── index.css                    # Chameleon root theme variables & glassmorphism
└── App.jsx                      # Main app shell & view router
```
