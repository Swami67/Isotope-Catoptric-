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


export function renderGame(ctx, state) {
  drawBackdrop(ctx, state);
  drawCyclotronRings(ctx, state);
}
