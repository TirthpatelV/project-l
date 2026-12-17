"use client";

import { useCallback, useEffect, useState } from "react";
import { Armchair, CheckCircle2, RefreshCw, Users } from "lucide-react";
import type { PublicAvailability } from "@/lib/types";
import { format } from "date-fns";

export function LiveAvailabilityWidget({
  initialData,
}: {
  initialData: PublicAvailability;
}) {
  const [data, setData] = useState<PublicAvailability>(initialData);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLatest = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/public/availability", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as PublicAvailability;
        setData(json);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      void fetchLatest();
    }, 15000);
    return () => clearInterval(timer);
  }, [fetchLatest]);

  const occupiedPct =
    data.totalSeats > 0
      ? Math.round((data.occupiedSeats / data.totalSeats) * 100)
      : 0;

  return (
    <section
      id="availability"
      className="relative z-10 mx-auto -mt-8 max-w-5xl px-4 sm:-mt-10 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-[#e5e2da] bg-white p-4 shadow-lg shadow-slate-900/5 sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-3.5 sm:pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Seats
            </span>
            <span className="hidden text-xs text-slate-500 sm:inline">
              Updated {format(new Date(data.updatedAt), "hh:mm a")}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void fetchLatest()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e2da] bg-[#faf9f6] px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Compact 3-column horizontal stat strip on ALL screen sizes */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 sm:rounded-2xl sm:p-4">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-slate-600 sm:text-xs">
                Total
              </span>
              <Armchair className="h-3.5 w-3.5 text-slate-500 sm:h-4 sm:w-4" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-slate-900 sm:mt-1.5 sm:text-3xl">
              {data.totalSeats}
            </p>
            <p className="hidden text-[11px] text-slate-500 sm:mt-0.5 sm:block">
              Study desks & cabins
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 sm:rounded-2xl sm:p-4">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-emerald-800 sm:text-xs">
                Available
              </span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 sm:h-4 sm:w-4" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-emerald-700 sm:mt-1.5 sm:text-3xl">
              {data.availableSeats}
            </p>
            <p className="hidden text-[11px] text-emerald-700/80 sm:mt-0.5 sm:block">
              Ready to book now
            </p>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-2.5 sm:rounded-2xl sm:p-4">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-rose-800 sm:text-xs">
                Occupied
              </span>
              <Users className="h-3.5 w-3.5 text-rose-600 sm:h-4 sm:w-4" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-rose-700 sm:mt-1.5 sm:text-3xl">
              {data.occupiedSeats}
            </p>
            <p className="hidden text-[11px] text-rose-700/80 sm:mt-0.5 sm:block">
              {occupiedPct}% capacity filled
            </p>
          </div>
        </div>

        {/* Sleek occupancy progress bar */}
        <div className="mt-3 flex items-center gap-3 pt-0.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-700 transition-all duration-500"
              style={{ width: `${occupiedPct}%` }}
            />
          </div>
          <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-500">
            {occupiedPct}% occupied
          </span>
        </div>
      </div>
    </section>
  );
}
