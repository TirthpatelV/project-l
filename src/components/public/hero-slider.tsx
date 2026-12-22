"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

export function HeroImageSlider({
  images,
  altPrefix,
  caption,
  locationLabel,
  overlayCaption = false,
}: {
  images: string[];
  altPrefix: string;
  caption?: string;
  locationLabel?: string;
  overlayCaption?: boolean;
}) {
  const slides = images.length > 0 ? images : ["/images/hero-library.jpg"];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const safeIndex = index % slides.length;

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % slides.length) + slides.length) % slides.length);
    },
    [slides.length]
  );

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  return (
    <div
      className="relative w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        const end = e.changedTouches[0]?.clientX ?? null;
        if (start !== null && end !== null) {
          const delta = start - end;
          if (Math.abs(delta) > 35) {
            goTo(delta > 0 ? safeIndex + 1 : safeIndex - 1);
          }
        }
        touchStartX.current = null;
        setPaused(false);
      }}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100 sm:rounded-2xl">
        <div
          className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {slides.map((src, idx) => (
            <div key={`${src}-${idx}`} className="h-full w-full shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src || "/images/hero-library.jpg"}
                alt={`${altPrefix} - slide ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>

        {/* Left / Right Controls when multiple slides exist */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => goTo(safeIndex - 1)}
              className="absolute left-2.5 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-800 shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => goTo(safeIndex + 1)}
              className="absolute right-2.5 top-1/2 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-800 shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Dots */}
        {slides.length > 1 && (
          <div
            className={cn(
              "absolute inset-x-0 z-10 flex items-center justify-center gap-1.5",
              overlayCaption ? "top-2.5" : "bottom-3"
            )}
          >
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => goTo(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all cursor-pointer shadow-xs",
                  safeIndex === idx ? "w-5 bg-white" : "w-1.5 bg-white/60 hover:bg-white/90"
                )}
              />
            ))}
          </div>
        )}

        {overlayCaption && (caption || locationLabel) && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent px-3 pb-2.5 pt-8 text-white">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate font-semibold">{caption}</span>
              {locationLabel && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-sm">
                  <MapPin className="h-2.5 w-2.5" />
                  {locationLabel}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
