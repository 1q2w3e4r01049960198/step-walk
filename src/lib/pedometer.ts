import { useEffect, useRef } from "react";

type MotionPermAPI = { requestPermission?: () => Promise<"granted" | "denied"> };

export async function requestMotionPermission(): Promise<boolean> {
  if (typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") return false;
  const api = DeviceMotionEvent as unknown as MotionPermAPI;
  if (typeof api.requestPermission === "function") {
    try {
      const r = await api.requestPermission();
      return r === "granted";
    } catch {
      return false;
    }
  }
  // Android/desktop: no explicit permission required.
  return true;
}

/**
 * Step counter using DeviceMotion acceleration magnitude with a simple
 * peak detector + refractory period. Reasonably accurate for walking.
 */
export function useRealPedometer(enabled: boolean, onStep: () => void) {
  const savedOnStep = useRef(onStep);
  useEffect(() => { savedOnStep.current = onStep; }, [onStep]);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;

    let lastStep = 0;
    let filtered = 0;
    let prev = 0;
    let rising = false;
    const THRESHOLD = 1.15; // g-force above gravity
    const COOLDOWN = 280;   // ms

    const handler = (ev: DeviceMotionEvent) => {
      const a = ev.accelerationIncludingGravity || ev.acceleration;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) / 9.81;
      // low-pass to remove noise
      filtered = filtered * 0.8 + mag * 0.2;
      const delta = filtered - prev;
      prev = filtered;
      if (delta > 0.02) rising = true;
      if (rising && delta < 0 && filtered > THRESHOLD) {
        const now = Date.now();
        if (now - lastStep > COOLDOWN) {
          lastStep = now;
          savedOnStep.current();
        }
        rising = false;
      }
    };

    window.addEventListener("devicemotion", handler);
    return () => window.removeEventListener("devicemotion", handler);
  }, [enabled]);
}
