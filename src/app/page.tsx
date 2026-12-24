import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PublicNavbar } from "@/components/public/navbar";
import { HeroSection } from "@/components/public/hero-section";
import {
  AboutAndFacilities,
  ContactAndFooterSection,
  MembershipPlansSection,
} from "@/components/public/sections";
import { getLibraryRepository } from "@/lib/data/repository";
import { MEMBERSHIP_PLANS, mergeSiteContent } from "@/lib/library-config";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { MembershipPlan, SiteContent } from "@/lib/types";

const getCachedSupabaseHomeData = unstable_cache(
  async (
    ownerId?: string
  ): Promise<{ siteContent: SiteContent; plans: MembershipPlan[] }> => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    let resolvedOwnerId = ownerId || null;

    if (!resolvedOwnerId) {
      const { data: firstAdmin } = await supabase
        .from("admin_profiles")
        .select("id")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      resolvedOwnerId = firstAdmin?.id ? String(firstAdmin.id) : null;
    }

    const settingsQuery = supabase
      .from("site_settings")
      .select("content")
      .eq("key", "homepage");
    const plansQuery = supabase
      .from("membership_plans")
      .select("*")
      .order("sort_order", { ascending: true });

    const [{ data: settingsRow }, { data: planRows }] = await Promise.all([
      resolvedOwnerId
        ? settingsQuery.eq("owner_id", resolvedOwnerId).maybeSingle()
        : settingsQuery.limit(1).maybeSingle(),
      resolvedOwnerId
        ? plansQuery.eq("owner_id", resolvedOwnerId)
        : plansQuery,
    ]);

    const siteContent = mergeSiteContent(
      (settingsRow?.content as Partial<SiteContent> | undefined) ?? null
    );

    const plans: MembershipPlan[] =
      planRows && planRows.length > 0
        ? planRows.map((row) => ({
            id: String(row.id),
            name: String(row.name),
            badge: row.badge ? String(row.badge) : undefined,
            price: Number(row.price),
            period: String(row.period || "month"),
            hours: String(row.hours),
            description: String(row.description),
            features: Array.isArray(row.features) ? (row.features as string[]) : [],
            highlighted: Boolean(row.highlighted),
          }))
        : MEMBERSHIP_PLANS.map((p) => ({ ...p, features: [...p.features] }));

    return { siteContent, plans };
  },
  ["public-home-data"],
  { revalidate: 120, tags: ["public-home"] }
);

async function HomePageContent({
  searchParams,
}: {
  searchParams: Promise<{ library?: string }>;
}) {
  let siteContent: SiteContent;
  let plans: MembershipPlan[];

  if (isSupabaseConfigured()) {
    const resolvedParams = await searchParams;
    const ownerId = resolvedParams.library?.trim() || undefined;
    const cached = await getCachedSupabaseHomeData(ownerId);
    siteContent = cached.siteContent;
    plans = cached.plans;
  } else {
    await connection();
    const repo = getLibraryRepository();
    [siteContent, plans] = await Promise.all([
      repo.getSiteContent(),
      repo.getPlans(),
    ]);
  }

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

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ library?: string }>;
}) {
  return (
    <Suspense fallback={<HomePageSkeleton />}>
      <HomePageContent searchParams={searchParams} />
    </Suspense>
  );
}
