// Level definitions for Cyclotron Catoptric (1280x760 logical arena)

import { ARENA } from "./constants.js";

const DEG = Math.PI / 180;

export function createLevel(levelNumber) {
  if (levelNumber === 1) {
    return {
      id: 1,
      name: "LVL 1 · CONTROLLED TUTORIAL",
      subtitle: "Harmonic Alignment",
      hintHtml:
        "<strong>Tutorial Room:</strong> Drag a mirror or press <kbd>A</kbd>/<kbd>D</kbd> to tilt the parabolic dishes and concentrate the sunbeam onto <strong>Receiver α</strong> before decaying particle trails begin cycling. Toggle <kbd>SPACE</kbd> between <strong>High-Friction</strong> and <strong>Zero-Friction</strong>.",
      duration: 78,
      decayGrace: 12,
      halfLifeInterval: 3.8,
      maxTrailLife: 7.2,
      rings: [
        { radius: 295, label: "OUTER CONTAINMENT", speed: 0.12 },
        { radius: 220, label: "CATOPTRIC TRACK", speed: -0.18 },
        { radius: 145, label: "ISOTOPE ORBIT", speed: 0.25 },
      ],
      coreRadius: 58,
      emitters: [
        {
          id: "E1",
          label: "SOLAR PORT α",
          x: 245,
          y: 395,
          angle: 0,
          color: "#fde047",
        },
      ],
      receivers: [
        {
          id: "R_ALPHA",
          label: "RECEIVER α",
          x: 820,
          y: 269,
          radius: 31,
          charge: 0,
          locked: false,
          receivingFocused: false,
          receivingRaw: false,
        },
      ],
      rigs: [
        {
          id: "RIG-1",
          label: "RIG #1 · PIVOT",
          x: 460,
          y: 395,
          radius: 36,
          dishHalfWidth: 27,
          dishDepth: 11,
          angle: -102 * DEG,
          angularVel: 0,
          mobile: false,
        },
        {
          id: "RIG-2",
          label: "RIG #2 · RING TRACK",
          orbitRadius: 220,
          orbitAngle: -145 * DEG,
          orbitMin: -168 * DEG,
          orbitMax: -112 * DEG,
          orbitVel: 0,
          x: ARENA.cx + 220 * Math.cos(-145 * DEG),
          y: ARENA.cy + 220 * Math.sin(-145 * DEG),
          radius: 36,
          dishHalfWidth: 27,
          dishDepth: 11,
          angle: 28 * DEG,
          angularVel: 0,
          mobile: true,
        },
      ],
      baffles: [],
      isotopeEmitters: [
        {
          id: "ISO-1",
          orbitRadius: 145,
          angle: 35 * DEG,
          baseSpeed: 0.72,
          decayTimer: 3.8,
        },
        {
          id: "ISO-2",
          orbitRadius: 220,
          angle: 155 * DEG,
          baseSpeed: -0.52,
          decayTimer: 1.9,
        },
      ],
    };
  }

  return {
    id: 2,
    name: "LVL 2 · SPLIT-LANE CYCLOTRON",
    subtitle: "Dual-Target Challenge",
    hintHtml:
      "<strong>Split-Lane Challenge:</strong> Switch to <strong>Zero-Friction</strong> (<kbd>SPACE</kbd>) and press <kbd>W</kbd>/<kbd>S</kbd> to glide <strong>RIG #2 &amp; #4</strong> past the containment baffles, then lock <strong>High-Friction</strong> to focus both beams onto <strong>α &amp; β</strong> under tight timing!",
    duration: 58,
    decayGrace: 2.5,
    halfLifeInterval: 2.6,
    maxTrailLife: 8.5,
    rings: [
      { radius: 300, label: "OUTER SHIELD", speed: 0.18 },
      { radius: 250, label: "SPLIT-LANE CARRIAGE", speed: -0.24 },
      { radius: 195, label: "ISOTOPE STREAM", speed: 0.32 },
      { radius: 120, label: "INNER CYCLOTRON", speed: -0.28 },
    ],
    coreRadius: 72,
    emitters: [
      {
        id: "E_ALPHA",
        label: "PORT α (NORTH)",
        x: 275,
        y: 295,
        angle: 0,
        color: "#fde047",
      },
      {
        id: "E_BETA",
        label: "PORT β (SOUTH)",
        x: 1005,
        y: 495,
        angle: Math.PI,
        color: "#fef08a",
      },
    ],
    receivers: [
      {
        id: "R_ALPHA",
        label: "RECEIVER α",
        x: 925,
        y: 235,
        radius: 30,
        charge: 0,
        locked: false,
        receivingFocused: false,
        receivingRaw: false,
      },
      {
        id: "R_BETA",
        label: "RECEIVER β",
        x: 355,
        y: 555,
        radius: 30,
        charge: 0,
        locked: false,
        receivingFocused: false,
        receivingRaw: false,
      },
    ],
    rigs: [
    rigs: [],
    baffles: [],
    isotopeEmitters: [],
  };
}
