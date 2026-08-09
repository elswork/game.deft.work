import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initialState, gameReducer } from '../src/context/GameContext.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

console.log('====================================================');
console.log(' M4 CHALLENGER STRESS SUITE: THEME SWITCHING & CSS ');
console.log('====================================================\n');

let passCount = 0;
let failCount = 0;

function assert(condition, testName, detail = '') {
  if (condition) {
    console.log(` [✓] PASS: ${testName}`);
    passCount++;
  } else {
    console.error(` [✗] FAIL: ${testName}${detail ? ` - ${detail}` : ''}`);
    failCount++;
  }
}

// ----------------------------------------------------
// TEST GROUP 1: Rapid Theme Toggling State Transitions
// ----------------------------------------------------
console.log('----------------------------------------------------');
console.log('GROUP 1: Rapid Theme Toggling State Transitions');
console.log('----------------------------------------------------');

try {
  let state = { ...initialState };
  assert(state.theme === 'tech', 'Initial state theme default is "tech"');

  const themes = ['magic', 'neutral', 'tech'];
  const iterationCount = 10000;
  let expectedTheme = 'tech';

  for (let i = 0; i < iterationCount; i++) {
    const nextTheme = themes[i % themes.length];
    state = gameReducer(state, { type: 'SET_THEME', payload: nextTheme });
    expectedTheme = nextTheme;
  }

  assert(
    state.theme === expectedTheme,
    `10,000 rapid theme toggles executed cleanly, final theme is "${state.theme}"`
  );
  assert(
    state.role === initialState.role &&
    state.player.x === initialState.player.x &&
    state.puzzles.terminal.code === initialState.puzzles.terminal.code,
    'Rapid theme toggling did not corrupt other state properties'
  );
} catch (err) {
  assert(false, 'Rapid theme toggling exception', err.message);
}

// ----------------------------------------------------
// TEST GROUP 2: Illegal & Edge Case Theme Parameters
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('GROUP 2: Illegal & Edge Case Theme Parameters');
console.log('----------------------------------------------------');

const illegalPayloads = [
  'invalid',
  'CYBER',
  'TECH',
  'MAGIC',
  'NEUTRAL',
  'cyberpunk',
  'dark',
  'light',
  'tech ',
  ' magic',
  '',
  null,
  undefined,
  123,
  0,
  true,
  false,
  {},
  [],
  ['tech'],
  Symbol('tech'),
  () => 'tech'
];

illegalPayloads.forEach((payload, idx) => {
  let state = { ...initialState, theme: 'magic' };
  const nextState = gameReducer(state, { type: 'SET_THEME', payload });
  assert(
    nextState.theme === 'magic' && nextState === state,
    `Illegal theme payload #${idx + 1} (${typeof payload}: ${String(payload)}) is rejected without mutating state`
  );
});

// ----------------------------------------------------
// TEST GROUP 3: Theme State Persistence Across Actions
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('GROUP 3: Theme State Persistence Across Actions');
console.log('----------------------------------------------------');

const themesToTest = ['tech', 'magic', 'neutral'];

themesToTest.forEach((themeName) => {
  let state = gameReducer(initialState, { type: 'SET_THEME', payload: themeName });

  // 1. Role switch
  state = gameReducer(state, { type: 'SET_ROLE', payload: 'hacker' });
  assert(state.theme === themeName, `Theme "${themeName}" persists after SET_ROLE to hacker`);

  // 2. Move player
  state = gameReducer(state, { type: 'MOVE_PLAYER', payload: { dx: 1, dy: 0 } });
  assert(state.theme === themeName, `Theme "${themeName}" persists after MOVE_PLAYER`);

  // 3. Inventory addition
  state = gameReducer(state, { type: 'ADD_INVENTORY_ITEM', payload: 'keycard' });
  assert(state.theme === themeName, `Theme "${themeName}" persists after ADD_INVENTORY_ITEM`);

  // 4. Terminal code submit
  state = gameReducer(state, { type: 'SUBMIT_TERMINAL_CODE', payload: '7492' });
  assert(state.theme === themeName, `Theme "${themeName}" persists after SUBMIT_TERMINAL_CODE`);

  // 5. Energy matrix toggle
  state = gameReducer(state, { type: 'TOGGLE_ENERGY_CONNECTION', payload: [0, 1] });
  assert(state.theme === themeName, `Theme "${themeName}" persists after TOGGLE_ENERGY_CONNECTION`);

  // 6. Safe box pitch update
  state = gameReducer(state, { type: 'UPDATE_SAFE_PITCH', payload: 440 });
  assert(state.theme === themeName, `Theme "${themeName}" persists after UPDATE_SAFE_PITCH`);

  // 7. GM Alarm toggle
  state = gameReducer(state, { type: 'TOGGLE_GM_ALARM', payload: true });
  assert(state.theme === themeName, `Theme "${themeName}" persists after TOGGLE_GM_ALARM`);

  // 8. Map regeneration tick
  state = gameReducer(state, { type: 'TICK_MAP_REGEN' });
  assert(state.theme === themeName, `Theme "${themeName}" persists after TICK_MAP_REGEN`);

  // 9. Reset game
  state = gameReducer(state, { type: 'RESET_GAME' });
  assert(state.theme === themeName, `Theme "${themeName}" persists after RESET_GAME`);
});

// ----------------------------------------------------
// TEST GROUP 4: CSS Custom Variables Integrity Audit
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('GROUP 4: CSS Custom Variables Integrity Audit');
console.log('----------------------------------------------------');

const requiredCSSVariables = [
  '--bg-color',
  '--bg-gradient',
  '--panel-bg',
  '--glass-bg',
  '--card-bg',
  '--text-main',
  '--text-muted',
  '--accent',
  '--accent-color',
  '--accent-secondary',
  '--accent-glow',
  '--glow-shadow',
  '--border-color',
  '--font-main',
  '--glass-blur',
  '--btn-hover-bg',
  '--btn-hover-color'
];

try {
  const indexCssPath = path.join(projectRoot, 'src', 'index.css');
  const indexCssContent = fs.readFileSync(indexCssPath, 'utf8');

  // Extract block for neutral (root), tech, magic
  const rootBlockMatch = indexCssContent.match(/(:root,\s*\[data-theme="neutral"\]\s*\{[^}]+\})/s);
  const techBlockMatch = indexCssContent.match(/(\[data-theme="tech"\]\s*\{[^}]+\})/s);
  const magicBlockMatch = indexCssContent.match(/(\[data-theme="magic"\]\s*\{[^}]+\})/s);

  assert(Boolean(rootBlockMatch), 'Found :root / [data-theme="neutral"] block in src/index.css');
  assert(Boolean(techBlockMatch), 'Found [data-theme="tech"] block in src/index.css');
  assert(Boolean(magicBlockMatch), 'Found [data-theme="magic"] block in src/index.css');

  const rootBlock = rootBlockMatch ? rootBlockMatch[1] : '';
  const techBlock = techBlockMatch ? techBlockMatch[1] : '';
  const magicBlock = magicBlockMatch ? magicBlockMatch[1] : '';

  requiredCSSVariables.forEach(variable => {
    const hasInRoot = rootBlock.includes(variable);
    const hasInTech = techBlock.includes(variable);
    const hasInMagic = magicBlock.includes(variable);

    assert(
      hasInRoot && hasInTech && hasInMagic,
      `CSS Variable "${variable}" is present across all 3 theme blocks`,
      `Root: ${hasInRoot}, Tech: ${hasInTech}, Magic: ${hasInMagic}`
    );
  });

  // Verify fonts
  assert(rootBlock.includes("'Inter'"), 'Neutral theme defines "Inter" font');
  assert(techBlock.includes("'Orbitron'"), 'Tech theme defines "Orbitron" font');
  assert(magicBlock.includes("'Cinzel'"), 'Magic theme defines "Cinzel" font');

  // Verify glassmorphism backdrop-filter
  assert(
    indexCssContent.includes('backdrop-filter: blur(var(--glass-blur))'),
    'src/index.css contains backdrop-filter using --glass-blur'
  );
  assert(
    indexCssContent.includes('@keyframes neonPulse'),
    'src/index.css contains @keyframes neonPulse animation'
  );

} catch (err) {
  assert(false, 'CSS file audit exception', err.message);
}

// ----------------------------------------------------
// TEST GROUP 5: Component Binding & Contract Verification
// ----------------------------------------------------
console.log('\n----------------------------------------------------');
console.log('GROUP 5: Component Binding & Contract Verification');
console.log('----------------------------------------------------');

try {
  const appJsxPath = path.join(projectRoot, 'src', 'App.jsx');
  const appJsxContent = fs.readFileSync(appJsxPath, 'utf8');

  assert(
    appJsxContent.includes("document.documentElement.setAttribute('data-theme', state.theme)"),
    'App.jsx synchronizes document.documentElement data-theme attribute with state.theme'
  );

  assert(
    appJsxContent.includes('data-theme={state.theme}'),
    'App.jsx passes data-theme={state.theme} to root app-container'
  );

  const headerJsxPath = path.join(projectRoot, 'src', 'components', 'common', 'Header.jsx');
  const headerJsxContent = fs.readFileSync(headerJsxPath, 'utf8');

  assert(
    headerJsxContent.includes("actions.setTheme(newTheme)"),
    'Header.jsx calls actions.setTheme(newTheme) on theme selection'
  );
  assert(
    headerJsxContent.includes("state.theme === 'tech'") &&
    headerJsxContent.includes("state.theme === 'magic'") &&
    headerJsxContent.includes("state.theme === 'neutral'"),
    'Header.jsx correctly checks active theme for button styling'
  );

} catch (err) {
  assert(false, 'Component binding verification exception', err.message);
}

// ----------------------------------------------------
// SUMMARY
// ----------------------------------------------------
console.log('\n====================================================');
console.log('               STRESS TEST SUMMARY                  ');
console.log('====================================================');
console.log(`Total Stress Checks: ${passCount + failCount}`);
console.log(`Passed:               ${passCount}`);
console.log(`Failed:               ${failCount}`);
console.log('====================================================');

if (failCount > 0) {
  console.error('\nM4 Theme Stress Suite Execution FAILED.');
  process.exit(1);
} else {
  console.log('\nM4 Theme Stress Suite Execution PASSED SUCCESSFULLY!');
  process.exit(0);
}
