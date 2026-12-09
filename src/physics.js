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

  for (const rig of level.rigs) {
    if (rig.id === lastRigId && bounce > 0) continue;
    const pts = getParabolaPoints(rig, PHYSICS_CONFIG.parabolaSegments);
    const axisX = Math.cos(rig.angle);
    const axisY = Math.sin(rig.angle);

    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const hit = raySegmentIntersect(ox, oy, dx, dy, p1.x, p1.y, p2.x, p2.y);
      if (hit && (!bestHit || hit.t < bestHit.t)) {
        const vx = p2.x - p1.x;
        const vy = p2.y - p1.y;
        const len = Math.hypot(vx, vy) || 1;
        let fnx = -vy / len;
        let fny = vx / len;
        if (fnx * axisX + fny * axisY < 0) {
          fnx = -fnx;
          fny = -fny;
        }
        const hittingFront = dx * fnx + dy * fny < -0.05;
        bestHit = {
          ...hit,
          nx: fnx,
          ny: fny,
          kind: hittingFront ? "mirror" : "rig_back",
          rig,
          dishOffset: Math.abs(p1.s + (p2.s - p1.s) * hit.u),
        };
      }
    }
  }

  return bestHit;
}

export function traceSunbeams(state) {
  const { level } = state;
  const beams = [];
  const sparks = [];
  let blockedByTrailCount = 0;

  for (const rcv of level.receivers) {
    rcv.receivingFocused = false;
    rcv.receivingRaw = false;
  }

  for (const emitter of level.emitters) {
    let ox = emitter.x + Math.cos(emitter.angle) * 20;
    let oy = emitter.y + Math.sin(emitter.angle) * 20;
    let dx = Math.cos(emitter.angle);
    let dy = Math.sin(emitter.angle);
    let focused = false;
    let intensity = 0.85;
    let lastRigId = null;

    for (let bounce = 0; bounce < PHYSICS_CONFIG.maxBounces; bounce++) {
      const bestHit = findClosestRayHit(ox, oy, dx, dy, state, lastRigId, bounce);
      if (!bestHit) break;

      beams.push({
        x1: ox,
        y1: oy,
        x2: bestHit.x,
        y2: bestHit.y,
        focused,
        intensity,
        color: emitter.color,
      });

      if (bestHit.kind === "mirror") {
        const dotDN = dx * bestHit.nx + dy * bestHit.ny;
        let rx = dx - 2 * dotDN * bestHit.nx;
        let ry = dy - 2 * dotDN * bestHit.ny;
        const rLen = Math.hypot(rx, ry) || 1;
        rx /= rLen;
        ry /= rLen;

        const alignment = -dotDN;
        const wellAligned =
          alignment >= PHYSICS_CONFIG.focusAlignmentMin &&
          bestHit.dishOffset <= PHYSICS_CONFIG.focusApertureMax;
        focused = focused || wellAligned;
        intensity = wellAligned
          ? Math.min(2.1, intensity + 0.55)
          : Math.max(0.45, intensity * 0.72);

        sparks.push({
          x: bestHit.x,
          y: bestHit.y,
          color: focused ? "#fef08a" : "#fbbf24",
          kind: "focal",
        });

        ox = bestHit.x + rx * EPS * 12;
        oy = bestHit.y + ry * EPS * 12;
        dx = rx;
        dy = ry;
        lastRigId = bestHit.rig.id;
      } else if (bestHit.kind === "receiver") {
        if (focused) {
          bestHit.receiver.receivingFocused = true;
        } else {
          bestHit.receiver.receivingRaw = true;
        }
        sparks.push({
          x: bestHit.x,
          y: bestHit.y,
          color: focused ? "#34d399" : "#facc15",
          kind: "charge",
        });
        break;
      } else if (bestHit.kind === "trail") {
        blockedByTrailCount += 1;
        sparks.push({
          x: bestHit.x,
          y: bestHit.y,
          color: "#e879f9",
          kind: "blocked",
        });
        break;
      } else {
        sparks.push({
          x: bestHit.x,
          y: bestHit.y,
          color: "#94a3b8",
          kind: "absorb",
        });
        break;
      }
    }
  }

  state.beams = beams;
  state.sparks = sparks;
  state.blockedByTrailCount = blockedByTrailCount;
}

function updateRigs(state, dt, input) {
  const { level, zeroFriction } = state;
  const selectedRig = level.rigs[state.selectedRigIndex];

  if (selectedRig) {
    const tiltInput = (input.tiltRight ? 1 : 0) - (input.tiltLeft ? 1 : 0);
    const slideInput = (input.slideCW ? 1 : 0) - (input.slideCCW ? 1 : 0);

    if (zeroFriction) {
      selectedRig.angularVel += tiltInput * PHYSICS_CONFIG.zeroFrictionTiltAccel * dt;
      selectedRig.angularVel *= Math.pow(0.84, dt * 60);
      selectedRig.angularVel = clamp(
        selectedRig.angularVel,
        -PHYSICS_CONFIG.zeroFrictionMaxAngVel,
        PHYSICS_CONFIG.zeroFrictionMaxAngVel
      );
      selectedRig.angle = normalizeAngle(selectedRig.angle + selectedRig.angularVel * dt);

      if (selectedRig.mobile) {
        selectedRig.orbitVel += slideInput * PHYSICS_CONFIG.zeroFrictionOrbitAccel * dt;
        selectedRig.orbitVel *= Math.pow(0.92, dt * 60);
      }
    } else {
      selectedRig.angularVel = tiltInput * PHYSICS_CONFIG.highFrictionTiltSpeed;
      selectedRig.angle = normalizeAngle(selectedRig.angle + selectedRig.angularVel * dt);

      if (selectedRig.mobile) {
        selectedRig.orbitVel *= Math.pow(0.65, dt * 60);
        if (Math.abs(slideInput) > 0) {
          selectedRig.orbitVel += slideInput * 0.14 * dt;
        }
      }
    }
  }

  for (const rig of level.rigs) {
    if (rig !== selectedRig) {
      if (zeroFriction) {
        rig.angularVel *= Math.pow(0.92, dt * 60);
        rig.angle = normalizeAngle(rig.angle + rig.angularVel * dt);
        if (rig.mobile) {
          rig.orbitVel *= Math.pow(0.94, dt * 60);
        }
      } else {
        rig.angularVel = 0;
        if (rig.mobile) rig.orbitVel *= Math.pow(0.6, dt * 60);
      }
    }

    if (rig.mobile) {
      rig.orbitAngle += rig.orbitVel * dt;
      if (rig.orbitAngle < rig.orbitMin) {
        rig.orbitAngle = rig.orbitMin;
        rig.orbitVel = Math.max(0, -rig.orbitVel * 0.25);
      } else if (rig.orbitAngle > rig.orbitMax) {
        rig.orbitAngle = rig.orbitMax;
        rig.orbitVel = Math.min(0, -rig.orbitVel * 0.25);
      }
      rig.x = ARENA.cx + rig.orbitRadius * Math.cos(rig.orbitAngle);
      rig.y = ARENA.cy + rig.orbitRadius * Math.sin(rig.orbitAngle);
    }
  }
}

function updateIsotopeTrails(state, dt) {
  const { level, zeroFriction } = state;
  const decayActive = state.elapsed >= level.decayGrace;

  if (decayActive) {
    for (const iso of level.isotopeEmitters) {
      const speedMult = zeroFriction ? 1.25 : 0.48;
      iso.angle += iso.baseSpeed * speedMult * dt;
      iso.decayTimer -= dt;
      if (iso.decayTimer <= 0) {
        iso.decayTimer = level.halfLifeInterval;
        state.trails.push({
          x: ARENA.cx + iso.orbitRadius * Math.cos(iso.angle),
          y: ARENA.cy + iso.orbitRadius * Math.sin(iso.angle),
          orbitRadius: iso.orbitRadius,
          orbitAngle: iso.angle,
          angularDrift: zeroFriction ? iso.baseSpeed * 0.55 : iso.baseSpeed * 0.08,
          radius: 19,
          maxRadius: 28,
          age: 0,
          maxLife: level.maxTrailLife,
          opacity: 0.95,
        });
        state.decayPulseFlash = 1.0;
        if (state.onDecayPulse) state.onDecayPulse();
      }
    }
  }

  for (let i = state.trails.length - 1; i >= 0; i--) {
    const tr = state.trails[i];
    tr.age += dt;
    const driftSpeed = zeroFriction ? tr.angularDrift * 1.45 : tr.angularDrift * 0.22;
    tr.orbitAngle += driftSpeed * dt;
    tr.x = ARENA.cx + tr.orbitRadius * Math.cos(tr.orbitAngle);
    tr.y = ARENA.cy + tr.orbitRadius * Math.sin(tr.orbitAngle);

    const lifeRatio = tr.age / tr.maxLife;
    tr.radius = 19 + Math.sin(Math.min(1, lifeRatio * 2.5) * Math.PI * 0.5) * (tr.maxRadius - 19);
    tr.opacity = Math.max(0, 1 - Math.pow(lifeRatio, 1.8));
    if (tr.age >= tr.maxLife) {
      state.trails.splice(i, 1);
    }
  }

  return decayActive;
}

export function stepPhysics(state, dt, input) {
  const { level } = state;

  updateRigs(state, dt, input);
  const decayActive = updateIsotopeTrails(state, dt);
  traceSunbeams(state);

  let allLocked = true;
  for (const rcv of level.receivers) {
    const prevLocked = rcv.locked;
    if (rcv.receivingFocused) {
      rcv.charge = Math.min(100, rcv.charge + PHYSICS_CONFIG.focusedChargeRate * dt);
    } else if (rcv.receivingRaw) {
      rcv.charge = Math.min(100, rcv.charge + PHYSICS_CONFIG.rawChargeRate * dt);
    } else {
      const drain = rcv.locked ? PHYSICS_CONFIG.drainRateLocked : PHYSICS_CONFIG.drainRateIdle;
      rcv.charge = Math.max(0, rcv.charge - drain * dt);
    }

    rcv.locked = rcv.charge >= PHYSICS_CONFIG.lockThreshold;
    if (!prevLocked && rcv.locked && state.onReceiverLock) {
      state.onReceiverLock();
    }
    if (!rcv.locked) {
      allLocked = false;
    }
  }

  if (decayActive) {
    state.saturation = Math.min(1, state.saturation + dt / level.duration);
  }
  state.decayPulseFlash = Math.max(0, state.decayPulseFlash - dt * 2.4);

  if (allLocked) {
    state.status = "won";
  } else if (state.saturation >= 1) {
    state.status = "lost";
  }
}
