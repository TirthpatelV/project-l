"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { CheckCircle2, Clock, CreditCard, Plus, AlertCircle, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import type { MemberWithSeat, Payment, PaymentMethod, PaymentStatus } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

export function PaymentsManager({
  initialPayments,
  members,
}: {
  initialPayments: Payment[];
  members: MemberWithSeat[];
}) {
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [filter, setFilter] = useState<"all" | PaymentStatus>("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [memberId, setMemberId] = useState(members[0]?.id || "");
  const [amount, setAmount] = useState("1500");
  const [billingMonth, setBillingMonth] = useState(format(new Date(), "yyyy-MM"));
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [status, setStatus] = useState<PaymentStatus>("paid");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const summary = useMemo(() => {
    const paid = payments
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + p.amount, 0);
    const pending = payments
      .filter((p) => p.status === "pending")
      .reduce((sum, p) => sum + p.amount, 0);
    const overdue = payments
      .filter((p) => p.status === "overdue")
      .reduce((sum, p) => sum + p.amount, 0);
    return { paid, pending, overdue };
  }, [payments]);

  const filtered = useMemo(() => {
    if (filter === "all") return payments;
    return payments.filter((p) => p.status === filter);
  }, [payments, filter]);

  async function refreshPayments() {
    const res = await fetch("/api/admin/payments", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { payments: Payment[] };
      setPayments(json.payments);
    }
  }

  async function handleMarkPaid(paymentId: string) {
    const res = await fetch(`/api/admin/payments/${paymentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "paid" }),
    });
    if (res.ok) {
      await refreshPayments();
    }
  }

  async function handleDeletePayment(paymentId: string) {
    setDeletingId(paymentId);
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await refreshPayments();
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!memberId) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId,
          amount: Number(amount),
          paymentDate: format(new Date(), "yyyy-MM-dd"),
          billingMonth,
          method,
          status,
        }),
      });
      if (res.ok) {
        await refreshPayments();
        setModalOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900">
            Membership Payments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track monthly fees, pending dues, and collection methods.
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Record Payment
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-emerald-800">
              <span className="text-xs font-bold uppercase tracking-wider">
                Collected Revenue
              </span>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-3 font-mono text-3xl font-extrabold text-emerald-700">
              {formatCurrency(summary.paid)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-amber-800">
              <span className="text-xs font-bold uppercase tracking-wider">
                Pending Dues
              </span>
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <p className="mt-3 font-mono text-3xl font-extrabold text-amber-800">
              {formatCurrency(summary.pending)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-rose-200 bg-rose-50/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-rose-800">
              <span className="text-xs font-bold uppercase tracking-wider">
                Overdue Dues
              </span>
              <AlertCircle className="h-5 w-5 text-rose-600" />
            </div>
            <p className="mt-3 font-mono text-3xl font-extrabold text-rose-700">
              {formatCurrency(summary.overdue)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "paid", "pending", "overdue"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "rounded-xl border px-4 py-2 text-xs font-semibold capitalize transition cursor-pointer",
              filter === tab
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Seat</th>
                <th className="px-5 py-3.5">Month</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((payment) => (
                <tr key={payment.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-900">
                      {payment.memberName || "Member"}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {format(parseISO(payment.paymentDate), "dd MMM yyyy")}
                    </p>
                  </td>
                  <td className="px-5 py-4 font-mono font-semibold text-slate-700">
                    {payment.seatNumber || "—"}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-slate-600">
                    {payment.billingMonth}
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-slate-900">
                    {formatCurrency(payment.amount)}
                  </td>
                  <td className="px-5 py-4 uppercase text-xs font-semibold text-slate-600">
                    {payment.method}
                  </td>
                  <td className="px-5 py-4">
                    <Badge
                      variant={
                        payment.status === "paid"
                          ? "vacant"
                          : payment.status === "pending"
                            ? "reserved"
                            : "occupied"
                      }
                    >
                      {payment.status.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      {payment.status !== "paid" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleMarkPaid(payment.id)}
                        >
                          Mark Paid
                        </Button>
                      ) : (
                        <span className="font-mono text-xs text-slate-400">
                          {payment.referenceNo || "Settled"}
                        </span>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete payment entry"
                        disabled={deletingId === payment.id}
                        onClick={() => void handleDeletePayment(payment.id)}
                        className="h-8 w-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-teal-700" />
              Record Membership Payment
            </DialogTitle>
            <DialogDescription>
              Log a monthly fee payment or renewal for a member.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Member</Label>
              <Select
                value={memberId}
                onValueChange={(val) => {
                  setMemberId(val);
                  const m = members.find((item) => item.id === val);
                  if (m) setAmount(String(m.monthlyFee));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select member" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.fullName} {m.activeSeat ? `(Seat ${m.activeSeat.seatNumber})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pAmount">Amount (₹)</Label>
                <Input
                  id="pAmount"
                  type="number"
                  min={1}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pMonth">Billing Month</Label>
                <Input
                  id="pMonth"
                  type="month"
                  required
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as PaymentStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save Payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
