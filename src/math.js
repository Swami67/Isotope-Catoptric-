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

export function raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-8) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * vy - qpy * vx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > 0.5 && u >= 0 && u <= 1) {
    const len = Math.hypot(vx, vy) || 1;
    let nx = -vy / len;
    let ny = vx / len;
    if (nx * dx + ny * dy > 0) {
      nx = -nx;
      ny = -ny;
    }
    return { t, u, x: ox + dx * t, y: oy + dy * t, nx, ny };
  }
  return null;
}

export function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;

  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / 2;
  const t2 = (-b + sqrtD) / 2;
  const t = t1 > 0.5 ? t1 : t2 > 0.5 ? t2 : -1;
  if (t <= 0.5) return null;

  const hx = ox + dx * t;
  const hy = oy + dy * t;
  return {
    t,
    x: hx,
    y: hy,
    nx: (hx - cx) / r,
    ny: (hy - cy) / r,
  };
}

export function getParabolaPoints(rig, segments = 14) {
  const pts = [];
  const cosA = Math.cos(rig.angle);
  const sinA = Math.sin(rig.angle);
  const w = rig.dishHalfWidth;
  const d = rig.dishDepth;

  for (let i = 0; i <= segments; i++) {
    const s = -1 + (2 * i) / segments;
    const ly = s * w;
    const lx = -d * 0.45 + d * (s * s);
    pts.push({
      x: rig.x + lx * cosA - ly * sinA,
      y: rig.y + lx * sinA + ly * cosA,
      s,
    });
  }
  return pts;
}

export function getBaffleSegments(baffle) {
  const segs = [];
  const steps = 10;
  const rIn = baffle.orbitRadius - baffle.thickness * 0.5;
  const rOut = baffle.orbitRadius + baffle.thickness * 0.5;

  const arcPts = (r) => {
    const arr = [];
    for (let i = 0; i <= steps; i++) {
      const a = baffle.startAngle + ((baffle.endAngle - baffle.startAngle) * i) / steps;
      arr.push({
        x: ARENA.cx + r * Math.cos(a),
        y: ARENA.cy + r * Math.sin(a),
      });
    }
    return arr;
  };

  const inner = arcPts(rIn);
  const outer = arcPts(rOut);
  for (let i = 0; i < steps; i++) {
    segs.push([inner[i], inner[i + 1]]);
    segs.push([outer[i], outer[i + 1]]);
  }
  segs.push([inner[0], outer[0]]);
  segs.push([inner[steps], outer[steps]]);
  return segs;
}
