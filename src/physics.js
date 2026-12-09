// Optical raytracing, parabolic concentration, sprite collisions, and friction state physics

import { ARENA, PHYSICS_CONFIG } from "./constants.js";
import {
  clamp,
  getBaffleSegments,
  getParabolaPoints,
  normalizeAngle,
  rayCircleIntersect,
  raySegmentIntersect,
} from "./math.js";

const EPS = 1e-4;

function getArenaBounds() {
  return [
    [30, 58, ARENA.width - 30, 58],
    [ARENA.width - 30, 58, ARENA.width - 30, ARENA.height - 58],
    [ARENA.width - 30, ARENA.height - 58, 30, ARENA.height - 58],
    [30, ARENA.height - 58, 30, 58],
  ];
}

function findClosestRayHit(ox, oy, dx, dy, state, lastRigId, bounce) {
  const { level, trails } = state;
  let bestHit = null;

  for (const [x1, y1, x2, y2] of getArenaBounds()) {
    const hit = raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2);
    if (hit && (!bestHit || hit.t < bestHit.t)) {
      bestHit = { ...hit, kind: "wall" };
    }
  }

  const coreHit = rayCircleIntersect(ox, oy, dx, dy, ARENA.cx, ARENA.cy, level.coreRadius);
  if (coreHit && (!bestHit || coreHit.t < bestHit.t)) {
    bestHit = { ...coreHit, kind: "core" };
  }

  for (const baffle of level.baffles) {
    for (const [p1, p2] of getBaffleSegments(baffle)) {
      const hit = raySegmentIntersect(ox, oy, dx, dy, p1.x, p1.y, p2.x, p2.y);
      if (hit && (!bestHit || hit.t < bestHit.t)) {
        bestHit = { ...hit, kind: "baffle" };
      }
    }
  }

  for (const trail of trails) {
    if (trail.opacity < 0.24 || trail.radius < 6) continue;
    const hit = rayCircleIntersect(ox, oy, dx, dy, trail.x, trail.y, trail.radius * 0.82);
    if (hit && (!bestHit || hit.t < bestHit.t)) {
      bestHit = { ...hit, kind: "trail", trail };
    }
  }

  for (const rcv of level.receivers) {
    const hit = rayCircleIntersect(ox, oy, dx, dy, rcv.x, rcv.y, rcv.radius);
    if (hit && (!bestHit || hit.t < bestHit.t)) {
      bestHit = { ...hit, kind: "receiver", receiver: rcv };
    }
  }

  return bestHit;
}
