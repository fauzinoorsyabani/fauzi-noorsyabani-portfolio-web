import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/contexts/ThemeContext";

/**
 * Site-wide slow-motion ambient cursor gradient aura.
 * Uses time-delta damped interpolation on two stacked radial layers so the
 * gradient trails smoothly behind the pointer across every page without blocking input.
 */
export function CursorAmbientAura() {
  const { theme } = useTheme();
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const pointerMedia = window.matchMedia("(pointer: fine)");
    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

    const evaluate = () => {
      setEnabled(pointerMedia.matches && !motionMedia.matches);
    };

    evaluate();
    pointerMedia.addEventListener("change", evaluate);
    motionMedia.addEventListener("change", evaluate);

    return () => {
      pointerMedia.removeEventListener("change", evaluate);
      motionMedia.removeEventListener("change", evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const outerEl = outerRef.current;
    const innerEl = innerRef.current;
    if (!outerEl || !innerEl) return;

    let rafId: number | null = null;
    let lastTime = performance.now();
    let hasEntered = false;
    let isVisible = false;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;

    const outerPos = { x: targetX, y: targetY };
    const innerPos = { x: targetX, y: targetY };

    const setVisibility = (visible: boolean) => {
      if (isVisible === visible) return;
      isVisible = visible;
      const opacity = visible ? "1" : "0";
      outerEl.style.opacity = opacity;
      innerEl.style.opacity = opacity;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.064);
      lastTime = now;

      // Dual-speed exponential smoothing creates a dreamy slow-motion lag trail
      const outerAlpha = 1 - Math.exp(-2.1 * dt);
      const innerAlpha = 1 - Math.exp(-4.2 * dt);

      outerPos.x += (targetX - outerPos.x) * outerAlpha;
      outerPos.y += (targetY - outerPos.y) * outerAlpha;

      innerPos.x += (targetX - innerPos.x) * innerAlpha;
      innerPos.y += (targetY - innerPos.y) * innerAlpha;

      outerEl.style.transform = `translate3d(${outerPos.x}px, ${outerPos.y}px, 0) translate3d(-50%, -50%, 0)`;
      innerEl.style.transform = `translate3d(${innerPos.x}px, ${innerPos.y}px, 0) translate3d(-50%, -50%, 0)`;

      const settled =
        Math.abs(targetX - outerPos.x) < 0.2 &&
        Math.abs(targetY - outerPos.y) < 0.2 &&
        Math.abs(targetX - innerPos.x) < 0.2 &&
        Math.abs(targetY - innerPos.y) < 0.2;

      if (settled) {
        rafId = null;
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") {
        return;
      }
      targetX = event.clientX;
      targetY = event.clientY;

      if (!hasEntered) {
        hasEntered = true;
        outerPos.x = targetX;
        outerPos.y = targetY;
        innerPos.x = targetX;
        innerPos.y = targetY;
      }

      setVisibility(true);
      startLoop();
    };

    const handleMouseLeave = () => {
      setVisibility(false);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const isDark = theme === "dark";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[35] overflow-hidden select-none"
    >
      <div
        ref={outerRef}
        className="absolute left-0 top-0 h-[580px] w-[580px] rounded-full will-change-transform transition-opacity duration-700 ease-out"
        style={{
          opacity: 0,
          background: isDark
            ? "radial-gradient(circle, rgba(99, 102, 241, 0.27) 0%, rgba(56, 189, 248, 0.18) 34%, rgba(168, 85, 247, 0.12) 56%, transparent 74%)"
            : "radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, rgba(56, 189, 248, 0.13) 34%, rgba(168, 85, 247, 0.08) 56%, transparent 74%)",
          filter: "blur(32px)",
        }}
      />
      <div
        ref={innerRef}
        className="absolute left-0 top-0 h-[250px] w-[250px] rounded-full will-change-transform transition-opacity duration-500 ease-out"
        style={{
          opacity: 0,
          background: isDark
            ? "radial-gradient(circle, rgba(147, 197, 253, 0.22) 0%, rgba(129, 140, 248, 0.12) 45%, transparent 72%)"
            : "radial-gradient(circle, rgba(59, 130, 246, 0.16) 0%, rgba(129, 140, 248, 0.09) 45%, transparent 72%)",
          filter: "blur(18px)",
        }}
      />
    </div>
  );
}
