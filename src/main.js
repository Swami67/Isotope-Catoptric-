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

