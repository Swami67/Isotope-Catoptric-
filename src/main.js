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

