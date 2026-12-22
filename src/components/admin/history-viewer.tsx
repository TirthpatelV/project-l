"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { SeatHistoryEntry } from "@/lib/types";

const ACTION_LABELS: Record<SeatHistoryEntry["action"], string> = {
  assigned_occupied: "Assigned Occupied",
  reserved: "Reserved",
  converted_to_occupied: "Converted to Occupied",
  released_to_vacant: "Released to Vacant",
  reservation_cancelled: "Reservation Cancelled",
  transferred_from: "Transferred Out",
  transferred_to: "Transferred In",
  seat_added: "Seat Added",
  seat_removed: "Seat Removed",
};

export function HistoryViewer({
  initialHistory,
}: {
  initialHistory: SeatHistoryEntry[];
}) {
  const [history, setHistory] = useState<SeatHistoryEntry[]>(initialHistory);
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearing, setClearing] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) =>
        h.seatNumber.toLowerCase().includes(q) ||
        (h.memberName?.toLowerCase().includes(q) ?? false) ||
        h.details.toLowerCase().includes(q)
    );
  }, [history, query]);

  async function handleDeleteEntry(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch("/api/admin/history", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setHistory((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleClearAll() {
    setClearing(true);
    try {
      const res = await fetch("/api/admin/history", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearAll: true }),
      });
      if (res.ok) {
        setHistory([]);
        setConfirmClearAll(false);
      }
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900">
            Seat Assignment & Status History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete audit trail of seat allocations, reservations, transfers, and
            releases.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClearAll ? (
              <>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={clearing}
                  onClick={() => void handleClearAll()}
                >
                  <Trash2 className="h-4 w-4" />
                  {clearing ? "Clearing..." : "Confirm Clear All"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={clearing}
                  onClick={() => setConfirmClearAll(false)}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50"
                onClick={() => setConfirmClearAll(true)}
              >
                <Trash2 className="h-4 w-4" />
                Clear All History
              </Button>
            )}
          </div>
        )}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter history by seat number, member, or action..."
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5">Seat</th>
                <th className="px-5 py-3.5">Action</th>
                <th className="px-5 py-3.5">Transition</th>
                <th className="px-5 py-3.5">Details</th>
                <th className="px-5 py-3.5">Admin</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    No history records found.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {format(new Date(entry.createdAt), "dd MMM yyyy, hh:mm a")}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      {entry.seatNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          entry.newStatus === "occupied"
                            ? "occupied"
                            : entry.newStatus === "reserved"
                              ? "reserved"
                              : entry.newStatus === "vacant"
                                ? "vacant"
                                : "secondary"
                        }
                      >
                        {ACTION_LABELS[entry.action]}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {entry.previousStatus || "—"} → {entry.newStatus || "removed"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{entry.details}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {entry.performedBy || "admin"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete history entry"
                        disabled={deletingId === entry.id}
                        onClick={() => void handleDeleteEntry(entry.id)}
                        className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
