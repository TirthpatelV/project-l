import {
  Armchair,
  Check,
  Clock,
  Droplets,
  Lock,
  MapPin,
  Mail,
  MessageCircle,
  Phone,
  PlugZap,
  ShieldCheck,
  Snowflake,
  VolumeX,
  Wifi,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LibraryLogo } from "@/components/library-logo";
import {
  FACILITIES,
  getWhatsAppEnquiryUrl,
  LIBRARY_INFO,
  MEMBERSHIP_PLANS,
} from "@/lib/library-config";
import { formatCurrency } from "@/lib/utils";

const FACILITY_ICONS = {
  wifi: Wifi,
  ac: Snowflake,
  seating: Armchair,
  peaceful: VolumeX,
  charging: PlugZap,
  lockers: Lock,
  water: Droplets,
  security: ShieldCheck,
};

export function AboutAndFacilities() {
  return (
    <>
      {/* About Us & Library Hours */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
              About Our Reading Library
            </span>
            <h2 className="font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Built for Uninterrupted Concentration & Daily Discipline
            </h2>
            <p className="text-base leading-relaxed text-slate-600">
              Studying at home often comes with household noise, unstable internet, and
              ergonomic fatigue. At {LIBRARY_INFO.name}, every detail—from warm eye-care
              desk lamps and silent acoustic panels to fixed monthly seating—is crafted
              to help UPSC, CA, NEET, JEE, GATE, and remote learners achieve peak focus
              every day.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#e5e2da] bg-white p-4">
                <p className="font-mono text-2xl font-bold text-teal-700">17 hrs</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Daily Open Hours
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5e2da] bg-white p-4">
                <p className="font-mono text-2xl font-bold text-teal-700">100%</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Power Backup & Wi-Fi
                </p>
              </div>
              <div className="rounded-2xl border border-[#e5e2da] bg-white p-4 col-span-2 sm:col-span-1">
                <p className="font-mono text-2xl font-bold text-teal-700">4 Zones</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Window, Hall & Cabins
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="border-teal-200/80 bg-gradient-to-br from-white to-teal-50/40">
              <CardHeader>
                <div className="flex items-center gap-2.5 text-teal-700">
                  <Clock className="h-5 w-5" />
                  <CardTitle className="font-serif text-xl text-slate-900">
                    Library Opening & Closing Hours
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {LIBRARY_INFO.hours.map((slot) => (
                  <div
                    key={slot.days}
                    className="flex items-center justify-between rounded-xl border border-[#e5e2da] bg-white px-4 py-3.5"
                  >
                    <span className="text-sm font-semibold text-slate-700">
                      {slot.days}
                    </span>
                    <span className="font-mono text-sm font-bold text-teal-700">
                      {slot.time}
                    </span>
                  </div>
                ))}
                <p className="text-xs leading-relaxed text-slate-500">
                  Reception & seat allocation desk operates 8:00 AM – 8:00 PM daily.
                  Biometric entry remains active throughout all library hours.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Facilities */}
      <section id="facilities" className="border-y border-[#e5e2da] bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
              Amenities & Infrastructure
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything You Need for Marathon Study Sessions
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Thoughtfully equipped desks, climate control, and quiet zones tailored for
              long hours without discomfort.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FACILITIES.map((facility) => {
              const Icon = FACILITY_ICONS[facility.key];
              return (
                <div
                  key={facility.key}
                  className="group rounded-2xl border border-[#e5e2da] bg-[#faf9f6]/60 p-6 transition hover:border-teal-300 hover:bg-white hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200/70 transition group-hover:bg-teal-700 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {facility.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {facility.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

export function MembershipPlansSection() {
  return (
    <section id="plans" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
          Monthly Membership Pricing
        </span>
        <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Transparent Monthly Plans, Zero Hidden Fees
        </h2>
        <p className="mt-3 text-base text-slate-600">
          Choose a flexible shift or reserve your own dedicated study seat for the
          entire month.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {MEMBERSHIP_PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`relative flex flex-col justify-between rounded-3xl border p-7 transition ${
              plan.highlighted
                ? "border-teal-600 bg-white shadow-xl shadow-teal-900/10 ring-1 ring-teal-600"
                : "border-[#e5e2da] bg-white shadow-xs hover:border-slate-300"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                {plan.badge && (
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                      plan.highlighted
                        ? "bg-teal-700 text-white"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="font-mono text-4xl font-extrabold text-slate-900">
                  {formatCurrency(plan.price)}
                </span>
                <span className="text-sm font-medium text-slate-500">
                  / {plan.period}
                </span>
              </div>

              <p className="mt-2 text-xs font-semibold text-teal-700">{plan.hours}</p>
              <p className="mt-3 text-sm text-slate-600">{plan.description}</p>

              <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-col gap-2.5">
              <Button
                variant={plan.highlighted ? "default" : "outline"}
                className="w-full"
                asChild
              >
                <a
                  href={getWhatsAppEnquiryUrl(
                    `Hello ${LIBRARY_INFO.name}, I'm interested in the ${plan.name} plan (${formatCurrency(plan.price)}/month). Please share seat availability.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4" />
                  Book via WhatsApp
                </a>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ContactAndFooterSection() {
  return (
    <>
      <section
        id="contact"
        className="border-t border-[#e5e2da] bg-white py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-teal-700">
                  Visit or Reach Out
                </span>
                <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-slate-900">
                  Contact {LIBRARY_INFO.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Drop by for a free guided tour of our reading hall, or message us on
                  WhatsApp to reserve your preferred desk.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Address
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-800">
                      {LIBRARY_INFO.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-4">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Phone & Desk Support
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-slate-800">
                      {LIBRARY_INFO.phoneDisplay}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-[#e5e2da] bg-[#faf9f6] p-4">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Email
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-800">
                      {LIBRARY_INFO.email}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Button variant="whatsapp" size="lg" asChild>
                  <a
                    href={getWhatsAppEnquiryUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp Enquiry
                  </a>
                </Button>
                <Button variant="default" size="lg" asChild>
                  <a href={LIBRARY_INFO.phoneHref}>
                    <Phone className="h-4 w-4" />
                    Call Now
                  </a>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-3xl border border-[#e5e2da] bg-[#faf9f6] p-2 shadow-sm h-full min-h-[380px] flex flex-col">
                <iframe
                  title="Google Maps Location of Luminary Reading Library"
                  src={LIBRARY_INFO.mapEmbedUrl}
                  className="h-full min-h-[330px] w-full flex-1 rounded-2xl border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className="flex items-center justify-between px-3 py-2.5 text-xs text-slate-600">
                  <span>University Road, Navrangpura, Ahmedabad</span>
                  <a
                    href={LIBRARY_INFO.mapDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                  >
                    Open in Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e5e2da] bg-[#f4f2ec] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="space-y-3">
              <LibraryLogo />
              <p className="max-w-sm text-xs leading-relaxed text-slate-600">
                Calm, sunlit reading hall & smart seat management for focused study.
              </p>
            </div>

            <div className="flex flex-wrap gap-6 text-sm text-slate-600">
              <a href="#home" className="hover:text-teal-700">
                Home
              </a>
              <a href="#about" className="hover:text-teal-700">
                About Us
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

            <div className="flex flex-wrap gap-2.5">
              {LIBRARY_INFO.socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-[#dedad0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#e5e2da] pt-6 text-xs text-slate-500 sm:flex-row">
            <p>
              © 2026 {LIBRARY_INFO.name}. All rights reserved.
            </p>
            <p>Built with Next.js, Tailwind CSS & Supabase</p>
          </div>
        </div>
      </footer>
    </>
  );
}
