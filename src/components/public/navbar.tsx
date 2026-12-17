"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  Clock,
  CreditCard,
  Home,
  Layers,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { LibraryLogo } from "@/components/library-logo";
import { Button } from "@/components/ui/button";
import { getWhatsAppEnquiryUrl, LIBRARY_INFO } from "@/lib/library-config";
import type { SiteContent } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", href: "#home", desc: "Overview & sanctuary", icon: Home },
  { label: "About Us", href: "#about", desc: "Story & opening hours", icon: BookOpen },
  { label: "Facilities", href: "#facilities", desc: "Study amenities", icon: Layers },
  { label: "Plans", href: "#plans", desc: "Monthly memberships", icon: CreditCard },
  { label: "Contact", href: "#contact", desc: "Location & directions", icon: MapPin },
];

export function PublicNavbar({
  brand,
  phoneHref,
  whatsappNumber,
}: {
  brand?: SiteContent["brand"];
  phoneHref?: string;
  whatsappNumber?: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const resolvedPhoneHref = phoneHref || LIBRARY_INFO.phoneHref;
  const resolvedWhatsApp = getWhatsAppEnquiryUrl(
    undefined,
    whatsappNumber,
    brand?.name
  );

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-all duration-200",
          scrolled
            ? "border-[#e5e2da] bg-[#faf9f6]/95 shadow-sm backdrop-blur-md"
            : "border-[#e5e2da]/70 bg-[#faf9f6]/90 backdrop-blur-md"
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6 sm:py-3 lg:px-8">
          <Link
            href="#home"
            onClick={() => setMobileOpen(false)}
            className="min-w-0 focus:outline-none"
          >
            <LibraryLogo
              name={brand?.name}
              subtitle={brand?.subtitle}
              logoUrl={brand?.logoUrl}
            />
          </Link>

          <nav className="hidden items-center gap-6 lg:gap-7 md:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-2 py-1 text-sm font-medium text-slate-600 transition-colors hover:bg-teal-50/70 hover:text-teal-700"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Button variant="outline" size="sm" asChild>
              <a href={resolvedPhoneHref}>
                <Phone className="h-4 w-4 text-teal-700" />
                Call Now
              </a>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-600/35 bg-emerald-50/60 text-emerald-800 hover:border-emerald-600 hover:bg-emerald-600 hover:text-white"
              asChild
            >
              <a href={resolvedWhatsApp} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#dedad0] bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-teal-600 hover:text-teal-700 md:hidden cursor-pointer"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* Always-mounted Slide-over Mobile Sidebar Drawer for smooth open & close */}
      <div
        className={cn(
          "fixed inset-0 z-50 md:hidden transition-visibility duration-300",
          mobileOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
        )}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
        aria-label="Mobile navigation"
      >
        {/* Smoothly fading backdrop */}
        <div
          className={cn(
            "fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
            mobileOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={() => setMobileOpen(false)}
        />

        {/* Smoothly sliding sidebar panel */}
        <aside
          className={cn(
            "fixed inset-y-0 right-0 flex w-[84vw] max-w-[330px] flex-col overscroll-contain border-l border-[#e5e2da] bg-[#faf9f6] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            mobileOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {/* Sidebar Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[#e5e2da] bg-white px-4 py-3.5">
            <LibraryLogo
              name={brand?.name}
              subtitle={brand?.subtitle}
              logoUrl={brand?.logoUrl}
            />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e5e2da] bg-[#faf9f6] text-slate-600 transition hover:border-teal-600 hover:text-teal-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Sidebar Links */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            <p className="mb-2.5 px-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Explore Sections
            </p>
            <nav className="space-y-2">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="group flex items-center justify-between rounded-2xl border border-[#e5e2da]/80 bg-white px-3.5 py-3 shadow-2xs transition hover:border-teal-300 hover:bg-teal-50/40 active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200/70 transition group-hover:bg-teal-700 group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-slate-500">{item.desc}</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700" />
                  </a>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer Quick Contact */}
          <div className="space-y-3 border-t border-[#e5e2da] bg-white p-4">
            <div className="flex items-center gap-2 rounded-xl bg-[#faf9f6] px-3 py-2 text-xs text-slate-600 ring-1 ring-[#e5e2da]">
              <Clock className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <span className="font-medium">Need seat availability or a visit?</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="outline" size="default" className="w-full" asChild>
                <a href={resolvedPhoneHref}>
                  <Phone className="h-4 w-4 text-teal-700" />
                  Call Now
                </a>
              </Button>
              <Button
                variant="outline"
                size="default"
                className="w-full border-emerald-600/35 bg-emerald-50/60 text-emerald-800 hover:border-emerald-600 hover:bg-emerald-600 hover:text-white"
                asChild
              >
                <a
                  href={resolvedWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
