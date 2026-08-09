import { runTier1Tests } from './tier1_feature_coverage.test.js';
import { runTier2Tests } from './tier2_boundary_corner.test.js';
import { runTier3Tests } from './tier3_cross_feature.test.js';
import { runTier4Tests } from './tier4_real_world.test.js';
import { runTier5Tests } from './tier5_hardening_stress.test.js';

export function runAllE2ETests() {
  const tier1 = runTier1Tests();
  const tier2 = runTier2Tests();
  const tier3 = runTier3Tests();
  const tier4 = runTier4Tests();
  const tier5 = runTier5Tests();

  const all = [...tier1, ...tier2, ...tier3, ...tier4, ...tier5];

  return {
    tier1,
    tier2,
    tier3,
    tier4,
    tier5,
    totalTests: all.length,
    passed: all.filter(t => t.status === 'PASS').length,
    failed: all.filter(t => t.status === 'FAIL').length
  };
}
