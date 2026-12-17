"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Armchair,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Lock,
  MessageCircle,
  PlugZap,
  ShieldCheck,
  Snowflake,
  Sparkles,
  VolumeX,
  Wifi,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getWhatsAppEnquiryUrl } from "@/lib/library-config";
import type { FacilityIconKey, MembershipPlan, SiteContent } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

const FACILITY_ICONS: Record<FacilityIconKey, typeof Wifi> = {
  wifi: Wifi,
  ac: Snowflake,
  seating: Armchair,
  peaceful: VolumeX,
  charging: PlugZap,
  lockers: Lock,
  water: Droplets,
  security: ShieldCheck,
  book: BookOpen,
  clock: Clock,
};

function useAutoSnapCarousel(itemCount: number, intervalMs = 3800) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pauseTemporarily = useCallback(() => {
    setPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setPaused(false);
    }, 6000);
  }, []);

  const scrollToIndex = useCallback(
    (index: number, userInitiated = false) => {
      const container = railRef.current;
      if (!container || itemCount === 0) return;
      const safeIndex = ((index % itemCount) + itemCount) % itemCount;
      const child = container.children[safeIndex] as HTMLElement | undefined;
      if (child) {
        container.scrollTo({
          left: child.offsetLeft - container.offsetLeft,
          behavior: "smooth",
        });
        setActiveIndex(safeIndex);
      }
      if (userInitiated) {
        pauseTemporarily();
      }
    },
    [itemCount, pauseTemporarily]
  );

  const handleScroll = useCallback(() => {
    const container = railRef.current;
    if (!container) return;
    const children = Array.from(container.children) as HTMLElement[];
    if (children.length === 0) return;
    const scrollLeft = container.scrollLeft;
    let closest = 0;
    let minDist = Infinity;
    children.forEach((child, idx) => {
      const dist = Math.abs(child.offsetLeft - container.offsetLeft - scrollLeft);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    setActiveIndex(closest);
  }, []);

  useEffect(() => {
    if (paused || itemCount <= 1) return;
    const timer = setInterval(() => {
      const container = railRef.current;
      if (!container) return;
      // Only auto-scroll when the rail is actually horizontally scrollable (mobile/tablet)
      if (container.scrollWidth <= container.clientWidth + 4) return;
      scrollToIndex(activeIndex + 1, false);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [activeIndex, intervalMs, itemCount, paused, scrollToIndex]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  return {
    railRef,
    activeIndex,
    scrollToIndex,
    handleScroll,
    pauseTemporarily,
  };
}

export function FacilitiesShowcase({
  facilities,
}: {
  facilities: SiteContent["facilities"];
}) {
  const { railRef, activeIndex, scrollToIndex, handleScroll, pauseTemporarily } =
    useAutoSnapCarousel(facilities.items.length, 3400);

  return (
    <section
      id="facilities"
      className="overflow-x-clip border-y border-[#e5e2da] bg-white py-12 sm:py-18"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-teal-700">
              <Sparkles className="h-3.5 w-3.5" />
              {facilities.eyebrow}
            </span>
            <h2 className="mt-1.5 font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              {facilities.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              {facilities.subtitle}
            </p>
          </div>

          {/* Mobile Carousel Controls */}
          <div className="flex items-center justify-between gap-3 sm:hidden">
            <span className="text-xs font-medium text-slate-500">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(facilities.items.length).padStart(2, "0")} Facilities
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous facility"
                onClick={() => scrollToIndex(activeIndex - 1, true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#dedad0] bg-[#faf9f6] text-slate-700 transition hover:border-teal-600 hover:text-teal-700 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next facility"
                onClick={() => scrollToIndex(activeIndex + 1, true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#dedad0] bg-[#faf9f6] text-slate-700 transition hover:border-teal-600 hover:text-teal-700 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Auto-scrolling & swipeable horizontal rail on mobile; 4-col grid on desktop */}
        <div
          ref={railRef}
          onScroll={handleScroll}
          onTouchStart={pauseTemporarily}
          onMouseEnter={pauseTemporarily}
          className="mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 no-scrollbar sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:pb-0 lg:grid-cols-4"
        >
          {facilities.items.map((facility, idx) => {
            const Icon = FACILITY_ICONS[facility.icon] || Wifi;
            return (
              <div
                key={facility.id}
                className="group relative flex w-[76vw] max-w-[270px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-[#e5e2da] bg-gradient-to-br from-white via-[#faf9f6]/60 to-teal-50/30 p-5 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md sm:w-auto sm:max-w-none"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs transition group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-300 group-hover:text-teal-600/60">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {facility.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {facility.description}
                  </p>
                </div>

                <div className="mt-4 h-0.5 w-8 rounded-full bg-teal-600/30 transition-all duration-300 group-hover:w-14 group-hover:bg-teal-600" />
              </div>
            );
          })}
        </div>

        {/* Mobile Dot Indicators */}
        <div className="mt-3 flex items-center justify-center gap-1.5 sm:hidden">
          {facilities.items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Go to ${item.title}`}
              onClick={() => scrollToIndex(idx, true)}
              className={cn(
                "h-1.5 rounded-full transition-all cursor-pointer",
                activeIndex === idx ? "w-5 bg-teal-700" : "w-1.5 bg-slate-300"
              )}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function PlansShowcase({
  plansSection,
  plans,
  brandName,
  whatsappNumber,
}: {
  plansSection: SiteContent["plansSection"];
  plans: MembershipPlan[];
  brandName: string;
  whatsappNumber: string;
}) {
  const { railRef, activeIndex, scrollToIndex, handleScroll, pauseTemporarily } =
    useAutoSnapCarousel(plans.length, 4500);

  return (
    <section
      id="plans"
      className="mx-auto max-w-7xl overflow-x-clip px-4 py-12 sm:px-6 sm:py-18 lg:px-8"
    >
      <div className="flex flex-col justify-between gap-4 md:items-center md:text-center">
        <div className="max-w-2xl">
          <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
            {plansSection.eyebrow}
          </span>
          <h2 className="mt-1.5 font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
            {plansSection.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
            {plansSection.subtitle}
          </p>
        </div>

        {/* Mobile Carousel Controls */}
        <div className="flex items-center justify-between gap-3 md:hidden">
          <span className="text-xs font-medium text-slate-500">
            Plan {activeIndex + 1} of {plans.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous plan"
              onClick={() => scrollToIndex(activeIndex - 1, true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#dedad0] bg-white text-slate-700 transition hover:border-teal-600 hover:text-teal-700 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next plan"
              onClick={() => scrollToIndex(activeIndex + 1, true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#dedad0] bg-white text-slate-700 transition hover:border-teal-600 hover:text-teal-700 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Auto-scrolling & swipeable horizontal rail on mobile; 3-col grid on desktop */}
      <div
        ref={railRef}
        onScroll={handleScroll}
        onTouchStart={pauseTemporarily}
        onMouseEnter={pauseTemporarily}
        className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 no-scrollbar md:mt-10 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0"
      >
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={cn(
              "relative flex w-[84vw] max-w-[320px] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-3xl border bg-white transition duration-200 md:w-auto md:max-w-none",
              plan.highlighted
                ? "border-teal-600 shadow-xl shadow-teal-900/10 ring-1 ring-teal-600"
                : "border-[#e5e2da] shadow-xs hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            )}
          >
            {/* Top accent bar */}
            <div
              className={cn(
                "h-1.5 w-full",
                plan.highlighted ? "bg-teal-700" : "bg-[#e5e2da]"
              )}
            />

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                    {plan.name}
                  </h3>
                  {plan.badge && (
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        plan.highlighted
                          ? "bg-teal-700 text-white"
                          : "border border-amber-200 bg-amber-50 text-amber-800"
                      )}
                    >
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="mt-3.5 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-extrabold text-slate-900 sm:text-4xl">
                    {formatCurrency(plan.price)}
                  </span>
                  <span className="text-xs font-medium text-slate-500 sm:text-sm">
                    / {plan.period}
                  </span>
                </div>

                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#faf9f6] px-2.5 py-1 text-xs font-semibold text-teal-700 ring-1 ring-[#e5e2da]">
                  <Clock className="h-3.5 w-3.5" />
                  {plan.hours}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {plan.description}
                </p>

                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 sm:mt-5 sm:space-y-2.5 sm:pt-5">
                  {plan.features.map((feature, idx) => (
                    <li
                      key={`${feature}-${idx}`}
                      className="flex items-start gap-2 text-xs text-slate-700 sm:text-sm"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 sm:h-4 sm:w-4" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                <Button
                  variant={plan.highlighted ? "default" : "outline"}
                  size="default"
                  className="w-full"
                  asChild
                >
                  <a
                    href={getWhatsAppEnquiryUrl(
                      `Hello ${brandName}, I'm interested in the ${plan.name} plan (${formatCurrency(plan.price)}/${plan.period}). Please share seat availability.`,
                      whatsappNumber,
                      brandName
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp to Book
                  </a>
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Mobile Dot Indicators */}
      <div className="mt-3 flex items-center justify-center gap-1.5 md:hidden">
        {plans.map((plan, idx) => (
          <button
            key={plan.id}
            type="button"
            aria-label={`View ${plan.name}`}
            onClick={() => scrollToIndex(idx, true)}
            className={cn(
              "h-1.5 rounded-full transition-all cursor-pointer",
              activeIndex === idx ? "w-5 bg-teal-700" : "w-1.5 bg-slate-300"
            )}
          />
        ))}
      </div>
    </section>
  );
}
