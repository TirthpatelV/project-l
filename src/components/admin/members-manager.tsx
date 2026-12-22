"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { MessageCircle, Plus, Search, UserPlus } from "lucide-react";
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
import { getWhatsAppEnquiryUrl, MEMBERSHIP_PLANS } from "@/lib/library-config";
import type { MemberWithSeat } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export function MembersManager({
  initialMembers,
}: {
  initialMembers: MemberWithSeat[];
}) {
  const [members, setMembers] = useState<MemberWithSeat[]>(initialMembers);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [planName, setPlanName] = useState(MEMBERSHIP_PLANS[1].name);
  const [monthlyFee, setMonthlyFee] = useState(String(MEMBERSHIP_PLANS[1].price));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.mobile.toLowerCase().includes(q) ||
        (m.activeSeat?.seatNumber.toLowerCase().includes(q) ?? false)
    );
  }, [members, query]);

  async function refreshMembers() {
    const res = await fetch("/api/admin/members", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { members: MemberWithSeat[] };
      setMembers(json.members);
    }
  }

  async function handleCreateMember(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobile,
          email: email || undefined,
          planName,
          monthlyFee: Number(monthlyFee),
          joinedAt: format(new Date(), "yyyy-MM-dd"),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to add member.");
        return;
      }
      await refreshMembers();
      setModalOpen(false);
      setFullName("");
      setMobile("");
      setEmail("");
    } catch {
      setError("Network error while adding member.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900">
            Library Members
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {members.length} registered members • Track seat assignments and renewal
            reminders.
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Member
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by member name, phone, or seat number..."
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
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Mobile</th>
                <th className="px-5 py-3.5">Active Seat</th>
                <th className="px-5 py-3.5">Plan & Fee</th>
                <th className="px-5 py-3.5">Expiry Date</th>
                <th className="px-5 py-3.5 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-900">{member.fullName}</p>
                    {member.email && (
                      <p className="text-xs text-slate-500">{member.email}</p>
                    )}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-700">
                    {member.mobile}
                  </td>
                  <td className="px-5 py-4">
                    {member.activeSeat && member.activeAssignment ? (
                      <Badge
                        variant={
                          member.activeAssignment.assignmentType === "occupied"
                            ? "occupied"
                            : "reserved"
                        }
                      >
                        Seat {member.activeSeat.seatNumber} (
                        {member.activeAssignment.assignmentType})
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Unassigned</Badge>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">{member.planName}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {formatCurrency(member.monthlyFee)}/mo
                    </p>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-slate-700">
                    {member.activeAssignment
                      ? format(parseISO(member.activeAssignment.expiryDate), "dd MMM yyyy")
                      : "—"}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <a
                      href={getWhatsAppEnquiryUrl(
                        `Hello ${member.fullName}, greetings from Madhuram Library!`,
                        member.mobile
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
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
              <UserPlus className="h-5 w-5 text-teal-700" />
              Register New Member
            </DialogTitle>
            <DialogDescription>
              Add a student or reader to the directory. Assign them a seat anytime from
              the Seat Layout.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleCreateMember} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mName">Full Name</Label>
              <Input
                id="mName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ananya Iyer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="mMobile">Mobile Number</Label>
                <Input
                  id="mMobile"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mEmail">Email (Optional)</Label>
                <Input
                  id="mEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@email.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Membership Plan</Label>
                <Select
                  value={planName}
                  onValueChange={(val) => {
                    setPlanName(val);
                    const found = MEMBERSHIP_PLANS.find((p) => p.name === val);
                    if (found) setMonthlyFee(String(found.price));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEMBERSHIP_PLANS.map((p) => (
                      <SelectItem key={p.id} value={p.name}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mFee">Monthly Fee (₹)</Label>
                <Input
                  id="mFee"
                  type="number"
                  min={1}
                  required
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save Member"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
