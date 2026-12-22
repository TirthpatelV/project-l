"use client";

import { useState } from "react";
import { addMonths, differenceInDays, format, parseISO } from "date-fns";
import {
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  User,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { generateSeatNumbers } from "@/lib/business-rules";
import {
  MEMBERSHIP_PLANS,
  ROW_COLOR_KEYS,
  ROW_COLOR_THEMES,
  getWhatsAppEnquiryUrl,
} from "@/lib/library-config";
import type {
  MemberWithSeat,
  PaymentStatus,
  RowColorKey,
  SeatStatus,
  SeatWithDetails,
} from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface VacantModalProps {
  seat: SeatWithDetails | null;
  unassignedMembers: MemberWithSeat[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function VacantSeatModal({
  seat,
  unassignedMembers,
  onClose,
  onSuccess,
}: VacantModalProps) {
  const today = format(new Date(), "yyyy-MM-dd");
  const defaultExpiry = format(addMonths(new Date(), 1), "yyyy-MM-dd");

  const [selectedMemberId, setSelectedMemberId] = useState<string>("new");
  const [assignmentType, setAssignmentType] = useState<"occupied" | "reserved">(
    "occupied"
  );
  const [memberName, setMemberName] = useState("");
  const [mobile, setMobile] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [expiryDate, setExpiryDate] = useState(defaultExpiry);
  const [reservationDate, setReservationDate] = useState(today);
  const [expectedStartDate, setExpectedStartDate] = useState(today);
  const [monthlyFee, setMonthlyFee] = useState(() =>
    seat?.rowLabel === "D" ? "2200" : "1500"
  );
  const [planName, setPlanName] = useState(() =>
    seat?.rowLabel === "D" ? "Premium Focus Cabin" : "Full-Day Standard Desk"
  );
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("paid");
  const [submitting, setSubmitting] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleMemberSelect(value: string) {
    setSelectedMemberId(value);
    if (value === "new") {
      setMemberName("");
      setMobile("");
      return;
    }
    const found = unassignedMembers.find((m) => m.id === value);
    if (found) {
      setMemberName(found.fullName);
      setMobile(found.mobile);
      setMonthlyFee(String(found.monthlyFee));
      setPlanName(found.planName);
    }
  }

  function handleStartDateChange(value: string) {
    setStartDate(value);
    if (value) {
      try {
        const nextMonth = format(addMonths(parseISO(value), 1), "yyyy-MM-dd");
        setExpiryDate(nextMonth);
      } catch {
        // ignore invalid intermediate input
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!seat) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/admin/seats/${seat.id}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentType,
          memberId: selectedMemberId === "new" ? undefined : selectedMemberId,
          memberName,
          mobile,
          planName,
          startDate,
          expiryDate,
          reservationDate: assignmentType === "reserved" ? reservationDate : undefined,
          expectedStartDate:
            assignmentType === "reserved" ? expectedStartDate : undefined,
          monthlyFee: Number(monthlyFee),
          paymentStatus,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Failed to save seat assignment.");
        return;
      }
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while saving assignment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveSeat() {
    if (!seat) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/seats/${seat.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to remove seat.");
        return;
      }
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while removing seat.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={Boolean(seat)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <Badge variant="vacant">Vacant Seat</Badge>
            <span className="font-mono text-xs text-slate-500">{seat?.zone}</span>
          </div>
          <DialogTitle className="text-xl pt-1">
            Assign or Reserve Seat {seat?.seatNumber}
          </DialogTitle>
          <DialogDescription>
            Select an existing unassigned member or register a new member below.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Assign as Occupied or Reserved */}
          <div className="space-y-1.5">
            <Label>Assignment Mode</Label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setAssignmentType("occupied")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  assignmentType === "occupied"
                    ? "border-rose-500 bg-rose-50 text-rose-800 ring-1 ring-rose-500"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Assign as Occupied
              </button>
              <button
                type="button"
                onClick={() => setAssignmentType("reserved")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  assignmentType === "reserved"
                    ? "border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-500"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Assign as Reserved
              </button>
            </div>
          </div>

          {/* Select Member */}
          <div className="space-y-1.5">
            <Label>Select Member</Label>
            <Select value={selectedMemberId} onValueChange={handleMemberSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Choose member or add new" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">+ New Member (Enter details below)</SelectItem>
                {unassignedMembers.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.fullName} — {member.mobile}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="memberName">Member Name</Label>
              <Input
                id="memberName"
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="e.g. Aarav Mehta"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input
                id="mobile"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Membership Start Date</Label>
              <Input
                id="startDate"
                type="date"
                required
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expiryDate">Membership Expiry Date</Label>
              <Input
                id="expiryDate"
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>

          {assignmentType === "reserved" && (
            <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-amber-200 bg-amber-50/50 p-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reservationDate">Reservation Date</Label>
                <Input
                  id="reservationDate"
                  type="date"
                  required
                  value={reservationDate}
                  onChange={(e) => setReservationDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="expectedStartDate">Expected Start Date</Label>
                <Input
                  id="expectedStartDate"
                  type="date"
                  required
                  value={expectedStartDate}
                  onChange={(e) => setExpectedStartDate(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="monthlyFee">Monthly Fee (₹)</Label>
              <Input
                id="monthlyFee"
                type="number"
                min={1}
                required
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {MEMBERSHIP_PLANS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setMonthlyFee(String(p.price));
                      setPlanName(p.name);
                    }}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    ₹{p.price}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Payment Status</Label>
              <Select
                value={paymentStatus}
                onValueChange={(v) => setPaymentStatus(v as PaymentStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 sm:justify-between">
            <div>
              {!confirmRemove ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                  onClick={() => setConfirmRemove(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Seat
                </Button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={submitting}
                    onClick={handleRemoveSeat}
                  >
                    Confirm Delete
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmRemove(false)}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={assignmentType === "reserved" ? "amber" : "default"}
                disabled={submitting}
              >
                {submitting
                  ? "Saving..."
                  : assignmentType === "occupied"
                    ? "Confirm Occupied Seat"
                    : "Confirm Reservation"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface OccupiedModalProps {
  seat: SeatWithDetails | null;
  vacantSeats: SeatWithDetails[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function OccupiedSeatModal({
  seat,
  vacantSeats,
  onClose,
  onSuccess,
}: OccupiedModalProps) {
  const [showTransfer, setShowTransfer] = useState(false);
  const [targetSeatId, setTargetSeatId] = useState(() => vacantSeats[0]?.id || "");
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!seat) return null;

  if (!seat.assignment || !seat.member) {
    return (
      <Dialog open={!!seat} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700">
              Seat {seat.seatNumber} — Occupied
            </DialogTitle>
            <DialogDescription>
              This seat is marked as Occupied without a linked member profile.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={submitting}
              onClick={() => void handleRelease()}
            >
              {submitting ? "Updating..." : "Release to Vacant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const daysLeft = differenceInDays(parseISO(seat.assignment.expiryDate), new Date());

  async function handleRelease() {
    if (!seat) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/seats/${seat.id}/release`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to release seat.");
        return;
      }
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while releasing seat.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTransfer() {
    if (!seat || !targetSeatId) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/seats/${seat.id}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetSeatId }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to transfer seat.");
        return;
      }
      await onSuccess();
      onClose();
    } catch {
      setError("Network error during seat transfer.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={Boolean(seat)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <Badge variant="occupied">Occupied Seat</Badge>
            <span className="font-mono text-xs text-slate-500">{seat.zone}</span>
          </div>
          <DialogTitle className="text-xl pt-1">
            Seat {seat.seatNumber} — {seat.member.fullName}
          </DialogTitle>
          <DialogDescription>
            Active reading hall membership details and seat actions.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <User className="h-3.5 w-3.5" /> Member Name
            </p>
            <p className="mt-1 font-bold text-slate-900">{seat.member.fullName}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Seat Number</p>
            <p className="mt-1 font-mono font-bold text-rose-700">{seat.seatNumber}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Phone className="h-3.5 w-3.5" /> Contact Number
            </p>
            <p className="mt-1 font-mono font-semibold text-slate-800">
              {seat.member.mobile}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> Membership Expiry
            </p>
            <p className="mt-1 font-mono font-semibold text-slate-800">
              {format(parseISO(seat.assignment.expiryDate), "dd MMM yyyy")}
            </p>
            <p
              className={`text-[11px] font-semibold ${
                daysLeft < 0
                  ? "text-rose-600"
                  : daysLeft <= 5
                    ? "text-amber-600"
                    : "text-emerald-700"
              }`}
            >
              {daysLeft < 0
                ? `Expired ${Math.abs(daysLeft)}d ago`
                : `${daysLeft} days remaining`}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <CreditCard className="h-3.5 w-3.5" /> Payment Status
            </p>
            <div className="mt-1">
              <Badge
                variant={
                  seat.assignment.paymentStatus === "paid"
                    ? "vacant"
                    : seat.assignment.paymentStatus === "pending"
                      ? "reserved"
                      : "occupied"
                }
              >
                {seat.assignment.paymentStatus.toUpperCase()} •{" "}
                {formatCurrency(seat.assignment.monthlyFee)}
              </Badge>
            </div>
          </div>
          <div className="flex items-end justify-end">
            <a
              href={getWhatsAppEnquiryUrl(
                `Hello ${seat.member.fullName}, this is a friendly reminder from Madhuram Library regarding seat ${seat.seatNumber} (membership valid until ${seat.assignment.expiryDate}).`,
                seat.member.mobile
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Member
            </a>
          </div>
        </div>

        {/* Change Seat (Transfer) Section */}
        {showTransfer && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 space-y-3">
            <Label>Transfer {seat.member.fullName} to Vacant Seat</Label>
            {vacantSeats.length === 0 ? (
              <p className="text-xs text-rose-700">
                No vacant seats are currently available for transfer.
              </p>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Select value={targetSeatId} onValueChange={setTargetSeatId}>
                  <SelectTrigger className="flex-1 bg-white">
                    <SelectValue placeholder="Select a vacant seat" />
                  </SelectTrigger>
                  <SelectContent>
                    {vacantSeats.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.seatNumber} — {v.zone}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  disabled={submitting || !targetSeatId}
                  onClick={handleTransfer}
                >
                  {submitting ? "Transferring..." : "Confirm Transfer"}
                </Button>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex-wrap gap-2 pt-2 border-t border-slate-100 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setShowTransfer((prev) => !prev);
              setConfirmRelease(false);
            }}
          >
            <ArrowLeftRight className="h-4 w-4 text-teal-700" />
            Change Seat
          </Button>

          {!confirmRelease ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setConfirmRelease(true);
                setShowTransfer(false);
              }}
            >
              Release Seat
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={submitting}
                onClick={handleRelease}
              >
                {submitting ? "Releasing..." : "Confirm Release to Vacant"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmRelease(false)}
              >
                Cancel
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ReservedModalProps {
  seat: SeatWithDetails | null;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function ReservedSeatModal({
  seat,
  onClose,
  onSuccess,
}: ReservedModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!seat) return null;

  if (!seat.assignment || !seat.member) {
    return (
      <Dialog open={!!seat} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-700">
              Seat {seat.seatNumber} — Reserved
            </DialogTitle>
            <DialogDescription>
              This seat is marked as Reserved without a linked member profile.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => void handleCancelReservation()}
            >
              Mark Vacant
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={() => void handleConvertToOccupied()}
            >
              {submitting ? "Updating..." : "Mark Occupied"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  async function handleConvertToOccupied() {
    if (!seat) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/seats/${seat.id}/convert`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Failed to convert reservation.");
        return;
      }
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while converting reservation.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelReservation() {
    if (!seat) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/seats/${seat.id}/cancel`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Failed to cancel reservation.");
        return;
      }
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while cancelling reservation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={Boolean(seat)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <Badge variant="reserved">Reserved Seat</Badge>
            <span className="font-mono text-xs text-slate-500">{seat.zone}</span>
          </div>
          <DialogTitle className="text-xl pt-1">
            Seat {seat.seatNumber} — Reserved for {seat.member.fullName}
          </DialogTitle>
          <DialogDescription>
            Reservation details. Convert to occupied upon member arrival or cancel to
            make vacant.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500">Reserved Member Name</p>
            <p className="mt-1 font-bold text-slate-900">{seat.member.fullName}</p>
            <p className="text-xs font-mono text-slate-500">{seat.member.mobile}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Seat Number</p>
            <p className="mt-1 font-mono font-bold text-amber-700">{seat.seatNumber}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Reservation Date</p>
            <p className="mt-1 font-mono font-semibold text-slate-800">
              {seat.assignment.reservationDate
                ? format(parseISO(seat.assignment.reservationDate), "dd MMM yyyy")
                : format(parseISO(seat.assignment.startDate), "dd MMM yyyy")}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Expected Start Date</p>
            <p className="mt-1 font-mono font-semibold text-slate-800">
              {seat.assignment.expectedStartDate
                ? format(parseISO(seat.assignment.expectedStartDate), "dd MMM yyyy")
                : format(parseISO(seat.assignment.startDate), "dd MMM yyyy")}
            </p>
          </div>
          <div className="col-span-2 flex items-center justify-between border-t border-amber-200/60 pt-2.5">
            <div>
              <p className="text-xs font-semibold text-slate-500">Reservation Status</p>
              <Badge variant="reserved" className="mt-1">
                Reserved — Awaiting Check-In
              </Badge>
            </div>
            <Badge
              variant={
                seat.assignment.paymentStatus === "paid" ? "vacant" : "reserved"
              }
            >
              Fee: {seat.assignment.paymentStatus.toUpperCase()}
            </Badge>
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2 pt-2 border-t border-slate-100 sm:justify-between">
          {!confirmCancel ? (
            <Button
              type="button"
              variant="outline"
              className="text-rose-600 border-rose-200 hover:bg-rose-50"
              onClick={() => setConfirmCancel(true)}
            >
              <XCircle className="h-4 w-4" />
              Cancel Reservation
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={submitting}
                onClick={handleCancelReservation}
              >
                {submitting ? "Cancelling..." : "Confirm Cancel"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmCancel(false)}
              >
                Back
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="default"
            disabled={submitting}
            onClick={handleConvertToOccupied}
          >
            <UserCheck className="h-4 w-4" />
            {submitting ? "Updating..." : "Convert to Occupied"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AddSeatModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}) {
  const [seatNumber, setSeatNumber] = useState("");
  const [count, setCount] = useState("1");
  const [status, setStatus] = useState<SeatStatus>("vacant");
  const [rowLabel, setRowLabel] = useState("E");
  const [sectionType, setSectionType] = useState<"general" | "premium">("general");
  const [rowColor, setRowColor] = useState<RowColorKey>("green");
  const [zone, setZone] = useState("General Section");
  const [hasPowerOutlet, setHasPowerOutlet] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seatCount = Math.max(1, Number(count) || 1);
  const previewSeats = seatNumber.trim()
    ? generateSeatNumbers(seatNumber, seatCount)
    : [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/seats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seatNumber,
          count: seatCount,
          status,
          rowLabel,
          rowColor,
          zone,
          hasPowerOutlet,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to add seat(s).");
        return;
      }
      setSeatNumber("");
      setCount("1");
      setStatus("vacant");
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while adding seat(s).");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-teal-700" />
            Add New Reading Seat{seatCount > 1 ? "s" : ""}
          </DialogTitle>
          <DialogDescription>
            Choose how many seats to add, their initial status (Vacant, Occupied, or
            Reserved), and section color.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="seatCount">Number of Seats to Add</Label>
            <Select value={count} onValueChange={setCount}>
              <SelectTrigger id="seatCount">
                <SelectValue placeholder="Select number of seats" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {Array.from({ length: 30 }, (_, idx) => {
                  const num = idx + 1;
                  return (
                    <SelectItem key={num} value={String(num)}>
                      {num} {num === 1 ? "Seat" : "Seats"}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Initial Seat Status</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus("vacant")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  status === "vacant"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Vacant
              </button>
              <button
                type="button"
                onClick={() => setStatus("occupied")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  status === "occupied"
                    ? "border-rose-600 bg-rose-50 text-rose-900 ring-1 ring-rose-600"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Occupied
              </button>
              <button
                type="button"
                onClick={() => setStatus("reserved")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  status === "reserved"
                    ? "border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-500"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Reserved
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="seatNumber">
                {seatCount > 1 ? "Starting Seat Number" : "Seat Number"}
              </Label>
              <Input
                id="seatNumber"
                required
                value={seatNumber}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setSeatNumber(val);
                  if (val.length > 0 && /^[A-Z]/.test(val)) {
                    setRowLabel(val.charAt(0));
                  }
                }}
                placeholder="e.g. E1"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rowLabel">Row Label</Label>
              <Input
                id="rowLabel"
                required
                maxLength={2}
                value={rowLabel}
                onChange={(e) => setRowLabel(e.target.value.toUpperCase())}
                placeholder="E"
              />
            </div>
          </div>

          {seatCount > 1 && previewSeats.length > 0 && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs text-teal-900">
              Will add <strong>{previewSeats.length}</strong> seats:{" "}
              <span className="font-mono font-semibold">
                {previewSeats[0]} → {previewSeats[previewSeats.length - 1]}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Section Category</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSectionType("general");
                  setZone("General Section");
                  setRowColor("green");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  sectionType === "general"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                General Section
              </button>
              <button
                type="button"
                onClick={() => {
                  setSectionType("premium");
                  setZone("Premium Section");
                  setRowColor("amber");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  sectionType === "premium"
                    ? "border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-500"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Premium Section
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="zone">Zone / Section Name</Label>
            <Input
              id="zone"
              required
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="e.g. General Section or Premium Cabin"
            />
          </div>

          <div className="space-y-2">
            <Label>
              Seat & Row Color (Row {rowLabel || "A"} —{" "}
              {sectionType === "premium" ? "Premium" : "General"})
            </Label>
            <div className="grid grid-cols-5 gap-1.5">
              {ROW_COLOR_KEYS.map((key) => {
                const theme = ROW_COLOR_THEMES[key];
                const selected = rowColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRowColor(key)}
                    className={`flex items-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-semibold transition cursor-pointer ${
                      selected
                        ? "border-slate-900 bg-slate-900 text-white shadow-2xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${theme.swatch}`} />
                    <span className="truncate">{theme.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={hasPowerOutlet}
              onChange={(e) => setHasPowerOutlet(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            Includes individual power socket & desk lamp
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? "Adding..."
                : seatCount > 1
                  ? `Add ${seatCount} Seats`
                  : "Add Seat"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RemoveSeatModal({
  open,
  seats,
  onClose,
  onSuccess,
}: {
  open: boolean;
  seats: SeatWithDetails[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
}) {
  const vacantSeats = seats.filter((s) => s.status === "vacant");
  const [mode, setMode] = useState<"single" | "rows" | "all">("single");
  const [selectedSeatId, setSelectedSeatId] = useState(
    () => vacantSeats[0]?.id || ""
  );
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [confirmAll, setConfirmAll] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rowSummaries = Array.from(
    seats.reduce((map, seat) => {
      const row = seat.rowLabel.toUpperCase();
      const entry = map.get(row) || { row, total: 0, vacantIds: [] as string[] };
      entry.total += 1;
      if (seat.status === "vacant") entry.vacantIds.push(seat.id);
      map.set(row, entry);
      return map;
    }, new Map<string, { row: string; total: number; vacantIds: string[] }>())
  )
    .map(([, v]) => v)
    .sort((a, b) => a.row.localeCompare(b.row));

  const selectedSeat = seats.find((s) => s.id === selectedSeatId);
  const rowSeatIds = rowSummaries
    .filter((r) => selectedRows.includes(r.row))
    .flatMap((r) => r.vacantIds);

  const targetSeatIds =
    mode === "single"
      ? selectedSeatId
        ? [selectedSeatId]
        : []
      : mode === "rows"
        ? rowSeatIds
        : vacantSeats.map((s) => s.id);

  function toggleRow(row: string) {
    setSelectedRows((prev) =>
      prev.includes(row) ? prev.filter((r) => r !== row) : [...prev, row]
    );
  }

  async function handleRemove(e: React.FormEvent) {
    e.preventDefault();
    if (targetSeatIds.length === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/seats", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seatIds: targetSeatIds }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to remove seat(s).");
        return;
      }
      setSelectedRows([]);
      setConfirmAll(false);
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while removing seat(s).");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-rose-700">
            <Trash2 className="h-5 w-5" />
            Remove Seats from Library
          </DialogTitle>
          <DialogDescription>
            Remove a single vacant seat, entire selected rows, or all vacant seats.
            Occupied or reserved seats must be released first.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        {vacantSeats.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            No vacant seats are available to remove right now. Release an occupied
            seat or cancel a reservation first.
          </div>
        ) : (
          <form onSubmit={handleRemove} className="space-y-4">
            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode("single")}
                className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "single"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Single Seat
              </button>
              <button
                type="button"
                onClick={() => setMode("rows")}
                className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "rows"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Selected Rows
              </button>
              <button
                type="button"
                onClick={() => setMode("all")}
                className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "all"
                    ? "bg-rose-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-rose-700"
                }`}
              >
                All Vacant
              </button>
            </div>

            {mode === "single" && (
              <>
                <div className="space-y-1.5">
                  <Label>Select Vacant Seat to Remove</Label>
                  <Select value={selectedSeatId} onValueChange={setSelectedSeatId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a vacant seat" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {seats.map((seat) => (
                        <SelectItem
                          key={seat.id}
                          value={seat.id}
                          disabled={seat.status !== "vacant"}
                        >
                          {seat.seatNumber} — {seat.zone} (
                          {seat.status === "vacant"
                            ? "Vacant"
                            : `${seat.status.toUpperCase()} — release first`}
                          )
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedSeat && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-900">
                    Seat <span className="font-mono font-bold">{selectedSeat.seatNumber}</span>{" "}
                    ({selectedSeat.zone}) will be deleted from the reading hall layout and
                    logged in Seat History.
                  </div>
                )}
              </>
            )}

            {mode === "rows" && (
              <div className="space-y-2.5">
                <Label>Select Rows to Remove Vacant Seats</Label>
                <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {rowSummaries.map((item) => {
                    const checked = selectedRows.includes(item.row);
                    const disabled = item.vacantIds.length === 0;
                    return (
                      <label
                        key={item.row}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition ${
                          disabled
                            ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                            : checked
                              ? "cursor-pointer border-rose-300 bg-rose-50/70 text-rose-900"
                              : "cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            disabled={disabled}
                            checked={checked}
                            onChange={() => toggleRow(item.row)}
                            className="h-4 w-4 accent-rose-600"
                          />
                          <span className="font-bold">Row {item.row}</span>
                        </div>
                        <span className="font-mono text-[11px]">
                          {item.vacantIds.length} vacant / {item.total} total
                        </span>
                      </label>
                    );
                  })}
                </div>
                {rowSeatIds.length > 0 && (
                  <p className="text-xs font-medium text-rose-700">
                    {rowSeatIds.length} vacant seat(s) in {selectedRows.length} row(s)
                    will be removed.
                  </p>
                )}
              </div>
            )}

            {mode === "all" && (
              <div className="space-y-3">
                <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs leading-relaxed text-rose-900">
                  This will permanently delete all{" "}
                  <strong>{vacantSeats.length} vacant seats</strong> from the reading
                  hall layout. Occupied or reserved seats ({seats.length - vacantSeats.length})
                  will remain untouched.
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={confirmAll}
                    onChange={(e) => setConfirmAll(e.target.checked)}
                    className="h-4 w-4 accent-rose-600"
                  />
                  Confirm removing all {vacantSeats.length} vacant seats
                </label>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={
                  submitting ||
                  targetSeatIds.length === 0 ||
                  (mode === "all" && !confirmAll)
                }
              >
                <Trash2 className="h-4 w-4" />
                {submitting
                  ? "Removing..."
                  : mode === "single"
                    ? "Remove Seat"
                    : `Remove ${targetSeatIds.length} Seats`}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function EditZoneModal({
  open,
  seats,
  rowColors,
  initialRow,
  onClose,
  onSuccess,
}: {
  open: boolean;
  seats: SeatWithDetails[];
  rowColors: Record<string, RowColorKey>;
  initialRow?: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}) {
  const rowList = Array.from(
    seats.reduce((map, s) => {
      const r = s.rowLabel.toUpperCase();
      if (!map.has(r)) map.set(r, s.zone);
      return map;
    }, new Map<string, string>())
  )
    .map(([row, zoneName]) => ({ row, zoneName }))
    .sort((a, b) => a.row.localeCompare(b.row));

  const [selectedRow, setSelectedRow] = useState(
    () => initialRow || rowList[0]?.row || "A"
  );
  const [zone, setZone] = useState(() => {
    const target = initialRow || rowList[0]?.row || "A";
    return rowList.find((r) => r.row === target)?.zoneName || "General Section";
  });
  const [rowColor, setRowColor] = useState<RowColorKey>(() => {
    const target = initialRow || rowList[0]?.row || "A";
    return rowColors[target] || "green";
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleRowChange(nextRow: string) {
    setSelectedRow(nextRow);
    const found = rowList.find((r) => r.row === nextRow);
    if (found) setZone(found.zoneName);
    setRowColor(rowColors[nextRow] || "green");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRow) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/seats", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rowLabel: selectedRow,
          zone,
          rowColor,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to update zone.");
        return;
      }
      await onSuccess();
      onClose();
    } catch {
      setError("Network error while updating zone.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-teal-700" />
            Edit Library Zone & Row Color
          </DialogTitle>
          <DialogDescription>
            Update the section/zone name and color for all seats in a row.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Select Row</Label>
            <Select value={selectedRow} onValueChange={handleRowChange}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a row" />
              </SelectTrigger>
              <SelectContent>
                {rowList.map((item) => (
                  <SelectItem key={item.row} value={item.row}>
                    Row {item.row} — {item.zoneName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Quick Section Preset</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setZone("General Section");
                  setRowColor("green");
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-900 transition hover:border-emerald-500 cursor-pointer"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                General Section
              </button>
              <button
                type="button"
                onClick={() => {
                  setZone("Premium Section");
                  setRowColor("amber");
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:border-amber-500 cursor-pointer"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Premium Section
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="editZoneName">Zone / Section Name</Label>
            <Input
              id="editZoneName"
              required
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="e.g. General Section or Premium Cabin"
            />
          </div>

          <div className="space-y-2">
            <Label>Row & Seat Color (Row {selectedRow})</Label>
            <div className="grid grid-cols-5 gap-1.5">
              {ROW_COLOR_KEYS.map((key) => {
                const theme = ROW_COLOR_THEMES[key];
                const selected = rowColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRowColor(key)}
                    className={`flex items-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-semibold transition cursor-pointer ${
                      selected
                        ? "border-slate-900 bg-slate-900 text-white shadow-2xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${theme.swatch}`} />
                    <span className="truncate">{theme.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !selectedRow}>
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Saving..." : "Save Zone Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
