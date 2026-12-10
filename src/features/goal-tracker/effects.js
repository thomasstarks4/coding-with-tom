import { animate } from "motion/mini";
import confetti from "canvas-confetti";

const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
const easeOut = [0.22, 1, 0.36, 1];

function canAnimate(element) {
  return element?.isConnected && typeof element.animate === "function" && !reducedMotion?.matches;
}

export function entrance(elements) {
  if (!elements || reducedMotion?.matches) return;
  Array.from(elements).forEach((element, index) => {
    if (!canAnimate(element) || element.hidden) return;
    animate(element, { opacity: [0, 1], translate: ["0 12px", "0 0px"] }, {
      duration: 0.4,
      delay: Math.min(index, 5) * 0.045,
      ease: easeOut,
    });
  });
}

export function transitionIn(element) {
  if (!canAnimate(element)) return;
  animate(element, { opacity: [0.45, 1], translate: ["0 6px", "0 0px"] }, {
    duration: 0.25,
    ease: easeOut,
  });
}

export function complete(element) {
  if (!canAnimate(element)) return;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height || !window.innerWidth || !window.innerHeight) return;
  const x = (rect.left + rect.width / 2) / window.innerWidth;
  const y = (rect.top + rect.height / 2) / window.innerHeight;
  if (x < 0 || x > 1 || y < 0 || y > 1) return;

  animate(element, { scale: [1, 0.9, 1.1, 1] }, { duration: 0.34, ease: "easeOut" });
  confetti({
    origin: { x, y },
    particleCount: 22,
    spread: 85,
    startVelocity: 17,
    gravity: 1.15,
    ticks: 55,
    scalar: 0.65,
    colors: ["#e7ac3b", "#ec7d62", "#3d9d95", "#a5b992"],
    disableForReducedMotion: true,
  });
}
