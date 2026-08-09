import { runAllE2ETests } from './e2e.test.js';

console.log('====================================================');
console.log('       ESCAPE ROOM RPG - E2E TEST SUITE RUNNER       ');
console.log('====================================================\n');

const startTime = Date.now();
const results = runAllE2ETests();
const duration = Date.now() - startTime;

console.log('----------------------------------------------------');
console.log(`TIER 1: FEATURE COVERAGE (${results.tier1.length} tests)`);
console.log('----------------------------------------------------');
results.tier1.forEach(t => {
  const symbol = t.status === 'PASS' ? '✓' : '✗';
  console.log(` [${symbol}] ${t.name}`);
  if (t.error) console.error(`     Error: ${t.error}`);
});

console.log('\n----------------------------------------------------');
console.log(`TIER 2: BOUNDARY & CORNER CASES (${results.tier2.length} tests)`);
console.log('----------------------------------------------------');
results.tier2.forEach(t => {
  const symbol = t.status === 'PASS' ? '✓' : '✗';
  console.log(` [${symbol}] ${t.name}`);
  if (t.error) console.error(`     Error: ${t.error}`);
});

console.log('\n----------------------------------------------------');
console.log(`TIER 3: CROSS-FEATURE COMBINATIONS (${results.tier3.length} tests)`);
console.log('----------------------------------------------------');
results.tier3.forEach(t => {
  const symbol = t.status === 'PASS' ? '✓' : '✗';
  console.log(` [${symbol}] ${t.name}`);
  if (t.error) console.error(`     Error: ${t.error}`);
});

console.log('\n----------------------------------------------------');
console.log(`TIER 4: REAL-WORLD APPLICATION SCENARIOS (${results.tier4.length} tests)`);
console.log('----------------------------------------------------');
results.tier4.forEach(t => {
  const symbol = t.status === 'PASS' ? '✓' : '✗';
  console.log(` [${symbol}] ${t.name}`);
  if (t.error) console.error(`     Error: ${t.error}`);
});

console.log('\n----------------------------------------------------');
console.log(`TIER 5: WHITE-BOX ADVERSARIAL HARDENING (${results.tier5.length} tests)`);
console.log('----------------------------------------------------');
results.tier5.forEach(t => {
  const symbol = t.status === 'PASS' ? '✓' : '✗';
  console.log(` [${symbol}] ${t.name}`);
  if (t.error) console.error(`     Error: ${t.error}`);
});

console.log('\n====================================================');
console.log('                   SUMMARY RESULTS                  ');
console.log('====================================================');
console.log(`Total Tests Run: ${results.totalTests}`);
console.log(`Passed:          ${results.passed}`);
console.log(`Failed:          ${results.failed}`);
console.log(`Execution Time:  ${duration} ms`);
console.log('====================================================');

if (results.failed > 0) {
  console.error('\nE2E Test Suite Execution FAILED.');
  process.exit(1);
} else {
  console.log('\nE2E Test Suite Execution PASSED SUCCESSFULLY!');
  process.exit(0);
}
