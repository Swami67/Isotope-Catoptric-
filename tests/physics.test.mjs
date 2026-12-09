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

