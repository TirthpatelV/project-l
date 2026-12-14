import Image from "next/image";
import { ArrowRight, MessageCircle, Phone, Sparkles, Wifi, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getWhatsAppEnquiryUrl, LIBRARY_INFO } from "@/lib/library-config";

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-[#e5e2da] bg-gradient-to-b from-[#f3f0e8] via-[#faf9f6] to-[#faf9f6] pb-20 pt-10 sm:pt-16"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            {LIBRARY_INFO.tagline}
          </div>

          <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.12]">
            Your Quiet Sanctuary for{" "}
            <span className="text-teal-700">Deep Focus</span> & Exam Success
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {LIBRARY_INFO.description}
          </p>

          <div className="flex flex-wrap gap-2.5 text-xs font-medium text-slate-700">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2da] bg-white px-3 py-1.5 shadow-2xs">
              <Clock className="h-3.5 w-3.5 text-teal-700" />
              Open 6:00 AM – 11:00 PM
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2da] bg-white px-3 py-1.5 shadow-2xs">
              <Wifi className="h-3.5 w-3.5 text-teal-700" />
              300 Mbps Fiber Wi-Fi
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2da] bg-white px-3 py-1.5 shadow-2xs">
              Individual Power & Desk Lamp
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button size="lg" asChild>
              <a href="#plans">
                Explore Membership Plans
                <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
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
            <Button variant="outline" size="lg" asChild>
              <a href={LIBRARY_INFO.phoneHref}>
                <Phone className="h-4 w-4 text-teal-700" />
                Call Now
              </a>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-[#e5e2da] bg-white p-2 shadow-2xl shadow-slate-900/10">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl">
              <Image
                src="/images/hero-library.jpg"
                alt="Sunlit modern interior of Luminary Reading Library with oak study desks and ergonomic chairs"
                fill
                priority
                className="object-cover"
              />
            </div>
            <div className="mt-2 flex items-center justify-between rounded-xl bg-[#faf9f6] px-4 py-2.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                4 Dedicated Study Zones • Acoustic Quiet Hall
              </span>
              <span className="font-mono font-semibold text-teal-700">
                Navrangpura, Ahmedabad
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
