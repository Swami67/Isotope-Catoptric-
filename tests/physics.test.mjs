import assert from "node:assert/strict";
import test from "node:test";
import { createLevel } from "../src/levels.js";
import { stepPhysics, traceSunbeams } from "../src/physics.js";

function makeTestState(levelNum) {
  const level = createLevel(levelNum);
  return {
    levelNum,
    level,
    zeroFriction: false,
    frictionShifts: 0,
    selectedRigIndex: 0,
    elapsed: 0,
    saturation: 0,
    decayPulseFlash: 0,
    blockedByTrailCount: 0,
    trails: [],
    beams: [],
    sparks: [],
    status: "playing",
    modalShown: false,
  };
}

test("Level 1 starts with tutorial grace period and beams trace cleanly", () => {
  const state = makeTestState(1);
  traceSunbeams(state);
  assert.ok(state.beams.length >= 1);
  assert.equal(state.level.decayGrace, 12);
});

test("Decaying particle trail sprite blocks sunbeam when placed in path", () => {
  const state = makeTestState(1);
  state.trails.push({
    x: 340,
    y: 395,
    orbitRadius: 300,
    orbitAngle: Math.PI,
    angularDrift: 0,
    radius: 24,
    maxRadius: 28,
    age: 0.5,
    maxLife: 7,
    opacity: 0.9,
  });
  traceSunbeams(state);
  assert.equal(state.blockedByTrailCount, 1);
});

test("Zero-Friction allows mobile rig to glide along cyclotron track", () => {
  const state = makeTestState(2);
  state.selectedRigIndex = 1; // RIG-2 (mobile)
  const initialAngle = state.level.rigs[1].orbitAngle;

  state.zeroFriction = true;
  const input = { tiltLeft: false, tiltRight: false, slideCCW: false, slideCW: true };
  for (let i = 0; i < 20; i++) {
    state.elapsed += 0.016;
    stepPhysics(state, 0.016, input);
  }
  assert.notEqual(state.level.rigs[1].orbitAngle, initialAngle);
});
