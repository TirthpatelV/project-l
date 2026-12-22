"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Armchair,
  BookmarkCheck,
  CheckCircle2,
  Pencil,
  PlugZap,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AddSeatModal,
  EditZoneModal,
  OccupiedSeatModal,
  RemoveSeatModal,
  ReservedSeatModal,
  VacantSeatModal,
} from "@/components/admin/seat-modals";
import { ROW_COLOR_KEYS, ROW_COLOR_THEMES } from "@/lib/library-config";
import type {
  DashboardStats,
  MemberWithSeat,
  RowColorKey,
  SeatHistoryEntry,
  SeatStatus,
  SeatWithDetails,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

type FilterOption = "all" | SeatStatus;

export function SeatDashboard({
  initialSeats,
  initialStats,
  initialMembers,
  initialHistory,
  initialRowColors = {},
}: {
  initialSeats: SeatWithDetails[];
  initialStats: DashboardStats;
  initialMembers: MemberWithSeat[];
  initialHistory: SeatHistoryEntry[];
  initialRowColors?: Record<string, RowColorKey>;
}) {
  const [seats, setSeats] = useState<SeatWithDetails[]>(initialSeats);
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [members, setMembers] = useState<MemberWithSeat[]>(initialMembers);
  const [history, setHistory] = useState<SeatHistoryEntry[]>(initialHistory);
  const [rowColors, setRowColors] =
    useState<Record<string, RowColorKey>>(initialRowColors);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterOption>("all");
  const [refreshing, setRefreshing] = useState(false);

  const [selectedSeat, setSelectedSeat] = useState<SeatWithDetails | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [removeModalOpen, setRemoveModalOpen] = useState(false);
  const [editZoneRow, setEditZoneRow] = useState<string | null>(null);
  const [editZoneOpen, setEditZoneOpen] = useState(false);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/seats", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as {
          seats: SeatWithDetails[];
          stats: DashboardStats;
          members: MemberWithSeat[];
          history: SeatHistoryEntry[];
          rowColors?: Record<string, RowColorKey>;
        };
        setSeats(json.seats);
        setStats(json.stats);
        setMembers(json.members);
        setHistory(json.history);
        if (json.rowColors) setRowColors(json.rowColors);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  const unassignedMembers = useMemo(
    () => members.filter((m) => !m.activeAssignment),
    [members]
  );

  const vacantSeats = useMemo(
    () => seats.filter((s) => s.status === "vacant"),
    [seats]
  );

  const filteredSeats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seats.filter((seat) => {
      if (statusFilter !== "all" && seat.status !== statusFilter) return false;
      if (!q) return true;
      return (
        seat.seatNumber.toLowerCase().includes(q) ||
        seat.zone.toLowerCase().includes(q) ||
        (seat.member?.fullName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [seats, statusFilter, searchQuery]);

// Group filtered seats by rowLabel preserving order
  const seatsByRow = useMemo(() => {
    const map = new Map<string, { zone: string; seats: SeatWithDetails[] }>();
    for (const seat of filteredSeats) {
      const existing = map.get(seat.rowLabel);
      if (existing) {
        existing.seats.push(seat);
      } else {
        map.set(seat.rowLabel, { zone: seat.zone, seats: [seat] });
      }
    }
    return Array.from(map.entries());
  }, [filteredSeats]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900">
            Interactive Seat Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Click any seat to assign, reserve, transfer, release, or inspect member
            details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => void refreshAll()}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Sync
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setEditZoneRow(null);
              setEditZoneOpen(true);
            }}
          >
            <Pencil className="h-4 w-4 text-teal-700" />
            Edit Zone
          </Button>
          <Button
            variant="outline"
            className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300"
            onClick={() => setRemoveModalOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Remove Seat
          </Button>
          <Button onClick={() => setAddModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Seat
          </Button>
        </div>
      </div>

      {/* 4 Separate Dashboard Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Total Seats
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Armchair className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-extrabold text-slate-900">
              {stats.totalSeats}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Active reading capacity
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Vacant Seats
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-extrabold text-emerald-700">
              {stats.vacantSeats}
            </p>
            <p className="mt-1 text-xs text-emerald-800/80">
              Available for allocation
            </p>
          </CardContent>
        </Card>

        <Card className="border-rose-200 bg-rose-50/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-800">
                Occupied Seats
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500 text-white">
                <Users className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <p className="font-mono text-3xl font-extrabold text-rose-700">
                {stats.occupiedSeats}
              </p>
              <span className="rounded-full bg-rose-100 px-2 py-0.5 font-mono text-xs font-bold text-rose-800">
                {stats.occupancyPercentage}% occupancy
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
              <div
                className="h-full rounded-full bg-rose-500 transition-all duration-300"
                style={{ width: `${Math.min(100, stats.occupancyPercentage)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Reserved Seats
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-white">
                <BookmarkCheck className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-extrabold text-amber-800">
              {stats.reservedSeats}
            </p>
            <p className="mt-1 text-xs text-amber-800/80">
              Held separately (not counted as vacant)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter, Search, and Legend Toolbar */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by seat (e.g. A1) or member name..."
                className="pl-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "all", label: `All (${stats.totalSeats})`, dot: null },
                  {
                    id: "vacant",
                    label: `Vacant (${stats.vacantSeats})`,
                    dot: "bg-emerald-500",
                  },
                  {
                    id: "occupied",
                    label: `Occupied (${stats.occupiedSeats})`,
                    dot: "bg-rose-500",
                  },
                  {
                    id: "reserved",
                    label: `Reserved (${stats.reservedSeats})`,
                    dot: "bg-amber-400",
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer",
                    statusFilter === tab.id
                      ? "border-teal-700 bg-teal-700 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  {tab.dot && <span className={cn("h-2.5 w-2.5 rounded-full", tab.dot)} />}
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-3.5 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded-md border border-emerald-500 bg-emerald-100" />
              Green = Vacant (Available)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded-md border border-rose-500 bg-rose-100" />
              Red = Occupied
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded-md border border-amber-500 bg-amber-100" />
              Yellow = Reserved
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Main Visual Seat Map + Recent History Sidebar */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-9">
          <Card className="p-5 sm:p-7">
            {/* Librarian Front Desk / Hall Orientation */}
            <div className="mx-auto mb-8 max-w-md rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-2.5 text-center text-xs font-bold uppercase tracking-widest text-slate-500">
              Librarian Desk & Quiet Hall Entrance
            </div>

            {seatsByRow.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No seats match your current search or filter.
              </div>
            ) : (
              <div className="space-y-5">
                {seatsByRow.map(([rowLabel, group], rowIdx) => {
                  const colorKey =
                    rowColors[rowLabel.toUpperCase()] ||
                    ROW_COLOR_KEYS[rowIdx % ROW_COLOR_KEYS.length];
                  const theme = ROW_COLOR_THEMES[colorKey] || ROW_COLOR_THEMES.teal;
                  return (
                    <div
                      key={rowLabel}
                      className={cn(
                        "space-y-3.5 rounded-2xl border p-3.5 sm:p-4",
                        theme.container
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-center justify-between border-b pb-2.5",
                          theme.headerBorder
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold shadow-2xs",
                              theme.badge
                            )}
                          >
                            {rowLabel}
                          </span>
                          <span className={cn("text-sm font-bold", theme.zone)}>
                            {group.zone}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditZoneRow(rowLabel);
                              setEditZoneOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700 cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit Zone
                          </button>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                              theme.pill
                            )}
                          >
                            {group.seats.filter((s) => s.status === "vacant").length} vacant
                            {" / "}
                            {group.seats.length}
                          </span>
                        </div>
                      </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-8">
                      {group.seats.map((seat) => {
                        const isVacant = seat.status === "vacant";
                        const isOccupied = seat.status === "occupied";
                        const isReserved = seat.status === "reserved";

                        return (
                          <button
                            key={seat.id}
                            type="button"
                            onClick={() => setSelectedSeat(seat)}
                            className={cn(
                              "group relative flex flex-col items-start justify-between overflow-hidden rounded-2xl border-2 p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer min-h-[92px]",
                              isVacant &&
                                "border-emerald-400 bg-emerald-50/90 text-emerald-950 hover:border-emerald-500 hover:bg-emerald-100/80",
                              isOccupied &&
                                "border-rose-400 bg-rose-50/90 text-rose-950 hover:border-rose-500 hover:bg-rose-100/80",
                              isReserved &&
                                "border-amber-400 bg-amber-50/95 text-amber-950 hover:border-amber-500 hover:bg-amber-100/90"
                            )}
                          >
                            <span
                              className={cn(
                                "absolute inset-x-0 top-0 h-1.5",
                                theme.swatch
                              )}
                            />
                            <div className="flex w-full items-center justify-between">
                              <span className="font-mono text-base font-extrabold">
                                {seat.seatNumber}
                              </span>
                              <span
                                className={cn(
                                  "h-2.5 w-2.5 rounded-full ring-2 ring-white",
                                  isVacant && "bg-emerald-500",
                                  isOccupied && "bg-rose-500",
                                  isReserved && "bg-amber-400"
                                )}
                              />
                            </div>

                            <div className="mt-2 w-full">
                              {isVacant ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                  {seat.hasPowerOutlet && (
                                    <PlugZap className="h-3 w-3 shrink-0" />
                                  )}
                                  Vacant
                                </span>
                              ) : (
                                <p className="truncate text-[11px] font-semibold">
                                  {seat.member?.fullName ||
                                    (isReserved ? "Reserved" : "Occupied")}
                                </p>
                              )}

                              {seat.assignment && (
                                <p className="mt-0.5 truncate font-mono text-[10px] opacity-75">
                                  {isReserved
                                    ? `Start ${seat.assignment.expectedStartDate || seat.assignment.startDate}`
                                    : `Exp ${seat.assignment.expiryDate}`}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Recent Seat Activity Feed */}
        <div className="xl:col-span-3">
          <Card className="h-full">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">Recent Seat Activity</h2>
              <p className="text-xs text-slate-500">Latest status changes saved to DB</p>
            </div>
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {history.slice(0, 12).map((item) => (
                <div key={item.id} className="px-5 py-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-900">
                      Seat {item.seatNumber}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatDistanceToNow(new Date(item.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{item.details}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Seat Workflow Modals */}
      <VacantSeatModal
        key={`vacant-${selectedSeat?.id || "none"}`}
        seat={selectedSeat?.status === "vacant" ? selectedSeat : null}
        unassignedMembers={unassignedMembers}
        onClose={() => setSelectedSeat(null)}
        onSuccess={refreshAll}
      />
      <OccupiedSeatModal
        key={`occupied-${selectedSeat?.id || "none"}`}
        seat={selectedSeat?.status === "occupied" ? selectedSeat : null}
        vacantSeats={vacantSeats}
        onClose={() => setSelectedSeat(null)}
        onSuccess={refreshAll}
      />
      <ReservedSeatModal
        key={`reserved-${selectedSeat?.id || "none"}`}
        seat={selectedSeat?.status === "reserved" ? selectedSeat : null}
        onClose={() => setSelectedSeat(null)}
        onSuccess={refreshAll}
      />
      <AddSeatModal
        key={`add-${addModalOpen ? "open" : "closed"}`}
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={refreshAll}
      />
      <RemoveSeatModal
        key={`remove-${removeModalOpen ? "open" : "closed"}`}
        open={removeModalOpen}
        seats={seats}
        onClose={() => setRemoveModalOpen(false)}
        onSuccess={refreshAll}
      />

      {editZoneOpen && (
        <EditZoneModal
          key={editZoneRow || "default"}
          open={editZoneOpen}
          seats={seats}
          rowColors={rowColors}
          initialRow={editZoneRow}
          onClose={() => setEditZoneOpen(false)}
          onSuccess={refreshAll}
        />
      )}
    </div>
  );
}
