import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import { Link } from "wouter";
import type { CreatorBrand } from "@/data/creator";

interface CreatorCoverflowProps {
  items: readonly CreatorBrand[];
}

function circularOffset(index: number, active: number, total: number) {
  let offset = index - active;
  const half = total / 2;
  if (offset > half) offset -= total;
  if (offset < -half) offset += total;
  return offset;
}

/**
 * 3D Perspective Coverflow Showcase for /creator Brand Collaborations.
 * Inspired by CertificateCoverflow, upgraded with:
 * - Auto-play right-to-left cycle with pause on hover / pointer drag
 * - Interactive 3D mouse-tilt shine on the active front card
 * - Accent glow halo & progress bar per slide
 * - Direct route button to each brand's dedicated /creator/:slug page
 */
export function CreatorCoverflow({ items }: CreatorCoverflowProps) {
  const total = items.length;
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; glareX: number; glareY: number }>({
    rx: 0,
    ry: 0,
    glareX: 50,
    glareY: 50,
  });
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const checkMobile = () =>
      setIsMobile(typeof window !== "undefined" && window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const go = useCallback(
    (step: number) => setActive((current) => (current + step + total) % total),
    [total]
  );

  // Smooth auto-advance every 4.2s, pauses cleanly when hovered or toggled off
  useEffect(() => {
    if (!autoPlay || isPaused) return;
    const id = window.setInterval(() => {
      go(1);
    }, 4200);
    return () => window.clearInterval(id);
  }, [autoPlay, isPaused, go]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    const node = document.getElementById("creator-3d-coverflow");
    node?.addEventListener("keydown", onKey);
    return () => node?.removeEventListener("keydown", onKey);
  }, [go]);

  const onPointerDown = (event: React.PointerEvent) => {
    drag.current = { x: event.clientX, moved: false };
    setIsPaused(true);
  };
  const onPointerUp = (event: React.PointerEvent) => {
    setIsPaused(false);
    if (!drag.current) return;
    const delta = event.clientX - drag.current.x;
    if (Math.abs(delta) > 42) {
      go(delta < 0 ? 1 : -1);
      drag.current.moved = true;
    }
    window.setTimeout(() => {
      drag.current = null;
    }, 0);
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLElement>, isActiveCard: boolean) => {
    if (!isActiveCard || isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 9,
      ry: (px - 0.5) * 11,
      glareX: px * 100,
      glareY: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50 });

  const activeBrand = items[active];
  const offsetMultiplier = isMobile ? 48 : 62;
  const depthZ = isMobile ? 80 : 150;
  const rotateDeg = isMobile ? 15 : 18;
  const scaleStep = isMobile ? 0.13 : 0.09;

  return (
    <div
      id="creator-3d-coverflow"
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Brand Collaborations 3D Coverflow"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        setIsPaused(false);
        resetTilt();
      }}
      className="relative mx-auto w-full max-w-[1180px] outline-none"
    >
      {/* Dynamic Ambient Color Halo synced with active brand accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.14] blur-[90px] transition-colors duration-700 sm:h-[420px] sm:w-[540px]"
        style={{ backgroundColor: activeBrand?.accent ?? "#ff6308" }}
      />

      {/* 3D Perspective Stage */}
      <div
        className="relative h-[465px] w-full touch-pan-y select-none overflow-hidden sm:h-[560px]"
        style={{ perspective: "1600px" }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          setIsPaused(false);
        }}
      >
        {items.map((brand, index) => {
          const offset = circularOffset(index, active, total);
          const distance = Math.abs(offset);
          const isActive = offset === 0;
          const hidden = distance > 2;
          const blurAmount = isActive ? 0 : Math.min(distance * 2.4, 5);

          const baseTransform = `translateX(calc(-50% + ${offset * offsetMultiplier}%)) translateZ(${
            -distance * depthZ
          }px) rotateY(${offset * -rotateDeg}deg) scale(${1 - distance * scaleStep})`;

          const activeTiltTransform = isActive
            ? `translateX(-50%) translateZ(16px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1)`
            : baseTransform;

          return (
            <article
              key={brand.id}
              aria-hidden={!isActive}
              onClick={() => {
                if (drag.current?.moved) return;
                if (!isActive) setActive(index);
              }}
              onMouseMove={(e) => handleCardMouseMove(e, isActive)}
              onMouseLeave={isActive ? resetTilt : undefined}
              className={`absolute top-4 left-1/2 flex h-[425px] w-[275px] flex-col rounded-[26px] border bg-white p-3 transition-[transform,opacity,filter,box-shadow,border-color] duration-500 ease-out motion-reduce:transition-none sm:top-5 sm:h-[510px] sm:w-[390px] sm:rounded-[30px] sm:p-3.5 ${
                isActive
                  ? "cursor-default border-black/15 shadow-[0_24px_60px_-15px_rgba(10,10,10,0.22)]"
                  : "cursor-pointer border-black/8 shadow-lg"
              }`}
              style={{
                transform: activeTiltTransform,
                opacity: hidden ? 0 : isActive ? 1 : Math.max(0.38, 0.85 - distance * 0.24),
                filter: blurAmount > 0 ? `blur(${blurAmount}px)` : "none",
                zIndex: 20 - distance,
                pointerEvents: hidden ? "none" : "auto",
                visibility: hidden ? "hidden" : "visible",
                willChange: hidden ? "auto" : "transform, opacity, filter",
              }}
            >
              {/* Subtle Interactive Light Glare on Active Card */}
              {isActive && !isMobile ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 rounded-[26px] opacity-35 transition-opacity sm:rounded-[30px]"
                  style={{
                    background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.65), transparent 55%)`,
                  }}
                />
              ) : null}

              {/* Top Visual Proof Image */}
              <div className="relative h-[175px] w-full shrink-0 overflow-hidden rounded-[18px] bg-[#f2f1ef] sm:h-[225px] sm:rounded-[22px]">
                <img
                  src={brand.image}
                  alt={brand.name}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="size-full object-cover object-top transition-transform duration-500"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0A0A0A] shadow-xs backdrop-blur-xs">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: brand.accent }}
                  />
                  {brand.totalViewsSummary}
                </span>
                <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                  {brand.period}
                </span>
              </div>

              {/* Card Body */}
              <div className="flex min-h-0 flex-1 flex-col px-1.5 pt-3.5 pb-1 sm:px-2.5 sm:pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f1ef] px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wider text-[#0A0A0A]/75 uppercase">
                    <Sparkles className="size-2.5" style={{ color: brand.accent }} />
                    {brand.contentCountLabel}
                  </span>
                </div>

                <h3 className="mt-2.5 line-clamp-2 text-[17px] leading-[1.2] font-bold tracking-[-0.025em] text-[#0A0A0A] sm:mt-3 sm:text-[21px]">
                  {brand.shortName}
                </h3>

                <p className="mt-1.5 line-clamp-3 text-justify text-[12.5px] leading-relaxed text-[#0A0A0A]/65 sm:mt-2 sm:text-[13.5px]">
                  {brand.summary}
                </p>

                {/* Bottom Action Footer */}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-black/8 pt-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-[#0A0A0A]">
                      {brand.role}
                    </p>
                    <p className="truncate text-[11px] text-[#0A0A0A]/55">
                      {brand.clientLocation}
                    </p>
                  </div>
                  {isActive ? (
                    <Link
                      href={`/creator/${brand.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0A0A0A] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-all hover:bg-[#ff6308] active:scale-95"
                    >
                      Open Case
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}

        {/* Soft Side Vignette Gradients (matches CertificateCoverflow) */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-10 bg-gradient-to-r from-white via-white/70 to-transparent sm:w-28" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-30 w-10 bg-gradient-to-l from-white via-white/70 to-transparent sm:w-28" />
      </div>

      {/* Controls: Prev / Dots / Auto-Play Toggle / Next */}
      <div className="mt-1 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Previous brand showcase"
          className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#0A0A0A] shadow-xs transition hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
        >
          <ChevronLeft className="size-4" />
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Select brand">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={item.shortName}
              onClick={() => setActive(index)}
              className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                index === active
                  ? "w-7 bg-[#0A0A0A]"
                  : "w-1.5 bg-black/20 hover:bg-black/45"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          aria-label={autoPlay ? "Pause auto-rotation" : "Play auto-rotation"}
          title={autoPlay ? "Pause auto-rotation" : "Resume auto-rotation"}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-black/12 bg-[#f9f8f6] text-[#0A0A0A]/75 transition hover:bg-[#0A0A0A] hover:text-white"
        >
          {autoPlay && !isPaused ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Next brand showcase"
          className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#0A0A0A] shadow-xs transition hover:border-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
