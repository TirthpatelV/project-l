import { format } from "date-fns";
import {
  BusinessRuleError,
  generateSeatNumbers,
  validateSeatAssignmentInput,
  validateSeatRemoval,
  validateSeatTransfer,
} from "../business-rules";
import { createSupabaseServerClient } from "../supabase/server";
import { MEMBERSHIP_PLANS, mergeSiteContent } from "../library-config";
import type {
  AddSeatInput,
  AssignSeatInput,
  CreateMemberInput,
  DashboardStats,
  Member,
  MembershipPlan,
  MemberWithSeat,
  Payment,
  PaymentStatus,
  PublicAvailability,
  RecordPaymentInput,
  Seat,
  SeatAssignment,
  SeatHistoryEntry,
  SeatStatus,
  SeatWithDetails,
  SiteContent,
  UpdatePlanInput,
} from "../types";
import type { LibraryRepository } from "./repository";

interface SeatRow {
  id: string;
  seat_number: string;
  row_label: string;
  zone: string;
  sort_order: number;
  status: "vacant" | "occupied" | "reserved";
  has_power_outlet: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface MemberRow {
  id: string;
  full_name: string;
  mobile: string;
  email: string | null;
  plan_name: string;
  monthly_fee: number;
  status: "active" | "inactive";
  joined_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface AssignmentRow {
  id: string;
  seat_id: string;
  member_id: string;
  assignment_type: "occupied" | "reserved";
  is_active: boolean;
  start_date: string;
  expiry_date: string;
  reservation_date: string | null;
  expected_start_date: string | null;
  monthly_fee: number;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
  ended_at: string | null;
}

function mapSeat(row: SeatRow): Seat {
  return {
    id: row.id,
    seatNumber: row.seat_number,
    rowLabel: row.row_label,
    zone: row.zone,
    sortOrder: row.sort_order,
    status: row.status,
    hasPowerOutlet: row.has_power_outlet,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapMember(row: MemberRow): Member {
  return {
    id: row.id,
    fullName: row.full_name,
    mobile: row.mobile,
    email: row.email,
    planName: row.plan_name,
    monthlyFee: Number(row.monthly_fee),
    status: row.status,
    joinedAt: row.joined_at,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAssignment(row: AssignmentRow): SeatAssignment {
  return {
    id: row.id,
    seatId: row.seat_id,
    memberId: row.member_id,
    assignmentType: row.assignment_type,
    isActive: row.is_active,
    startDate: row.start_date,
    expiryDate: row.expiry_date,
    reservationDate: row.reservation_date,
    expectedStartDate: row.expected_start_date,
    monthlyFee: Number(row.monthly_fee),
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    endedAt: row.ended_at,
  };
}

export class SupabaseLibraryRepository implements LibraryRepository {
  async getPublicAvailability(): Promise<PublicAvailability> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_public_seat_availability");
    if (error || !data || data.length === 0) {
      throw new BusinessRuleError("Unable to load public seat availability.", 500);
    }
    const row = data[0];
    return {
      totalSeats: Number(row.total_seats),
      availableSeats: Number(row.vacant_seats),
      occupiedSeats: Number(row.occupied_seats),
      reservedSeats: Number(row.reserved_seats),
      updatedAt: new Date().toISOString(),
    };
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("seats").select("status");
    if (error) throw new BusinessRuleError(error.message, 500);
    const totalSeats = (data || []).length;
    const vacantSeats = (data || []).filter((s) => s.status === "vacant").length;
    const occupiedSeats = (data || []).filter((s) => s.status === "occupied").length;
    const reservedSeats = (data || []).filter((s) => s.status === "reserved").length;
    const occupancyPercentage =
      totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0;
    return {
      totalSeats,
      vacantSeats,
      occupiedSeats,
      reservedSeats,
      occupancyPercentage,
    };
  }

  async getSeatsWithDetails(): Promise<SeatWithDetails[]> {
    const supabase = await createSupabaseServerClient();
    const [{ data: seatRows, error: seatErr }, { data: asgRows, error: asgErr }] =
      await Promise.all([
        supabase.from("seats").select("*").order("sort_order", { ascending: true }),
        supabase
          .from("seat_assignments")
          .select("*, members(*)")
          .eq("is_active", true),
      ]);

    if (seatErr) throw new BusinessRuleError(seatErr.message, 500);
    if (asgErr) throw new BusinessRuleError(asgErr.message, 500);

    const assignmentBySeat = new Map<
      string,
      { assignment: SeatAssignment; member: Member | null }
    >();

    for (const row of (asgRows || []) as (AssignmentRow & { members: MemberRow | null })[]) {
      assignmentBySeat.set(row.seat_id, {
        assignment: mapAssignment(row),
        member: row.members ? mapMember(row.members) : null,
      });
    }

    return ((seatRows || []) as SeatRow[]).map((row) => {
      const seat = mapSeat(row);
      const match = assignmentBySeat.get(seat.id);
      return {
        ...seat,
        assignment: match?.assignment || null,
        member: match?.member || null,
      };
    });
  }

  async assignSeat(
    input: AssignSeatInput,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const supabase = await createSupabaseServerClient();
    const [{ data: seatRow }, { data: activeRows }] = await Promise.all([
      supabase.from("seats").select("*").eq("id", input.seatId).single(),
      supabase.from("seat_assignments").select("*").eq("is_active", true),
    ]);

    const targetSeat = seatRow ? mapSeat(seatRow as SeatRow) : undefined;
    const activeAssignments = ((activeRows || []) as AssignmentRow[]).map(
      mapAssignment
    );

    validateSeatAssignmentInput(input, targetSeat, activeAssignments);

    let memberId = input.memberId;
    if (memberId) {
      await supabase
        .from("members")
        .update({
          full_name: input.memberName.trim(),
          mobile: input.mobile.trim(),
          email: input.email?.trim() || null,
          plan_name: input.planName || "Full-Day Standard Desk",
          monthly_fee: input.monthlyFee,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memberId);
    } else {
      const { data: createdMember, error: memErr } = await supabase
        .from("members")
        .insert({
          full_name: input.memberName.trim(),
          mobile: input.mobile.trim(),
          email: input.email?.trim() || null,
          plan_name: input.planName || "Full-Day Standard Desk",
          monthly_fee: input.monthlyFee,
          joined_at: input.startDate,
        })
        .select()
        .single();
      if (memErr || !createdMember) {
        throw new BusinessRuleError(memErr?.message || "Failed to create member.", 400);
      }
      memberId = createdMember.id;
    }

    const { data: assignmentRow, error: asgErr } = await supabase
      .from("seat_assignments")
      .insert({
        seat_id: targetSeat!.id,
        member_id: memberId,
        assignment_type: input.assignmentType,
        is_active: true,
        start_date: input.startDate,
        expiry_date: input.expiryDate,
        reservation_date:
          input.assignmentType === "reserved"
            ? input.reservationDate || format(new Date(), "yyyy-MM-dd")
            : null,
        expected_start_date:
          input.assignmentType === "reserved"
            ? input.expectedStartDate || input.startDate
            : null,
        monthly_fee: input.monthlyFee,
        payment_status: input.paymentStatus,
      })
      .select()
      .single();

    if (asgErr || !assignmentRow) {
      throw new BusinessRuleError(
        asgErr?.message || "Failed to assign seat (constraint violation).",
        409
      );
    }

    await supabase
      .from("seats")
      .update({
        status: input.assignmentType,
        updated_at: new Date().toISOString(),
      })
      .eq("id", targetSeat!.id);

    await supabase.from("payments").insert({
      member_id: memberId,
      assignment_id: assignmentRow.id,
      amount: input.monthlyFee,
      payment_date: format(new Date(), "yyyy-MM-dd"),
      billing_month: input.startDate.slice(0, 7),
      method: input.paymentMethod || "upi",
      status: input.paymentStatus,
    });

    await supabase.from("seat_history").insert({
      seat_id: targetSeat!.id,
      seat_number: targetSeat!.seatNumber,
      member_id: memberId,
      member_name: input.memberName.trim(),
      action: input.assignmentType === "occupied" ? "assigned_occupied" : "reserved",
      previous_status: "vacant",
      new_status: input.assignmentType,
      details:
        input.assignmentType === "occupied"
          ? `Assigned seat ${targetSeat!.seatNumber} to ${input.memberName.trim()} until ${input.expiryDate}`
          : `Reserved seat ${targetSeat!.seatNumber} for ${input.memberName.trim()}`,
      performed_by: adminEmail,
    });

    const allSeats = await this.getSeatsWithDetails();
    return allSeats.find((s) => s.id === targetSeat!.id)!;
  }

  async convertReservedToOccupied(
    seatId: string,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const supabase = await createSupabaseServerClient();
    const allSeats = await this.getSeatsWithDetails();
    const seat = allSeats.find((s) => s.id === seatId);
    if (!seat) throw new BusinessRuleError("Seat not found.", 404);
    if (seat.status !== "reserved" || !seat.assignment) {
      throw new BusinessRuleError("Only reserved seats can be converted to occupied.", 409);
    }

    const now = new Date().toISOString();
    await Promise.all([
      supabase
        .from("seat_assignments")
        .update({ assignment_type: "occupied", updated_at: now })
        .eq("id", seat.assignment.id),
      supabase
        .from("seats")
        .update({ status: "occupied", updated_at: now })
        .eq("id", seat.id),
      supabase.from("seat_history").insert({
        seat_id: seat.id,
        seat_number: seat.seatNumber,
        member_id: seat.member?.id || null,
        member_name: seat.member?.fullName || null,
        action: "converted_to_occupied",
        previous_status: "reserved",
        new_status: "occupied",
        details: `Converted reserved seat ${seat.seatNumber} (${seat.member?.fullName || "Member"}) to occupied`,
        performed_by: adminEmail,
      }),
    ]);

    const updated = await this.getSeatsWithDetails();
    return updated.find((s) => s.id === seatId)!;
  }

  async releaseOccupiedSeat(
    seatId: string,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const supabase = await createSupabaseServerClient();
    const allSeats = await this.getSeatsWithDetails();
    const seat = allSeats.find((s) => s.id === seatId);
    if (!seat) throw new BusinessRuleError("Seat not found.", 404);
    if (seat.status !== "occupied") {
      throw new BusinessRuleError("Only occupied seats can be released.", 409);
    }

    const now = new Date().toISOString();
    if (seat.assignment) {
      await supabase
        .from("seat_assignments")
        .update({ is_active: false, ended_at: now, updated_at: now })
        .eq("id", seat.assignment.id);
    }

    await Promise.all([
      supabase.from("seats").update({ status: "vacant", updated_at: now }).eq("id", seat.id),
      supabase.from("seat_history").insert({
        seat_id: seat.id,
        seat_number: seat.seatNumber,
        member_id: seat.member?.id || null,
        member_name: seat.member?.fullName || null,
        action: "released_to_vacant",
        previous_status: "occupied",
        new_status: "vacant",
        details: `Released seat ${seat.seatNumber} from ${seat.member?.fullName || "member"} back to vacant`,
        performed_by: adminEmail,
      }),
    ]);

    const updated = await this.getSeatsWithDetails();
    return updated.find((s) => s.id === seatId)!;
  }

  async cancelReservation(
    seatId: string,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const supabase = await createSupabaseServerClient();
    const allSeats = await this.getSeatsWithDetails();
    const seat = allSeats.find((s) => s.id === seatId);
    if (!seat) throw new BusinessRuleError("Seat not found.", 404);
    if (seat.status !== "reserved") {
      throw new BusinessRuleError("Only reserved seats can be cancelled.", 409);
    }

    const now = new Date().toISOString();
    if (seat.assignment) {
      await supabase
        .from("seat_assignments")
        .update({ is_active: false, ended_at: now, updated_at: now })
        .eq("id", seat.assignment.id);
    }

    await Promise.all([
      supabase.from("seats").update({ status: "vacant", updated_at: now }).eq("id", seat.id),
      supabase.from("seat_history").insert({
        seat_id: seat.id,
        seat_number: seat.seatNumber,
        member_id: seat.member?.id || null,
        member_name: seat.member?.fullName || null,
        action: "reservation_cancelled",
        previous_status: "reserved",
        new_status: "vacant",
        details: `Cancelled reservation on seat ${seat.seatNumber} for ${seat.member?.fullName || "member"}`,
        performed_by: adminEmail,
      }),
    ]);

    const updated = await this.getSeatsWithDetails();
    return updated.find((s) => s.id === seatId)!;
  }

  async transferSeat(
    fromSeatId: string,
    toSeatId: string,
    adminEmail: string
  ): Promise<{ fromSeat: SeatWithDetails; toSeat: SeatWithDetails }> {
    const supabase = await createSupabaseServerClient();
    const allSeats = await this.getSeatsWithDetails();
    const fromSeat = allSeats.find((s) => s.id === fromSeatId);
    const toSeat = allSeats.find((s) => s.id === toSeatId);

    validateSeatTransfer(fromSeat, toSeat);
    if (!fromSeat?.assignment) {
      throw new BusinessRuleError("No active assignment found on source seat.", 404);
    }

    const now = new Date().toISOString();
    await Promise.all([
      supabase
        .from("seat_assignments")
        .update({ seat_id: toSeat!.id, updated_at: now })
        .eq("id", fromSeat.assignment.id),
      supabase.from("seats").update({ status: "vacant", updated_at: now }).eq("id", fromSeat.id),
      supabase.from("seats").update({ status: "occupied", updated_at: now }).eq("id", toSeat!.id),
      supabase.from("seat_history").insert([
        {
          seat_id: fromSeat.id,
          seat_number: fromSeat.seatNumber,
          member_id: fromSeat.member?.id || null,
          member_name: fromSeat.member?.fullName || null,
          action: "transferred_from",
          previous_status: "occupied",
          new_status: "vacant",
          details: `Vacated seat ${fromSeat.seatNumber} after transferring ${fromSeat.member?.fullName || "member"} to ${toSeat!.seatNumber}`,
          performed_by: adminEmail,
        },
        {
          seat_id: toSeat!.id,
          seat_number: toSeat!.seatNumber,
          member_id: fromSeat.member?.id || null,
          member_name: fromSeat.member?.fullName || null,
          action: "transferred_to",
          previous_status: "vacant",
          new_status: "occupied",
          details: `Transferred ${fromSeat.member?.fullName || "member"} from seat ${fromSeat.seatNumber} to seat ${toSeat!.seatNumber}`,
          performed_by: adminEmail,
        },
      ]),
    ]);

    const updated = await this.getSeatsWithDetails();
    return {
      fromSeat: updated.find((s) => s.id === fromSeatId)!,
      toSeat: updated.find((s) => s.id === toSeatId)!,
    };
  }

  async addSeat(input: AddSeatInput, adminEmail: string): Promise<Seat> {
    const created = await this.addSeats(input, adminEmail);
    return created[0];
  }

  async addSeats(input: AddSeatInput, adminEmail: string): Promise<Seat[]> {
    const supabase = await createSupabaseServerClient();
    const seatNumbers = generateSeatNumbers(input.seatNumber, input.count);
    if (seatNumbers.length === 0) {
      throw new BusinessRuleError("Seat number is required.");
    }

    const { data: conflicting } = await supabase
      .from("seats")
      .select("seat_number")
      .in("seat_number", seatNumbers);

    if (conflicting && conflicting.length > 0) {
      throw new BusinessRuleError(
        `Seat ${conflicting[0].seat_number} already exists.`,
        409
      );
    }

    const { data: existing } = await supabase
      .from("seats")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1);
    let nextOrder = existing && existing.length > 0 ? existing[0].sort_order + 1 : 1;

    const initialStatus: SeatStatus =
      input.status === "occupied" || input.status === "reserved"
        ? input.status
        : "vacant";

    const rowsToInsert = seatNumbers.map((normalized) => ({
      seat_number: normalized,
      row_label: input.rowLabel.trim().toUpperCase() || normalized.charAt(0),
      zone: input.zone.trim() || "Quiet Zone",
      sort_order: nextOrder++,
      status: initialStatus,
      has_power_outlet: input.hasPowerOutlet ?? true,
      notes: input.notes?.trim() || null,
    }));

    const { data, error } = await supabase
      .from("seats")
      .insert(rowsToInsert)
      .select();

    if (error || !data || data.length === 0) {
      throw new BusinessRuleError(error?.message || "Unable to add seat(s).", 400);
    }

    const historyRows = (data as SeatRow[]).map((row) => ({
      seat_id: row.id,
      seat_number: row.seat_number,
      action: "seat_added",
      previous_status: null,
      new_status: initialStatus,
      details: `Added new ${initialStatus} seat ${row.seat_number} in ${row.zone}`,
      performed_by: adminEmail,
    }));
    await supabase.from("seat_history").insert(historyRows);

    return (data as SeatRow[]).map(mapSeat);
  }

  async removeSeat(seatId: string, adminEmail: string): Promise<void> {
    await this.removeSeats([seatId], adminEmail);
  }

  async removeSeats(seatIds: string[], adminEmail: string): Promise<number> {
    const uniqueIds = Array.from(new Set(seatIds.filter(Boolean)));
    if (uniqueIds.length === 0) {
      throw new BusinessRuleError("Please select at least one vacant seat to remove.");
    }

    const supabase = await createSupabaseServerClient();
    const { data: rows, error: fetchError } = await supabase
      .from("seats")
      .select("*")
      .in("id", uniqueIds);

    if (fetchError) {
      throw new BusinessRuleError(fetchError.message, 400);
    }

    const foundMap = new Map(
      (rows || []).map((r) => [String(r.id), mapSeat(r as SeatRow)])
    );
    const targetSeats: Seat[] = [];
    for (const id of uniqueIds) {
      const seat = foundMap.get(id);
      validateSeatRemoval(seat);
      targetSeats.push(seat!);
    }

    const historyRows = targetSeats.map((seat) => ({
      seat_id: null,
      seat_number: seat.seatNumber,
      action: "seat_removed",
      previous_status: seat.status,
      new_status: null,
      details: `Removed vacant seat ${seat.seatNumber} (${seat.zone})`,
      performed_by: adminEmail,
    }));
    await supabase.from("seat_history").insert(historyRows);

    const { error } = await supabase.from("seats").delete().in("id", uniqueIds);
    if (error) throw new BusinessRuleError(error.message, 500);

    return targetSeats.length;
  }

  async updateRowZone(
    rowLabel: string,
    zone: string,
    adminEmail: string
  ): Promise<number> {
    const normalizedRow = rowLabel.trim().toUpperCase();
    const trimmedZone = zone.trim();
    if (!normalizedRow) {
      throw new BusinessRuleError("Row label is required.");
    }
    if (!trimmedZone) {
      throw new BusinessRuleError("Zone / Section name cannot be empty.");
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("seats")
      .update({ zone: trimmedZone, updated_at: new Date().toISOString() })
      .eq("row_label", normalizedRow)
      .select("id");

    if (error) {
      throw new BusinessRuleError(error.message, 400);
    }
    const updatedCount = data?.length || 0;
    if (updatedCount === 0) {
      throw new BusinessRuleError(`No seats found in Row ${normalizedRow}.`, 404);
    }

    await supabase.from("seat_history").insert({
      seat_id: null,
      seat_number: `Row ${normalizedRow}`,
      action: "seat_added",
      previous_status: null,
      new_status: null,
      details: `Updated Row ${normalizedRow} (${updatedCount} seats) zone to "${trimmedZone}"`,
      performed_by: adminEmail,
    });

    return updatedCount;
  }

  async getMembers(): Promise<MemberWithSeat[]> {
    const supabase = await createSupabaseServerClient();
    const [{ data: memberRows }, { data: activeRows }] = await Promise.all([
      supabase.from("members").select("*").order("full_name", { ascending: true }),
      supabase.from("seat_assignments").select("*, seats(*)").eq("is_active", true),
    ]);

    const byMember = new Map<
      string,
      { assignment: SeatAssignment; seat: Seat | null }
    >();
    for (const row of (activeRows || []) as (AssignmentRow & { seats: SeatRow | null })[]) {
      byMember.set(row.member_id, {
        assignment: mapAssignment(row),
        seat: row.seats ? mapSeat(row.seats) : null,
      });
    }

    return ((memberRows || []) as MemberRow[]).map((row) => {
      const member = mapMember(row);
      const match = byMember.get(member.id);
      return {
        ...member,
        activeSeat: match?.seat || null,
        activeAssignment: match?.assignment || null,
      };
    });
  }

  async createMember(input: CreateMemberInput): Promise<Member> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("members")
      .insert({
        full_name: input.fullName.trim(),
        mobile: input.mobile.trim(),
        email: input.email?.trim() || null,
        plan_name: input.planName,
        monthly_fee: input.monthlyFee,
        joined_at: input.joinedAt,
        notes: input.notes?.trim() || null,
      })
      .select()
      .single();

    if (error || !data) {
      throw new BusinessRuleError(error?.message || "Failed to create member.", 400);
    }
    return mapMember(data as MemberRow);
  }

  async getPayments(): Promise<Payment[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("payments")
      .select("*, members(full_name, mobile), seat_assignments(seats(seat_number))")
      .order("created_at", { ascending: false });

    if (error) throw new BusinessRuleError(error.message, 500);

    return (data || []).map((row: Record<string, unknown>) => {
      const mem = row.members as { full_name?: string; mobile?: string } | null;
      const asg = row.seat_assignments as { seats?: { seat_number?: string } } | null;
      return {
        id: String(row.id),
        memberId: String(row.member_id),
        memberName: mem?.full_name,
        memberMobile: mem?.mobile,
        seatNumber: asg?.seats?.seat_number || null,
        assignmentId: row.assignment_id ? String(row.assignment_id) : null,
        amount: Number(row.amount),
        paymentDate: String(row.payment_date),
        billingMonth: String(row.billing_month),
        method: row.method as Payment["method"],
        status: row.status as PaymentStatus,
        referenceNo: row.reference_no ? String(row.reference_no) : null,
        notes: row.notes ? String(row.notes) : null,
        createdAt: String(row.created_at),
      };
    });
  }

  async recordPayment(input: RecordPaymentInput): Promise<Payment> {
    const supabase = await createSupabaseServerClient();
    const { data: activeAsg } = await supabase
      .from("seat_assignments")
      .select("id")
      .eq("member_id", input.memberId)
      .eq("is_active", true)
      .maybeSingle();

    const { data, error } = await supabase
      .from("payments")
      .insert({
        member_id: input.memberId,
        assignment_id: activeAsg?.id || null,
        amount: input.amount,
        payment_date: input.paymentDate,
        billing_month: input.billingMonth,
        method: input.method,
        status: input.status,
        reference_no: input.referenceNo?.trim() || null,
        notes: input.notes?.trim() || null,
      })
      .select()
      .single();

    if (error || !data) {
      throw new BusinessRuleError(error?.message || "Failed to record payment.", 400);
    }

    if (activeAsg?.id) {
      await supabase
        .from("seat_assignments")
        .update({ payment_status: input.status, updated_at: new Date().toISOString() })
        .eq("id", activeAsg.id);
    }

    return {
      id: data.id,
      memberId: data.member_id,
      assignmentId: data.assignment_id,
      amount: Number(data.amount),
      paymentDate: data.payment_date,
      billingMonth: data.billing_month,
      method: data.method,
      status: data.status,
      referenceNo: data.reference_no,
      notes: data.notes,
      createdAt: data.created_at,
    };
  }

  async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus
  ): Promise<Payment> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("payments")
      .update({ status })
      .eq("id", paymentId)
      .select()
      .single();

    if (error || !data) {
      throw new BusinessRuleError(error?.message || "Payment not found.", 404);
    }

    if (data.assignment_id) {
      await supabase
        .from("seat_assignments")
        .update({ payment_status: status, updated_at: new Date().toISOString() })
        .eq("id", data.assignment_id)
        .eq("is_active", true);
    }

    return {
      id: data.id,
      memberId: data.member_id,
      assignmentId: data.assignment_id,
      amount: Number(data.amount),
      paymentDate: data.payment_date,
      billingMonth: data.billing_month,
      method: data.method,
      status: data.status,
      referenceNo: data.reference_no,
      notes: data.notes,
      createdAt: data.created_at,
    };
  }

  async deletePayment(paymentId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("payments")
      .delete()
      .eq("id", paymentId);

    if (error) {
      throw new BusinessRuleError(error.message, 400);
    }
  }

  async getSeatHistory(limit = 100): Promise<SeatHistoryEntry[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("seat_history")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw new BusinessRuleError(error.message, 500);
    return (data || []).map((row) => ({
      id: row.id,
      seatId: row.seat_id,
      seatNumber: row.seat_number,
      memberId: row.member_id,
      memberName: row.member_name,
      action: row.action,
      previousStatus: row.previous_status,
      newStatus: row.new_status,
      details: row.details,
      performedBy: row.performed_by,
      createdAt: row.created_at,
    }));
  }

  async deleteHistoryEntry(historyId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("seat_history")
      .delete()
      .eq("id", historyId);
    if (error) {
      throw new BusinessRuleError(error.message, 400);
    }
  }

  async clearHistory(): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("seat_history")
      .delete()
      .not("id", "is", null);
    if (error) {
      throw new BusinessRuleError(error.message, 400);
    }
  }

  async updateSeatMonthlyFee(
    seatId: string,
    monthlyFee: number,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    if (monthlyFee <= 0 || Number.isNaN(monthlyFee)) {
      throw new BusinessRuleError("Monthly fee must be greater than zero.");
    }
    const supabase = await createSupabaseServerClient();
    const allSeats = await this.getSeatsWithDetails();
    const seat = allSeats.find((s) => s.id === seatId);
    if (!seat || !seat.assignment) {
      throw new BusinessRuleError("Active seat assignment not found.", 404);
    }

    const now = new Date().toISOString();
    await supabase
      .from("seat_assignments")
      .update({ monthly_fee: monthlyFee, updated_at: now })
      .eq("id", seat.assignment.id);

    if (seat.member) {
      await supabase
        .from("members")
        .update({ monthly_fee: monthlyFee, updated_at: now })
        .eq("id", seat.member.id);
    }

    await supabase.from("seat_history").insert({
      seat_id: seat.id,
      seat_number: seat.seatNumber,
      member_id: seat.member?.id || null,
      member_name: seat.member?.fullName || null,
      action: seat.status === "reserved" ? "reserved" : "assigned_occupied",
      previous_status: seat.status,
      new_status: seat.status,
      details: `Updated monthly fee on seat ${seat.seatNumber} to ₹${monthlyFee}`,
      performed_by: adminEmail,
    });

    const refreshed = await this.getSeatsWithDetails();
    return refreshed.find((s) => s.id === seatId)!;
  }

  async updateMemberFee(
    memberId: string,
    monthlyFee: number,
    planName?: string
  ): Promise<Member> {
    if (monthlyFee <= 0 || Number.isNaN(monthlyFee)) {
      throw new BusinessRuleError("Monthly fee must be greater than zero.");
    }
    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();
    const updatePayload: Record<string, unknown> = {
      monthly_fee: monthlyFee,
      updated_at: now,
    };
    if (planName && planName.trim()) {
      updatePayload.plan_name = planName.trim();
    }

    const { data, error } = await supabase
      .from("members")
      .update(updatePayload)
      .eq("id", memberId)
      .select()
      .single();

    if (error || !data) {
      throw new BusinessRuleError(error?.message || "Member not found.", 404);
    }

    await supabase
      .from("seat_assignments")
      .update({ monthly_fee: monthlyFee, updated_at: now })
      .eq("member_id", memberId)
      .eq("is_active", true);

    return mapMember(data as MemberRow);
  }

  async getPlans(): Promise<MembershipPlan[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("membership_plans")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return MEMBERSHIP_PLANS.map((p) => ({ ...p, features: [...p.features] }));
    }

    return data.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      badge: row.badge ? String(row.badge) : undefined,
      price: Number(row.price),
      period: String(row.period || "month"),
      hours: String(row.hours),
      description: String(row.description),
      features: Array.isArray(row.features) ? (row.features as string[]) : [],
      highlighted: Boolean(row.highlighted),
    }));
  }

  async updatePlans(plans: UpdatePlanInput[]): Promise<MembershipPlan[]> {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw new BusinessRuleError("Unauthorized.", 401);
    }

    const now = new Date().toISOString();
    if (!plans || plans.length === 0) {
      throw new BusinessRuleError("At least one membership plan is required.");
    }

    const keepIds: string[] = [];
    for (let idx = 0; idx < plans.length; idx++) {
      const plan = plans[idx];
      const name = plan.name.trim();
      if (!name) {
        throw new BusinessRuleError(`Plan #${idx + 1} must have a name.`);
      }
      if (plan.price <= 0 || Number.isNaN(plan.price)) {
        throw new BusinessRuleError(`Price for ${name} must be greater than zero.`);
      }
      const id = plan.id.trim() || `plan-${idx + 1}-${Date.now()}`;
      keepIds.push(id);

      const { error } = await supabase.from("membership_plans").upsert(
        {
          owner_id: user.id,
          id,
          name,
          badge: plan.badge?.trim() || null,
          price: Number(plan.price),
          period: plan.period?.trim() || "month",
          hours: plan.hours.trim() || "Flexible Hours",
          description: plan.description.trim() || "",
          features: Array.isArray(plan.features)
            ? plan.features.map((f) => f.trim()).filter(Boolean)
            : [],
          highlighted: Boolean(plan.highlighted),
          sort_order: idx + 1,
          updated_at: now,
        },
        { onConflict: "owner_id,id" }
      );
      if (error) {
        throw new BusinessRuleError(error.message, 400);
      }
    }

    const { data: existing } = await supabase.from("membership_plans").select("id");
    const toDelete = (existing || [])
      .map((r) => String(r.id))
      .filter((id) => !keepIds.includes(id));
    if (toDelete.length > 0) {
      await supabase.from("membership_plans").delete().in("id", toDelete);
    }

    return this.getPlans();
  }

  async getSiteContent(): Promise<SiteContent> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("content")
      .eq("key", "homepage")
      .limit(1)
      .maybeSingle();

    if (error || !data?.content) {
      return mergeSiteContent(null);
    }
    return mergeSiteContent(data.content as Partial<SiteContent>);
  }

  async updateSiteContent(content: SiteContent): Promise<SiteContent> {
    const merged = mergeSiteContent(content);
    if (!merged.brand.name.trim()) {
      throw new BusinessRuleError("Library name cannot be empty.");
    }
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw new BusinessRuleError("Unauthorized.", 401);
    }

    const { error } = await supabase.from("site_settings").upsert(
      {
        owner_id: user.id,
        key: "homepage",
        content: merged,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "owner_id,key" }
    );
    if (error) {
      throw new BusinessRuleError(error.message, 400);
    }
    return merged;
  }
}
