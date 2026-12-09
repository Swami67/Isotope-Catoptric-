// Shared constants, arena geometry, and custom physics parameters

export const ARENA = {
  width: 1280,
  height: 760,
  cx: 640,
  cy: 395,
};

export const FRICTION_MODES = {
  HIGH: "HIGH",
  ZERO: "ZERO",
};

export const PHYSICS_CONFIG = {
  maxBounces: 8,
  parabolaSegments: 14,
  focusAlignmentMin: 0.52,
  focusApertureMax: 0.88,
  focusedChargeRate: 39,
  rawChargeRate: 11,
  drainRateIdle: 7.5,
  drainRateLocked: 4.2,
  lockThreshold: 99.5,
  highFrictionTiltSpeed: 1.18,
  zeroFrictionTiltAccel: 2.9,
  zeroFrictionMaxAngVel: 2.65,
  zeroFrictionOrbitAccel: 1.8,
};

export const PALETTE = {
  bg: "#070b14",
  cyan: "#38bdf8",
  amber: "#f59e0b",
  solar: "#fde047",
  solarHot: "#fef9c3",
  isotope: "#d946ef",
  emerald: "#34d399",
  danger: "#f43f5e",
  slate: "#94a3b8",
};
