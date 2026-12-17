import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LibraryLogo } from "@/components/library-logo";
import {
  FacilitiesShowcase,
  PlansShowcase,
} from "@/components/public/interactive-rails";
import { getWhatsAppEnquiryUrl } from "@/lib/library-config";
import type { MembershipPlan, SiteContent } from "@/lib/types";

export function AboutAndFacilities({
  about,
  facilities,
}: {
  about: SiteContent["about"];
  facilities: SiteContent["facilities"];
}) {
  return (
    <>
      {/* About Us & Library Hours — Minimal Editorial Layout */}
      <section
        id="about"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-18 lg:px-8"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 space-y-4 lg:col-span-7">
            <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
              {about.eyebrow}
            </span>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              {about.title}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              {about.description}
            </p>

            {/* Minimal 3-column horizontal stats */}
            <div className="grid grid-cols-3 gap-2 pt-2 sm:gap-3.5">
              {about.stats.map((stat, idx) => (
                <div
                  key={`${stat.label}-${idx}`}
                  className="rounded-2xl border border-[#e5e2da] bg-white px-3 py-3 text-center sm:px-4 sm:py-4 sm:text-left"
                >
                  <p className="font-mono text-lg font-bold text-teal-700 sm:text-2xl">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-600 sm:text-xs">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-2xl border border-[#e5e2da] bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Clock className="h-4 w-4" />
                </span>
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  {about.hoursTitle}
                </h3>
              </div>

              <div className="divide-y divide-slate-100 py-1">
                {about.hours.map((slot, idx) => (
                  <div
                    key={`${slot.days}-${idx}`}
                    className="flex items-center justify-between gap-2 py-3 text-sm"
                  >
                    <span className="font-medium text-slate-700">{slot.days}</span>
                    <span className="shrink-0 font-mono text-xs font-bold text-teal-700 sm:text-sm">
                      {slot.time}
                    </span>
                  </div>
                ))}
              </div>

              {about.hoursNote && (
                <p className="mt-2 rounded-xl bg-[#faf9f6] px-3 py-2.5 text-xs leading-relaxed text-slate-500">
                  {about.hoursNote}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <FacilitiesShowcase facilities={facilities} />
    </>
  );
}

export function MembershipPlansSection({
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
  return (
    <PlansShowcase
      plansSection={plansSection}
      plans={plans}
      brandName={brandName}
      whatsappNumber={whatsappNumber}
    />
  );
}

export function ContactAndFooterSection({
  contact,
  brand,
}: {
  contact: SiteContent["contact"];
  brand: SiteContent["brand"];
}) {
  const whatsappUrl = getWhatsAppEnquiryUrl(
    undefined,
    contact.whatsappNumber,
    brand.name
  );

  return (
    <>
      <section
        id="contact"
        className="border-t border-[#e5e2da] bg-white py-12 sm:py-18"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:gap-10 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
                  {contact.eyebrow}
                </span>
                <h2 className="mt-1.5 font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {contact.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">{contact.subtitle}</p>
              </div>

              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex items-start gap-3 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-3.5 sm:p-4">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 sm:h-5 sm:w-5" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Address
                    </p>
                    <p className="mt-0.5 text-xs font-medium leading-relaxed text-slate-800 break-words sm:text-sm">
                      {contact.address}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                  <div className="flex items-start gap-3 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-3.5 sm:p-4">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 sm:h-5 sm:w-5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Phone
                      </p>
                      <a
                        href={contact.phoneHref}
                        className="mt-0.5 inline-block font-mono text-xs font-semibold text-slate-800 hover:text-teal-700 sm:text-sm"
                      >
                        {contact.phoneDisplay}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-3.5 sm:p-4">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 sm:h-5 sm:w-5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Email
                      </p>
                      <a
                        href={`mailto:${contact.email}`}
                        className="mt-0.5 inline-block break-all text-xs font-medium text-slate-800 hover:text-teal-700 sm:text-sm"
                      >
                        {contact.email}
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:flex sm:flex-wrap">
                <Button variant="whatsapp" size="default" className="w-full sm:w-auto" asChild>
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                </Button>
                <Button variant="default" size="default" className="w-full sm:w-auto" asChild>
                  <a href={contact.phoneHref}>
                    <Phone className="h-4 w-4" />
                    Call Now
                  </a>
                </Button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="flex h-full min-h-[260px] flex-col overflow-hidden rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-1.5 shadow-xs sm:min-h-[360px] sm:rounded-3xl sm:p-2">
                <iframe
                  title={`Google Maps Location of ${brand.name}`}
                  src={contact.mapEmbedUrl}
                  className="min-h-[220px] w-full flex-1 rounded-xl border-0 sm:min-h-[310px] sm:rounded-2xl"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-600">
                  <span className="truncate">{contact.mapCaption}</span>
                  <a
                    href={contact.mapDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-teal-700 hover:underline"
                  >
                    Directions
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e5e2da] bg-[#f4f2ec] py-8 sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center md:gap-8">
            <div className="space-y-2">
              <LibraryLogo
                name={brand.name}
                subtitle={brand.subtitle}
                logoUrl={brand.logoUrl}
              />
              <p className="max-w-sm text-xs leading-relaxed text-slate-600">
                {contact.footerTagline}
              </p>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm">
              <a href="#home" className="hover:text-teal-700">
                Home
              </a>
              <a href="#about" className="hover:text-teal-700">
                About
              </a>
              <a href="#facilities" className="hover:text-teal-700">
                Facilities
              </a>
              <a href="#plans" className="hover:text-teal-700">
                Plans
              </a>
              <a href="#contact" className="hover:text-teal-700">
                Contact
              </a>
            </div>

            <div className="flex flex-wrap gap-2">
              {contact.socials.map((social, idx) => (
                <a
                  key={`${social.label}-${idx}`}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-[#dedad0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-1.5 border-t border-[#e5e2da] pt-5 text-center text-[11px] text-slate-500 sm:flex-row sm:text-xs">
            <p>© {new Date().getFullYear()} {brand.name}. All rights reserved.</p>
            <p>Calm Reading Hall & Smart Seat Management</p>
          </div>
        </div>
      </footer>
    </>
  );
}
