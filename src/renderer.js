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


export function renderGame(ctx, state) {
  drawBackdrop(ctx, state);
}
