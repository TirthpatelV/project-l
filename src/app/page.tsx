import { Suspense } from "react";
import { connection } from "next/server";
import { PublicNavbar } from "@/components/public/navbar";
import { HeroSection } from "@/components/public/hero-section";
import {
  AboutAndFacilities,
  ContactAndFooterSection,
  MembershipPlansSection,
} from "@/components/public/sections";
import { getLibraryRepository } from "@/lib/data/repository";

async function HomePageContent() {
  await connection();
  const repo = getLibraryRepository();
  const [siteContent, plans] = await Promise.all([
    repo.getSiteContent(),
    repo.getPlans(),
  ]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <PublicNavbar
        brand={siteContent.brand}
        phoneHref={siteContent.contact.phoneHref}
        whatsappNumber={siteContent.contact.whatsappNumber}
      />
      <main className="flex-1">
        <HeroSection
          hero={siteContent.hero}
          brandName={siteContent.brand.name}
          phoneHref={siteContent.contact.phoneHref}
          whatsappNumber={siteContent.contact.whatsappNumber}
        />
        <AboutAndFacilities
          about={siteContent.about}
          facilities={siteContent.facilities}
        />
        <MembershipPlansSection
          plansSection={siteContent.plansSection}
          plans={plans}
          brandName={siteContent.brand.name}
          whatsappNumber={siteContent.contact.whatsappNumber}
        />
        <ContactAndFooterSection
          contact={siteContent.contact}
          brand={siteContent.brand}
        />
      </main>
    </div>
  );
}

function HomePageSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf9f6]">
      <div className="h-16 border-b border-[#e5e2da] bg-[#faf9f6]" />
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-72 animate-pulse rounded-3xl bg-slate-200/70" />
        <div className="h-44 animate-pulse rounded-3xl border border-[#e5e2da] bg-white" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageSkeleton />}>
      <HomePageContent />
    </Suspense>
  );
}
