import { Suspense } from "react";
import { connection } from "next/server";
import { PublicNavbar } from "@/components/public/navbar";
import { HeroSection } from "@/components/public/hero-section";
import { LiveAvailabilityWidget } from "@/components/public/live-availability";
import {
  AboutAndFacilities,
  ContactAndFooterSection,
  MembershipPlansSection,
} from "@/components/public/sections";
import { getLibraryRepository } from "@/lib/data/repository";

async function LiveAvailabilityLoader() {
  await connection();
  const repo = getLibraryRepository();
  const initialData = await repo.getPublicAvailability();
  return <LiveAvailabilityWidget initialData={initialData} />;
}

function AvailabilitySkeleton() {
  return (
    <section className="mx-auto -mt-10 max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="rounded-3xl border border-[#e5e2da] bg-white p-8 shadow-xl">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <main className="flex-1">
        <HeroSection />
        <Suspense fallback={<AvailabilitySkeleton />}>
          <LiveAvailabilityLoader />
        </Suspense>
        <AboutAndFacilities />
        <MembershipPlansSection />
        <ContactAndFooterSection />
      </main>
    </div>
  );
}
