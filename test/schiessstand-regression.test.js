import assert from 'node:assert/strict';
import test from 'node:test';
import { captureShotEvents, createRange } from '../fixtures/schiessstand-range.js';

const DISTANCES = [10, 25, 50];
const MODES = [
  { firstPerson: true, label: 'Ego' },
  { firstPerson: false, label: 'Third' },
];

function assertSingleOutcome(shotEvents, shotId, expected) {
  const fired = shotEvents.filter((event) => event.type === 'shot:fired');
  const hits = shotEvents.filter((event) => event.type === 'hit:confirmed');
  const misses = shotEvents.filter((event) => event.type === 'shot:missed');
  assert.equal(fired.length, 1, `${shotId}: genau ein shot:fired, war ${fired.length}`);
  assert.equal(hits.length + misses.length, 1, `${shotId}: genau ein Ergebnis, Treffer ${hits.length}, Fehlschuss ${misses.length}`);
  assert.equal(hits.length === 1 && misses.length === 1, false);

  if (expected === 'hit') {
    assert.equal(hits.length, 1, `${shotId}: Treffer erwartet`);
    assert.equal(hits[0].zone, 'Zentrum', `${shotId}: Zone ${hits[0].zone}`);
    return hits[0];
  }

  assert.equal(misses.length, 1, `${shotId}: Fehlschuss erwartet`);
  return misses[0];
}

for (const distance of DISTANCES) {
  for (const mode of MODES) {
    test(`${distance} m ${mode.label}: zentrierter Schuss trifft das Zentrum`, () => {
      const range = createRange({ distance, firstPerson: mode.firstPerson });
      const bus = captureShotEvents();
      try {
        const aimError = range.aimError();
        assert.ok(aimError < 0.05, `Fadenkreuz liegt ${aimError.toFixed(3)} m neben der Scheibenmitte`);

        const shotId = range.fire();
        assert.ok(shotId, 'Schuss wurde von der Kadenzsperre verworfen');
        const hit = assertSingleOutcome(bus.forShot(shotId), shotId, 'hit');
        assert.ok(
          Math.abs(hit.distance - distance) < 0.5,
          `Distanz ${hit.distance.toFixed(2)} m, erwartet nahe ${distance} m`,
        );
      } finally {
        bus.stop();
        range.dispose();
      }
    });

    test(`${distance} m ${mode.label}: Hindernis vor der Scheibe blockiert den Treffer`, () => {
      const range = createRange({ distance, firstPerson: mode.firstPerson });
      const bus = captureShotEvents();
      try {
        range.addObstacle();
        const shotId = range.fire();
        assert.ok(shotId, 'Schuss wurde von der Kadenzsperre verworfen');
        assertSingleOutcome(bus.forShot(shotId), shotId, 'miss');
      } finally {
        bus.stop();
        range.dispose();
      }
    });
  }
}
