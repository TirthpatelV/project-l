"use client";

import { useCallback, useEffect, useState } from "react";
import { Armchair, CheckCircle2, Clock3, RefreshCw, Users } from "lucide-react";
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
    <section id="availability" className="mx-auto -mt-10 max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="rounded-3xl border border-[#e5e2da] bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Seat Availability
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-slate-900">
              Real-Time Reading Hall Capacity
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5" />
              Updated {format(new Date(data.updatedAt), "hh:mm a")}
            </span>
            <button
              type="button"
              onClick={() => void fetchLatest()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Total Seats */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600">Total Seats</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200/80 text-slate-700">
                <Armchair className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-4xl font-bold tracking-tight text-slate-900">
              {data.totalSeats}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ergonomic study desks & private cabins
            </p>
          </div>

          {/* Available Seats (Vacant only) */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-emerald-800">
                Available Seats
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-xs">
                <CheckCircle2 className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-4xl font-bold tracking-tight text-emerald-700">
              {data.availableSeats}
            </p>
            <p className="mt-1 text-xs text-emerald-700/80">
              Vacant & ready for immediate allocation
            </p>
          </div>

          {/* Occupied Seats */}
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-rose-800">
                Occupied Seats
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500 text-white shadow-xs">
                <Users className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-4xl font-bold tracking-tight text-rose-700">
              {data.occupiedSeats}
            </p>
            <p className="mt-1 text-xs text-rose-700/80">
              {occupiedPct}% current hall occupancy
              {data.reservedSeats > 0
                ? ` • ${data.reservedSeats} reserved`
                : ""}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
