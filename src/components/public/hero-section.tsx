import { ArrowRight, CheckCircle2, MapPin, MessageCircle, Sparkles } from "lucide-react";
import { getWhatsAppEnquiryUrl } from "@/lib/library-config";
import type { SiteContent } from "@/lib/types";

export function HeroSection({
  hero,
  brandName,
  whatsappNumber,
}: {
  hero: SiteContent["hero"];
  brandName: string;
  phoneHref?: string;
  whatsappNumber: string;
}) {
  const whatsappUrl = getWhatsAppEnquiryUrl(undefined, whatsappNumber, brandName);

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-[#e5e2da] bg-gradient-to-b from-[#f3f0e8] via-[#faf9f6] to-[#faf9f6] pb-12 pt-5 sm:pb-16 sm:pt-10 lg:pb-20 lg:pt-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ================= MOBILE HERO (< 768px) ================= */}
        <div className="space-y-4 md:hidden">
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{hero.tagline}</span>
          </div>

          <h1 className="font-serif text-[1.95rem] font-bold leading-[1.14] tracking-tight text-slate-900">
            {hero.titlePrefix}{" "}
            <span className="text-teal-700">{hero.titleHighlight}</span>{" "}
            {hero.titleSuffix}
          </h1>

          {/* Framed photo directly below headline */}
          <div className="relative w-full overflow-hidden rounded-2xl border border-[#e5e2da] bg-white p-1.5 shadow-lg shadow-slate-900/10">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={hero.imageUrl || "/images/hero-library.jpg"}
                alt={`Interior of ${brandName}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent px-3 pb-2.5 pt-8 text-white">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold">{hero.imageCaption}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-sm">
                    <MapPin className="h-2.5 w-2.5" />
                    {hero.imageLocationLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-600">{hero.description}</p>

          {/* Equal-height 2-button CTA row */}
          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            <a
              href="#plans"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99]"
            >
              <span>Explore Plans</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-600/35 bg-emerald-50/70 px-4 text-sm font-semibold text-emerald-800 shadow-2xs transition hover:border-emerald-600 hover:bg-emerald-600 hover:text-white active:scale-[0.99]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>WhatsApp</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-medium text-slate-600">
            {hero.highlights.map((item, idx) => (
              <span key={`${item}-${idx}`} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* ================= DESKTOP & TABLET HERO (>= 768px) ================= */}
        <div className="hidden md:grid md:grid-cols-12 md:items-center md:gap-8 lg:gap-12">
          <div className="min-w-0 space-y-5 md:col-span-6">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{hero.tagline}</span>
            </div>

            <h1 className="font-serif text-4xl font-bold leading-[1.12] tracking-tight text-slate-900 lg:text-[3.35rem]">
              {hero.titlePrefix}{" "}
              <span className="text-teal-700">{hero.titleHighlight}</span>{" "}
              {hero.titleSuffix}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 lg:text-lg">
              {hero.description}
            </p>

            {/* Refined, cohesive CTA pair */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#plans"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99]"
              >
                <span>Explore Plans</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-600/35 bg-white px-5 text-sm font-semibold text-emerald-800 shadow-2xs transition hover:border-emerald-600 hover:bg-emerald-50 active:scale-[0.99]"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <span>WhatsApp Enquiry</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#e5e2da]/80 pt-4 text-xs font-medium text-slate-600">
              {hero.highlights.map((item, idx) => (
                <span key={`${item}-${idx}`} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="min-w-0 md:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-[#e5e2da] bg-white p-2.5 shadow-2xl shadow-slate-900/10">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={hero.imageUrl || "/images/hero-library.jpg"}
                  alt={`Interior of ${brandName}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-[#faf9f6] px-4 py-2.5 text-xs text-slate-600">
                <span className="truncate font-semibold text-slate-800">
                  {hero.imageCaption}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-teal-700">
                  <MapPin className="h-3.5 w-3.5" />
                  {hero.imageLocationLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
