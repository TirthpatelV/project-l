"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CreditCard,
  ExternalLink,
  History,
  LayoutGrid,
  LogOut,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { LibraryLogo } from "@/components/library-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AdminUser } from "@/lib/auth";
import type { SiteContent } from "@/lib/types";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Seats", icon: LayoutGrid },
  { href: "/admin/members", label: "Members", icon: Users },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/history", label: "History", icon: History },
  { href: "/admin/settings", label: "Site & Content", icon: SlidersHorizontal },
];

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [brand, setBrand] = useState<SiteContent["brand"] | null>(null);

  useEffect(() => {
    let active = true;
    try {
      const cached = sessionStorage.getItem("madhuram_admin_brand");
      if (cached) {
        const parsed = JSON.parse(cached) as SiteContent["brand"];
        queueMicrotask(() => {
          if (active) setBrand(parsed);
        });
      }
    } catch {
      // ignore storage errors
    }
    fetch("/api/admin/site-content", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { content?: SiteContent } | null) => {
        if (active && data?.content?.brand) {
          setBrand(data.content.brand);
          try {
            sessionStorage.setItem(
              "madhuram_admin_brand",
              JSON.stringify(data.content.brand)
            );
          } catch {
            // ignore storage errors
          }
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#faf9f6]">
      <header className="sticky top-0 z-30 border-b border-[#e5e2da] bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/admin" className="min-w-0">
                <LibraryLogo
                  name={brand?.name}
                  subtitle="Admin Console"
                  logoUrl={brand?.logoUrl}
                />
              </Link>
              <Badge
                variant={admin.mode === "supabase" ? "vacant" : "reserved"}
                className="hidden sm:inline-flex shrink-0"
              >
                {admin.mode === "supabase" ? "Supabase Connected" : "Local Preview DB"}
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild className="px-2.5 sm:px-3">
                <Link
                  href={admin.mode === "supabase" ? `/?library=${admin.id}` : "/"}
                  target="_blank"
                >
                  <span className="hidden sm:inline">Public Site</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <div className="mr-1 hidden flex-col items-end text-xs leading-tight lg:flex">
                <span className="font-semibold text-slate-800">{admin.fullName}</span>
                <span className="text-slate-500">{admin.email}</span>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>

          <nav className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:px-3.5 sm:text-sm",
                    isActive
                      ? "bg-teal-700 text-white shadow-xs"
                      : "bg-[#faf9f6] text-slate-600 hover:bg-slate-100 hover:text-slate-900 sm:bg-transparent"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>
    </div>
  );
}
