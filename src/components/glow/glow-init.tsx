"use client";

import { useEffect } from "react";
import { setSpaceHover } from "@/lib/space-store";

const cardSelectors =
  ".hero-card,.stat-card,.quick-tool-card,.tool-card,.tool-group,.document-card,.security-card,.security-banner";
const softSelectors =
  ".nav-item,.folder-item,.workspace-switcher,.profile-row,.search-field,.document-tabs button,.category-pills button,.view-toggle button,.filter-button,.text-link,.view-all,.help-list button,.settings-list button,.save-result-toggle";
const buttonSelectors =
  "button,.liquid-button,.glass-button";

function classify(element: Element): "card" | "soft" | "button" | null {
  if (element.matches(cardSelectors)) return "card";
  if (element.matches(softSelectors)) return "soft";
  if (element.matches(buttonSelectors)) return "button";
  return null;
}

export default function GlowInit() {
  useEffect(() => {
    let frame = 0;
    let pending: PointerEvent | null = null;
    let hoverTimer = 0;
    let current: HTMLElement | null = null;
    let hydrated = false;
    let activationFrame = 0;
    let activationFrameTwo = 0;
    let activationTimeout = 0;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const surfaceSelector =
      `[data-glow],${cardSelectors},${softSelectors},${buttonSelectors}`;

    const reset = (element: HTMLElement | null) => {
      if (!element) return;
      element.style.removeProperty("--mx");
      element.style.removeProperty("--my");
      element.style.removeProperty("--rx");
      element.style.removeProperty("--ry");
      element.style.removeProperty("--glow");
    };

    const processPointer = () => {
      frame = 0;
      if (!pending || !current) return;
      const event = pending;
      pending = null;
      const rect = current.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      current.style.setProperty("--mx", `${x}px`);
      current.style.setProperty("--my", `${y}px`);

      if (finePointer.matches && !reducedMotion.matches) {
        current.style.setProperty("--glow", "1");
        if (
          current.dataset.glow === "card" ||
          (classify(current) === "card")
        ) {
          const rx = Math.max(-6, Math.min(6, -((y / rect.height) - 0.5) * 12));
          const ry = Math.max(-6, Math.min(6, ((x / rect.width) - 0.5) * 12));
          current.style.setProperty("--rx", `${rx}deg`);
          current.style.setProperty("--ry", `${ry}deg`);
        }
      } else {
        current.style.setProperty("--glow", "0");
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!hydrated) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(surfaceSelector);
      if (!target) {
        if (current) reset(current);
        current = null;
        setSpaceHover(false);
        return;
      }

      if (target !== current) {
        if (current) reset(current);
        current = target;
      }
      pending = event;
      if (!frame) frame = requestAnimationFrame(processPointer);

      if (!hoverTimer) setSpaceHover(true);
      if (hoverTimer) window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => {
        setSpaceHover(false);
        hoverTimer = 0;
      }, 150);
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!hydrated) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(surfaceSelector);
      const relatedElement =
        event.relatedTarget instanceof Element ? event.relatedTarget : null;
      if (target && (!relatedElement || !relatedElement.closest(surfaceSelector))) {
        reset(target);
        if (current === target) current = null;
        setSpaceHover(false);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!hydrated) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(surfaceSelector);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (!reducedMotion.matches) {
        const ripple = document.createElement("span");
        ripple.className = "glow-ripple";
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;
        target.append(ripple);
        window.setTimeout(() => ripple.remove(), 600);
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      if (!hydrated) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(surfaceSelector);
      if (!target) return;
      target.style.setProperty("--mx", "50%");
      target.style.setProperty("--my", "50%");
      target.style.setProperty("--glow", "1");
    };

    const onFocusOut = (event: FocusEvent) => {
      if (!hydrated) return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(surfaceSelector);
      if (target) reset(target);
    };

    activationTimeout = window.setTimeout(() => {
      activationFrame = requestAnimationFrame(() => {
        activationFrameTwo = requestAnimationFrame(() => {
          hydrated = true;
          document.addEventListener("pointermove", onPointerMove, { passive: true });
          document.addEventListener("pointerout", onPointerOut, { passive: true });
          document.addEventListener("pointerdown", onPointerDown, { passive: true });
          document.addEventListener("focusin", onFocusIn);
          document.addEventListener("focusout", onFocusOut);
        });
      });
    }, 500);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (activationFrame) cancelAnimationFrame(activationFrame);
      if (activationFrameTwo) cancelAnimationFrame(activationFrameTwo);
      if (activationTimeout) window.clearTimeout(activationTimeout);
      if (hoverTimer) window.clearTimeout(hoverTimer);
      setSpaceHover(false);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return null;
}
