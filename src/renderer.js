// 2D HTML5 Canvas renderer for Cyclotron Catoptric

import { ARENA, PALETTE } from "./constants.js";
import { getBaffleSegments, getParabolaPoints } from "./math.js";

function drawBackdrop(ctx, state) {
  const { zeroFriction, elapsed } = state;

  const grad = ctx.createRadialGradient(ARENA.cx, ARENA.cy, 40, ARENA.cx, ARENA.cy, 680);
  if (zeroFriction) {
    grad.addColorStop(0, "#0b223d");
    grad.addColorStop(0.55, "#071326");
    grad.addColorStop(1, "#040812");
  } else {
    grad.addColorStop(0, "#1c1324");
    grad.addColorStop(0.55, "#0d0f1c");
    grad.addColorStop(1, "#05070e");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Subtle magnetic grid
  ctx.save();
  ctx.strokeStyle = zeroFriction
    ? "rgba(56, 189, 248, 0.075)"
    : "rgba(245, 158, 11, 0.06)";
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 40; x < ARENA.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 58);
    ctx.lineTo(x, ARENA.height - 58);
    ctx.stroke();
  }
  for (let y = 58; y < ARENA.height - 58; y += step) {
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(ARENA.width - 30, y);
    ctx.stroke();
  }
  ctx.restore();

  // Containment boundary frame
  ctx.save();
  ctx.strokeStyle = zeroFriction ? "rgba(56, 189, 248, 0.48)" : "rgba(245, 158, 11, 0.44)";
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 58, ARENA.width - 60, ARENA.height - 116);

  // Watermark friction indicator
  ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = zeroFriction ? "rgba(125, 211, 252, 0.55)" : "rgba(252, 211, 77, 0.55)";
  const modeLabel = zeroFriction
    ? "FIELD STATE: ZERO-FRICTION (0-μ GLIDE ENABLED)"
    : "FIELD STATE: HIGH-FRICTION (HI-μ PRECISION LOCK)";
  ctx.fillText(modeLabel, 44, 78);

  const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.5);
  ctx.fillStyle = state.blockedByTrailCount > 0
    ? `rgba(244, 63, 94, ${0.55 + pulse * 0.35})`
    : "rgba(148, 163, 184, 0.45)";
  ctx.textAlign = "right";
  ctx.fillText(
    state.blockedByTrailCount > 0
      ? "WARNING: PARTICLE TRAIL INTERCEPTING BEAM"
      : "BEAM PATH CLEAR",
    ARENA.width - 44,
    78
  );
  ctx.restore();
}

function drawCyclotronRings(ctx, state) {
  const { level, elapsed, zeroFriction, decayPulseFlash } = state;

  for (const ring of level.rings) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ARENA.cx, ARENA.cy, ring.radius, 0, Math.PI * 2);
    ctx.strokeStyle = zeroFriction
      ? "rgba(56, 189, 248, 0.24)"
      : "rgba(245, 158, 11, 0.22)";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -elapsed * ring.speed * (zeroFriction ? 115 : 42);
    ctx.stroke();

    // Ring tick marks
    const tickCount = 24;
    ctx.setLineDash([]);
    ctx.strokeStyle = zeroFriction
      ? "rgba(125, 211, 252, 0.28)"
      : "rgba(251, 191, 36, 0.25)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2 + elapsed * ring.speed * 0.25;
      const r1 = ring.radius - 4;
      const r2 = ring.radius + 4;
      ctx.beginPath();
      ctx.moveTo(ARENA.cx + r1 * Math.cos(a), ARENA.cy + r1 * Math.sin(a));
      ctx.lineTo(ARENA.cx + r2 * Math.cos(a), ARENA.cy + r2 * Math.sin(a));
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(148, 163, 184, 0.42)";
    ctx.font = "600 9px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(ring.label, ARENA.cx, ARENA.cy - ring.radius - 7);
    ctx.restore();
  }

  // Central cyclotron magnetic core
  ctx.save();
  const coreR = level.coreRadius;
  const glow = ctx.createRadialGradient(ARENA.cx, ARENA.cy, 8, ARENA.cx, ARENA.cy, coreR + 24);
  glow.addColorStop(0, decayPulseFlash > 0.1 ? "rgba(232, 121, 249, 0.55)" : "rgba(56, 189, 248, 0.3)");
  glow.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ARENA.cx, ARENA.cy, coreR + 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ARENA.cx, ARENA.cy, coreR, 0, Math.PI * 2);
  ctx.fillStyle = "#0b1222";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = decayPulseFlash > 0.1 ? "#e879f9" : "#38bdf8";
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 10px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("CYCLOTRON", ARENA.cx, ARENA.cy - 4);
  ctx.fillText("CORE", ARENA.cx, ARENA.cy + 10);
  ctx.restore();
}

function drawBaffles(ctx, level) {
  for (const baffle of level.baffles) {
    const segs = getBaffleSegments(baffle);
    ctx.save();
    ctx.strokeStyle = "#f43f5e";
    ctx.fillStyle = "rgba(244, 63, 94, 0.22)";
    ctx.lineWidth = 2.5;
    for (const [p1, p2] of segs) {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    const midA = (baffle.startAngle + baffle.endAngle) * 0.5;
    const lx = ARENA.cx + (baffle.orbitRadius - 22) * Math.cos(midA);
    const ly = ARENA.cy + (baffle.orbitRadius - 22) * Math.sin(midA);
    ctx.fillStyle = "#fda4af";
    ctx.font = "700 9px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("BAFFLE", lx, ly);
    ctx.restore();
  }
}

function drawEmittersAndReceivers(ctx, state) {
  const { level, elapsed } = state;

  for (const em of level.emitters) {
    ctx.save();
    ctx.translate(em.x, em.y);
    ctx.rotate(em.angle);

    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
    halo.addColorStop(0, "rgba(253, 224, 71, 0.72)");
    halo.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = em.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-18, -14, 34, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = em.color;
    ctx.beginPath();
    ctx.arc(14, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#fef08a";
    ctx.font = "700 10px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(em.label, em.x, em.y + 30);
    ctx.restore();
  }

  for (const rcv of level.receivers) {
    ctx.save();
    const chargeRatio = rcv.charge / 100;
    const activeColor = rcv.locked
      ? PALETTE.emerald
      : rcv.receivingFocused
      ? PALETTE.solar
      : rcv.receivingRaw
      ? PALETTE.amber
      : "#38bdf8";

    // Outer resonance glow
    const glow = ctx.createRadialGradient(rcv.x, rcv.y, 4, rcv.x, rcv.y, rcv.radius + 26);
    glow.addColorStop(
      0,
      rcv.locked
        ? "rgba(52, 211, 153, 0.5)"
        : rcv.receivingFocused
        ? "rgba(253, 224, 71, 0.42)"
        : "rgba(56, 189, 248, 0.16)"
    );
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(rcv.x, rcv.y, rcv.radius + 26, 0, Math.PI * 2);
    ctx.fill();

    // Collector housing
    ctx.beginPath();
    ctx.arc(rcv.x, rcv.y, rcv.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = activeColor;
    ctx.stroke();

    // Charge arc
    if (chargeRatio > 0.005) {
      ctx.beginPath();
      ctx.arc(
        rcv.x,
        rcv.y,
        rcv.radius + 6,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * chargeRatio
      );
      ctx.strokeStyle = rcv.locked ? PALETTE.emerald : PALETTE.solar;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Inner photovoltaic core
    const pulse = 0.85 + 0.15 * Math.sin(elapsed * 5);
    ctx.beginPath();
    ctx.arc(rcv.x, rcv.y, (rcv.radius - 10) * (rcv.locked ? 1 : pulse), 0, Math.PI * 2);
    ctx.fillStyle = rcv.locked
      ? "rgba(52, 211, 153, 0.65)"
      : rcv.receivingFocused
      ? "rgba(253, 224, 71, 0.5)"
      : "rgba(30, 41, 59, 0.9)";
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 10px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${Math.round(rcv.charge)}%`, rcv.x, rcv.y + 4);
    ctx.fillStyle = activeColor;
    ctx.fillText(rcv.label, rcv.x, rcv.y + rcv.radius + 21);
    ctx.restore();
  }
}

function drawTrailsAndIsotopes(ctx, state) {
  const { level, trails, elapsed } = state;

  // Decaying particle trail sprites
  for (const tr of trails) {
    ctx.save();
    ctx.globalAlpha = tr.opacity;

    const grad = ctx.createRadialGradient(tr.x, tr.y, 2, tr.x, tr.y, tr.radius);
    grad.addColorStop(0, "rgba(244, 114, 182, 0.95)");
    grad.addColorStop(0.55, "rgba(192, 38, 211, 0.55)");
    grad.addColorStop(1, "rgba(192, 38, 211, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, tr.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(240, 171, 252, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, tr.radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Orbiting isotope emitters
  for (const iso of level.isotopeEmitters) {
    const ix = ARENA.cx + iso.orbitRadius * Math.cos(iso.angle);
    const iy = ARENA.cy + iso.orbitRadius * Math.sin(iso.angle);
    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(elapsed * 3.2);

    ctx.fillStyle = "#581c87";
    ctx.strokeStyle = "#e879f9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = i % 2 === 0 ? 11 : 6;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawBeamsAndSparks(ctx, state) {
  for (const b of state.beams) {
    ctx.save();
    ctx.lineCap = "round";

    // Outer beam glow
    ctx.strokeStyle = b.focused
      ? "rgba(254, 240, 138, 0.34)"
      : "rgba(250, 204, 21, 0.16)";
    ctx.lineWidth = b.focused ? 13 : 7;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    // Inner core beam
    ctx.strokeStyle = b.focused ? "#fef9c3" : b.color;
    ctx.lineWidth = b.focused ? 4.2 : 2.3;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
    ctx.restore();
  }

  for (const sp of state.sparks) {
    ctx.save();
    const r = sp.kind === "charge" ? 10 : sp.kind === "blocked" ? 9 : 6;
    const g = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, r * 2);
    g.addColorStop(0, sp.color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, r * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRigs(ctx, state) {
  const { level, selectedRigIndex, zeroFriction } = state;

  level.rigs.forEach((rig, idx) => {
    const selected = idx === selectedRigIndex;
    ctx.save();

    // Mobile carriage arc track hint
    if (rig.mobile) {
      ctx.beginPath();
      ctx.arc(ARENA.cx, ARENA.cy, rig.orbitRadius, rig.orbitMin, rig.orbitMax);
      ctx.strokeStyle = zeroFriction
        ? "rgba(56, 189, 248, 0.5)"
        : "rgba(245, 158, 11, 0.35)";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Selection halo
    if (selected) {
      ctx.beginPath();
      ctx.arc(rig.x, rig.y, rig.radius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = zeroFriction ? "#38bdf8" : "#f59e0b";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Base housing
    ctx.beginPath();
    ctx.arc(rig.x, rig.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = rig.mobile ? "#0f172a" : "#1e293b";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = selected ? "#f8fafc" : "#64748b";
    ctx.stroke();

    // Parabolic dish curve
    const pts = getParabolaPoints(rig, 14);

    // Opaque rear backing
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.stroke();

    // Reflective parabolic front mirror
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = selected ? "#fef08a" : "#e2e8f0";
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Focal axis reticle
    const ax = rig.x + Math.cos(rig.angle) * 26;
    const ay = rig.y + Math.sin(rig.angle) * 26;
    ctx.strokeStyle = selected ? "rgba(254, 240, 138, 0.72)" : "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(rig.x, rig.y);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label
    ctx.fillStyle = selected ? "#f8fafc" : "#94a3b8";
    ctx.font = "700 10px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(rig.id + (rig.mobile ? " ⟳" : ""), rig.x, rig.y + rig.radius + 16);
    ctx.restore();
  });
}

export function renderGame(ctx, state) {
  drawBackdrop(ctx, state);
  drawCyclotronRings(ctx, state);
  drawBaffles(ctx, state.level);
  drawTrailsAndIsotopes(ctx, state);
  drawBeamsAndSparks(ctx, state);
  drawEmittersAndReceivers(ctx, state);
  drawRigs(ctx, state);
}
