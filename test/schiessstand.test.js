import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutcomeGuard, createShotId } from '../src/gameplay/shooting.js';

test('20 Schüsse ergeben genau 20 Resultate und keine Doppelzählung', () => {
  const reportOnce = createOutcomeGuard();
  let results = 0;

  for (let shot = 0; shot < 20; shot += 1) {
    const shotId = createShotId(1_000 + shot);
    assert.equal(reportOnce(shotId, () => { results += 1; }), true);
    assert.equal(reportOnce(shotId, () => { results += 1; }), false);
  }

  assert.equal(results, 20);
});
