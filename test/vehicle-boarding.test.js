import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOARD_RANGE,
  boardingPrompt,
  canDisembark,
  chooseExitSpot,
  denyText,
  nearestBoardable,
} from '../src/gameplay/vehicle-boarding.js';

const car = { id: 'gelaendewagen-1', typ: 'fahrzeug', x: 0, z: 0 };
const heli = { id: 'helikopter-1', typ: 'helikopter', x: 20, z: 0 };

test('Einsteigen nur in Reichweite, das nähere Fahrzeug gewinnt', () => {
  assert.equal(nearestBoardable({ x: 5, z: 0 }, [car, heli]), car);
  assert.equal(nearestBoardable({ x: BOARD_RANGE + 0.2, z: 0 }, [car]), null);
  assert.equal(nearestBoardable({ x: 16, z: 0 }, [car, heli]).id, 'helikopter-1');
  assert.equal(boardingPrompt({ onFoot: true, nearby: car, occupied: null }), 'F: Einsteigen');
  assert.equal(boardingPrompt({ onFoot: true, nearby: null, occupied: null }), '');
});

test('Aussteigen verlangt Stillstand, der Helikopter zusätzlich die Landung', () => {
  assert.equal(canDisembark({ typ: 'fahrzeug', speed: 0 }).ok, true);
  assert.deepEqual(canDisembark({ typ: 'fahrzeug', speed: 4 }), { ok: false, reason: 'anhalten' });
  assert.equal(denyText('anhalten'), 'Zum Aussteigen anhalten');

  assert.equal(canDisembark({ typ: 'helikopter', speed: 0, height: 1.2 }).ok, true);
  assert.equal(canDisembark({ typ: 'helikopter', speed: 0.2, height: 8 }).reason, 'landen');
  assert.equal(canDisembark({ typ: 'helikopter', speed: 6, height: 1.2 }).reason, 'anhalten');
  assert.equal(denyText('landen'), 'Zum Aussteigen zuerst landen');
  assert.equal(
    boardingPrompt({ onFoot: false, nearby: null, occupied: { typ: 'fahrzeug', speed: 0, height: 0 } }),
    'F: Aussteigen',
  );
  assert.equal(
    boardingPrompt({ onFoot: false, nearby: null, occupied: { typ: 'fahrzeug', speed: 4, height: 0 } }),
    'Zum Aussteigen anhalten',
  );
  assert.equal(
    boardingPrompt({ onFoot: false, nearby: null, occupied: { typ: 'helikopter', speed: 0, height: 8 } }),
    'Zum Aussteigen zuerst landen',
  );
});

test('Ausstiegspunkt weicht Hindernissen aus und bleibt sonst leer', () => {
  const blockedRight = (point) => point.x > 1;
  const spot = chooseExitSpot({ x: 0, z: 0 }, 0, blockedRight);
  assert.ok(spot, 'eine Alternative ist frei');
  assert.ok(spot.x < 0, `erwartet links, war x ${spot.x}`);

  const nowhere = chooseExitSpot({ x: 0, z: 0 }, 0, () => true);
  assert.equal(nowhere, null);
  assert.equal(denyText('platz'), 'Kein freier Platz zum Aussteigen');
});
