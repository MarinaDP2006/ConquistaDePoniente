import assert from 'node:assert/strict';
import { createDragonBrain, defineDragonRoost, dragonBrainSnapshot, DragonAutonomyRegistry, DRAGON_STATES, stepDragonBrain } from '../servidor/dragon-autonomia.mjs';

const p = (x, y, z) => ({ x, y, z });
const roost = defineDragonRoost({
  id: 'test-roost', region: 'test', home: p(0, 10, 0),
  entrance: [p(0, 12, 4)], landing: [p(0, 0, 0)],
  patrol: [p(20, 25, 0), p(0, 30, 20), p(-20, 25, 0)],
  rest: [p(0, 10, 0)], noFlyRadius: 8,
});
let brain = createDragonBrain({ id: 'dragon-test', roost, seed: 42, now: 0 });
assert.equal(brain.state, 'ROOST_IDLE');
assert.deepEqual(brain.target, p(0, 10, 0));
assert.throws(() => defineDragonRoost({ id: 'bad', home: p(0, 0, 0), entrance: [], landing: [], patrol: [], rest: [] }), /entrance/);

brain = stepDragonBrain(brain, roost, { startPatrol: true }, 1, 1);
assert.equal(brain.state, 'ROOST_EXIT');
assert.deepEqual(brain.target, p(0, 12, 4));
brain = stepDragonBrain(brain, roost, { position: p(0, 12, 4) }, 1, 2);
assert.equal(brain.state, 'PATROL_AIR');
assert.ok(roost.patrol.some(q => JSON.stringify(q) === JSON.stringify(brain.target)));

brain = stepDragonBrain(brain, roost, { threat: { id: 'threat-1', position: p(8, 15, 8) } }, 1, 3);
assert.equal(brain.state, 'DEFEND');
assert.equal(brain.threatId, 'threat-1');
brain = stepDragonBrain(brain, roost, { clear: true }, 1, 4);
assert.equal(brain.state, 'RETURN_HOME');
assert.deepEqual(brain.target, roost.entrance[0]);
brain = stepDragonBrain(brain, roost, { position: roost.entrance[0] }, 1, 5);
assert.equal(brain.state, 'LAND');
brain = stepDragonBrain(brain, roost, { position: brain.target }, 1, 6);
assert.equal(brain.state, 'ROOST_REST');

brain = stepDragonBrain(brain, roost, { mounted: true }, 1, 7);
assert.equal(brain.state, 'MOUNTED');
brain = stepDragonBrain(brain, roost, { mounted: false }, 1, 8);
assert.equal(brain.state, 'RETURN_HOME');

const before = p(100, 50, 100);
const targetBefore = { ...brain.target };
const next = stepDragonBrain(brain, roost, { position: before }, 1, 9);
assert.deepEqual(next.target, targetBefore, 'la IA propone objetivos y nunca teletransporta la entidad');
assert.deepEqual(before, p(100, 50, 100), 'la posición física queda intacta');
assert.ok(DRAGON_STATES.includes(next.state));
assert.equal(dragonBrainSnapshot(next).id, 'dragon-test');
const registry = new DragonAutonomyRegistry();
registry.registerRoost(roost);
assert.throws(() => registry.spawn({ id:'missing', roostId:'unknown' }), /no está registrada/);
registry.spawn({ id:'drogon-test', roostId:roost.id, seed:9, now:10 });
const serverSnapshot = registry.tick('drogon-test', { startPatrol:true }, 1, 11);
assert.equal(serverSnapshot.state,'ROOST_EXIT');
assert.equal(registry.snapshot('drogon-test').revision,serverSnapshot.revision);
assert.equal(registry.remove('drogon-test'),true);
assert.equal(registry.snapshot('drogon-test'),null);
console.log('IA autónoma de dragones: estados, guaridas, registro autoritativo, defensa, regreso y no-teletransporte OK');
