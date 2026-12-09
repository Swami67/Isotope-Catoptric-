// Geometry, ray-intersection, and parabolic reflector math utilities

import { ARENA } from "./constants.js";

export function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

