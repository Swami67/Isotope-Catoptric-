// Main game loop, canvas scaling, keyboard/mouse input, HUD sync, and win/lose states

import { ARENA } from "./constants.js";
import { createLevel } from "./levels.js";
import { clamp, normalizeAngle } from "./math.js";
import { stepPhysics, traceSunbeams } from "./physics.js";
import { renderGame } from "./renderer.js";
import { sound } from "./audio.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
  levelLabel: document.getElementById("levelLabel"),
  btnFriction: document.getElementById("btnFriction"),
  frictionText: document.getElementById("frictionText"),
  timerText: document.getElementById("timerText"),
  saturationBar: document.getElementById("saturationBar"),
  decayText: document.getElementById("decayText"),
  decayBar: document.getElementById("decayBar"),
  targetsPanel: document.getElementById("hudTargets"),
  rigInspector: document.getElementById("rigInspector"),
  bannerHint: document.getElementById("bannerHint"),
  btnLevel1: document.getElementById("btnLevel1"),
  btnLevel2: document.getElementById("btnLevel2"),
  btnRestart: document.getElementById("btnRestart"),
  btnMute: document.getElementById("btnMute"),
  btnHelp: document.getElementById("btnHelp"),
  helpModal: document.getElementById("helpModal"),
  btnCloseHelp: document.getElementById("btnCloseHelp"),
  modal: document.getElementById("overlayModal"),
  modalTag: document.getElementById("modalTag"),
  modalTitle: document.getElementById("modalTitle"),
  modalDesc: document.getElementById("modalDesc"),
  modalStats: document.getElementById("modalStats"),
  btnModalPrimary: document.getElementById("btnModalPrimary"),
  btnModalRestart: document.getElementById("btnModalRestart"),
};

const input = {
  tiltLeft: false,
  tiltRight: false,
  slideCCW: false,
  slideCW: false,
  draggingRig: false,
  dragMode: "tilt",
};

let state = null;
let viewTransform = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

function initLevel(levelNum) {
  const level = createLevel(levelNum);
  state = {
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
    onDecayPulse: () => sound.playDecayPulse(),
    onReceiverLock: () => sound.playReceiverLock(),
  };

  traceSunbeams(state);
  ui.modal.classList.add("hidden");
  ui.levelLabel.textContent = level.name;
  ui.bannerHint.innerHTML = level.hintHtml;
  ui.btnLevel1.classList.toggle("active", levelNum === 1);
  ui.btnLevel2.classList.toggle("active", levelNum === 2);
  syncFrictionButton();
  syncTargetsPanel();
}

function toggleFriction() {
  if (!state || state.status !== "playing") return;
  state.zeroFriction = !state.zeroFriction;
  state.frictionShifts += 1;
  sound.playFrictionShift(state.zeroFriction);
  syncFrictionButton();
}

function syncFrictionButton() {
  if (!state) return;
  if (state.zeroFriction) {
    ui.btnFriction.classList.remove("high");
    ui.btnFriction.classList.add("zero");
    ui.frictionText.textContent = "ZERO-FRICTION (0-μ GLIDE)";
  } else {
    ui.btnFriction.classList.remove("zero");
    ui.btnFriction.classList.add("high");
    ui.frictionText.textContent = "HIGH-FRICTION (HI-μ LOCK)";
  }
}

function syncTargetsPanel() {
  if (!state) return;
  ui.targetsPanel.innerHTML = state.level.receivers
    .map((r) => {
      const statusLabel = r.locked
        ? "LOCKED"
        : r.receivingFocused
        ? "FOCUSED"
        : r.receivingRaw
        ? "UNFOCUSED"
        : "IDLE";
      return `
        <div class="target-card ${r.locked ? "locked" : ""}" data-id="${r.id}">
          <div class="target-header">
            <span>${r.label}</span>
            <span class="mono">${Math.round(r.charge)}% · ${statusLabel}</span>
          </div>
          <div class="target-bar">
            <div class="target-fill" style="width:${r.charge.toFixed(1)}%"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function syncHUD() {
  if (!state) return;
  const { level, elapsed, saturation } = state;

  const remaining = Math.max(0, level.duration - Math.max(0, elapsed - level.decayGrace));
  ui.timerText.textContent = `${remaining.toFixed(1)}s`;
  ui.saturationBar.style.width = `${(saturation * 100).toFixed(1)}%`;

  if (elapsed < level.decayGrace) {
    ui.decayText.textContent = `IN ${(level.decayGrace - elapsed).toFixed(1)}s`;
    ui.decayBar.style.width = "0%";
  } else {
    const firstIso = level.isotopeEmitters[0];
    const pct = firstIso
      ? (1 - Math.max(0, firstIso.decayTimer / level.halfLifeInterval)) * 100
      : 0;
    ui.decayText.textContent = `${level.halfLifeInterval.toFixed(1)}s t₁/₂`;
    ui.decayBar.style.width = `${pct.toFixed(1)}%`;
  }

  const rig = level.rigs[state.selectedRigIndex];
  if (rig) {
    const deg = Math.round((rig.angle * 180) / Math.PI);
    const trackInfo = rig.mobile
      ? state.zeroFriction
        ? "RING TRACK (GLIDE READY)"
        : "RING TRACK (BRAKED)"
      : "FIXED PIVOT";
    ui.rigInspector.textContent = `${rig.label} · TILT: ${deg}° · ${trackInfo}`;
  }

  syncTargetsPanel();

  if (state.status !== "playing" && !state.modalShown) {
    state.modalShown = true;
    showEndModal();
  }
}

function showEndModal() {
  const won = state.status === "won";
  ui.modal.classList.remove("hidden");
  ui.modalTag.className = `modal-tag ${won ? "win" : "lose"}`;
  ui.modalTag.textContent = won ? "SOLAR RESONANCE LOCKED" : "CONTAINMENT SATURATED";

  if (won) {
    sound.playWin();
    if (state.levelNum === 1) {
      ui.modalTitle.textContent = "LEVEL 1 COMPLETE";
      ui.modalDesc.textContent =
        "You mastered parabolic concentration and aligned the tutorial beam onto Receiver α. Ready for the dual-target split-lane cyclotron!";
      ui.btnModalPrimary.textContent = "START LEVEL 2";
    } else {
      ui.modalTitle.textContent = "CYCLOTRON HARMONIZED!";
      ui.modalDesc.textContent =
        "Both split-lane solar receivers reached 100% resonance before decaying particle trails blocked the containment routes!";
      ui.btnModalPrimary.textContent = "PLAY LEVEL 1 AGAIN";
    }
  } else {
    sound.playLose();
    ui.modalTitle.textContent = "ROUTE BLOCKED";
    ui.modalDesc.textContent =
      "Half-life particle trails saturated the cyclotron containment rings before all solar receivers reached 100% resonance.";
    ui.btnModalPrimary.textContent = "RETRY LEVEL";
  }

  ui.modalStats.innerHTML = `
    <div class="stat-cell">
      <div class="val">${state.elapsed.toFixed(1)}s</div>
      <div class="lbl">ELAPSED</div>
    </div>
    <div class="stat-cell">
      <div class="val">${state.frictionShifts}</div>
      <div class="lbl">FRICTION SHIFTS</div>
    </div>
    <div class="stat-cell">
      <div class="val">${Math.round((1 - state.saturation) * 100)}%</div>
      <div class="lbl">RING CLARITY</div>
    </div>
  `;
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);

  const scale = Math.min(w / ARENA.width, h / ARENA.height);
  const offsetX = (w - ARENA.width * scale) * 0.5;
  const offsetY = (h - ARENA.height * scale) * 0.5;
  viewTransform = { scale, offsetX, offsetY, dpr };
}

function clientToArena(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - viewTransform.offsetX) / viewTransform.scale,
    y: (clientY - rect.top - viewTransform.offsetY) / viewTransform.scale,
  };
}

canvas.addEventListener("pointerdown", (e) => {
  if (!state || state.status !== "playing") return;
  const pt = clientToArena(e.clientX, e.clientY);

  let clickedIndex = -1;
  state.level.rigs.forEach((rig, idx) => {
    if (Math.hypot(pt.x - rig.x, pt.y - rig.y) <= rig.radius + 22) {
      clickedIndex = idx;
    }
  });

  if (clickedIndex !== -1) {
    if (state.selectedRigIndex !== clickedIndex) {
      state.selectedRigIndex = clickedIndex;
      sound.playSelect();
    }
    input.draggingRig = true;
    input.dragMode =
      (e.shiftKey || e.button === 2) && state.level.rigs[clickedIndex].mobile
        ? "slide"
        : "tilt";
    canvas.setPointerCapture(e.pointerId);
  }
});

canvas.addEventListener("pointermove", (e) => {
  if (!input.draggingRig || !state || state.status !== "playing") return;
  const pt = clientToArena(e.clientX, e.clientY);
  const rig = state.level.rigs[state.selectedRigIndex];
  if (!rig) return;

  if (input.dragMode === "slide" && rig.mobile) {
    if (state.zeroFriction) {
      const targetAngle = Math.atan2(pt.y - ARENA.cy, pt.x - ARENA.cx);
      const clamped = clamp(targetAngle, rig.orbitMin, rig.orbitMax);
      rig.orbitVel = (clamped - rig.orbitAngle) * 5;
    }
  } else {
    const targetAngle = Math.atan2(pt.y - rig.y, pt.x - rig.x);
    const diff = normalizeAngle(targetAngle - rig.angle);
    if (state.zeroFriction) {
      rig.angularVel = clamp(diff * 5, -2.6, 2.6);
    } else {
      rig.angle = targetAngle;
    }
  }
});

canvas.addEventListener("pointerup", () => {
  input.draggingRig = false;
});

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener(
  "wheel",
  (e) => {
    if (!state || state.status !== "playing") return;
    e.preventDefault();
    const rig = state.level.rigs[state.selectedRigIndex];
    if (!rig) return;
    const step = (e.deltaY > 0 ? 1 : -1) * 0.055;
    rig.angle = normalizeAngle(rig.angle + step);
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  const code = e.code;

  if (code === "KeyR") {
    e.preventDefault();
    initLevel(state ? state.levelNum : 1);
    return;
  }

  if (code === "KeyH") {
    e.preventDefault();
    ui.helpModal.classList.toggle("hidden");
    return;
  }

  if (code === "KeyM") {
    const muted = sound.toggleMute();
    ui.btnMute.textContent = muted ? "🔇" : "🔊";
    return;
  }

  if (state && state.status !== "playing") {
    if (code === "Enter" || code === "Space") {
      e.preventDefault();
      handlePrimaryModalAction();
    }
    return;
  }

  if (code === "Space") {
    e.preventDefault();
    toggleFriction();
  } else if (code === "Tab") {
    e.preventDefault();
    state.selectedRigIndex = (state.selectedRigIndex + 1) % state.level.rigs.length;
    sound.playSelect();
  } else if (code === "Digit1" || code === "Digit2" || code === "Digit3" || code === "Digit4") {
    const idx = Number(code.replace("Digit", "")) - 1;
    if (state && idx < state.level.rigs.length) {
      state.selectedRigIndex = idx;
      sound.playSelect();
    }
  } else if (code === "KeyA" || code === "ArrowLeft") {
    input.tiltLeft = true;
  } else if (code === "KeyD" || code === "ArrowRight") {
    input.tiltRight = true;
  } else if (code === "KeyW" || code === "ArrowUp") {
    input.slideCCW = true;
  } else if (code === "KeyS" || code === "ArrowDown") {
    input.slideCW = true;
  }
});

window.addEventListener("keyup", (e) => {
  const code = e.code;
  if (code === "KeyA" || code === "ArrowLeft") input.tiltLeft = false;
  if (code === "KeyD" || code === "ArrowRight") input.tiltRight = false;
  if (code === "KeyW" || code === "ArrowUp") input.slideCCW = false;
  if (code === "KeyS" || code === "ArrowDown") input.slideCW = false;
});

function handlePrimaryModalAction() {
  if (!state) return;
  if (state.status === "won") {
    initLevel(state.levelNum === 1 ? 2 : 1);
  } else {
    initLevel(state.levelNum);
  }
}

ui.btnFriction.addEventListener("click", toggleFriction);
ui.btnLevel1.addEventListener("click", () => initLevel(1));
ui.btnLevel2.addEventListener("click", () => initLevel(2));
ui.btnRestart.addEventListener("click", () => initLevel(state ? state.levelNum : 1));
ui.btnHelp.addEventListener("click", () => ui.helpModal.classList.toggle("hidden"));
ui.btnCloseHelp.addEventListener("click", () => ui.helpModal.classList.add("hidden"));
ui.btnMute.addEventListener("click", () => {
  const muted = sound.toggleMute();
  ui.btnMute.textContent = muted ? "🔇" : "🔊";
});
ui.btnModalPrimary.addEventListener("click", handlePrimaryModalAction);
ui.btnModalRestart.addEventListener("click", () => initLevel(state ? state.levelNum : 1));

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
initLevel(1);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state && state.status === "playing") {
    state.elapsed += dt;
    stepPhysics(state, dt, input);
    syncHUD();
  }

  ctx.save();
  ctx.setTransform(viewTransform.dpr, 0, 0, viewTransform.dpr, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.translate(viewTransform.offsetX, viewTransform.offsetY);
  ctx.scale(viewTransform.scale, viewTransform.scale);
  if (state) {
    renderGame(ctx, state);
  }
  ctx.restore();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
