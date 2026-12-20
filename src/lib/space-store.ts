"use client";

export type SpaceMode =
  | "idle"
  | "uploading"
  | "scanning"
  | "secured"
  | "threat"
  | "error";

export type SpaceState = {
  mode: SpaceMode;
  progress: number;
  planetCount: number;
  hover: boolean;
};

let state: SpaceState = {
  mode: "idle",
  progress: 0,
  planetCount: 5,
  hover: false,
};

const listeners = new Set<() => void>();

export function getSpaceState() {
  return state;
}

export function subscribeSpace(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(next: Partial<SpaceState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function setSpaceMode(mode: SpaceMode, progress = 0) {
  publish({
    mode,
    progress: mode === "uploading" ? Math.max(0, Math.min(1, progress)) : 0,
  });
}

export function setUploadProgress(progress: number) {
  publish({
    mode: "uploading",
    progress: Math.max(0, Math.min(1, progress)),
  });
}

export function setPlanetCount(count: number) {
  publish({ planetCount: Math.max(1, Math.min(8, count)) });
}

export function setSpaceHover(hover: boolean) {
  publish({ hover });
}

export function pulseSpace(mode: Exclude<SpaceMode, "idle" | "uploading" | "scanning">, duration = 1800) {
  setSpaceMode(mode);
  window.setTimeout(() => setSpaceMode("idle"), duration);
}
