import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { format } from "date-fns";
import {
  BusinessRuleError,
  computeDashboardStats,
  computePublicAvailability,
  generateSeatNumbers,
  validateSeatAssignmentInput,
  validateSeatRemoval,
  validateSeatTransfer,
} from "../business-rules";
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
import { createSeedDatabase, type LocalDatabaseState } from "./seed";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "madhuram-library-data")
  : path.join(process.cwd(), ".local-data");
const DB_FILE = path.join(DATA_DIR, "library-db.json");

let ioQueue: Promise<unknown> = Promise.resolve();
let memoryFallbackDb: LocalDatabaseState | null = null;

function serializeIo<T>(fn: () => Promise<T>): Promise<T> {
  const next = ioQueue.then(fn, fn);
  ioQueue = next.catch(() => undefined);
  return next;
}

async function readDb(): Promise<LocalDatabaseState> {
  return serializeIo(async () => {
    try {
      const raw = await fs.readFile(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as LocalDatabaseState;
      memoryFallbackDb = parsed;
      return parsed;
    } catch {
      const seed = memoryFallbackDb ?? createSeedDatabase();
      memoryFallbackDb = seed;
      try {
        await fs.mkdir(DATA_DIR, { recursive: true });
        await fs.writeFile(DB_FILE, JSON.stringify(seed, null, 2), {
          encoding: "utf8",
          flag: "wx",
        });
        return seed;
      } catch {
        try {
          const raw = await fs.readFile(DB_FILE, "utf8");
          const parsed = JSON.parse(raw) as LocalDatabaseState;
          memoryFallbackDb = parsed;
          return parsed;
        } catch {
          return seed;
        }
      }
    }
  });
}

async function writeDb(state: LocalDatabaseState): Promise<void> {
  return serializeIo(async () => {
    memoryFallbackDb = state;
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tempFile = `${DB_FILE}.${process.pid}.${crypto.randomUUID()}.tmp`;
      await fs.writeFile(tempFile, JSON.stringify(state, null, 2), "utf8");
      await fs.rename(tempFile, DB_FILE);
    } catch {
      // Keep in-memory state if filesystem is read-only
    }
  });
}

function enrichSeat(seat: Seat, db: LocalDatabaseState): SeatWithDetails {
  const assignment =
    db.assignments.find((a) => a.isActive && a.seatId === seat.id) || null;
  const member = assignment
    ? db.members.find((m) => m.id === assignment.memberId) || null
    : null;
  return {
    ...seat,
    assignment,
    member,
  };
}

export class LocalLibraryRepository implements LibraryRepository {
  async getPublicAvailability(): Promise<PublicAvailability> {
    const db = await readDb();
    return computePublicAvailability(db.seats);
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const db = await readDb();
    return computeDashboardStats(db.seats);
  }

  async getSeatsWithDetails(): Promise<SeatWithDetails[]> {
    const db = await readDb();
    return [...db.seats]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.seatNumber.localeCompare(b.seatNumber))
      .map((seat) => enrichSeat(seat, db));
  }

  async assignSeat(
    input: AssignSeatInput,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const db = await readDb();
    const seatIndex = db.seats.findIndex((s) => s.id === input.seatId);
    const targetSeat = db.seats[seatIndex];

    validateSeatAssignmentInput(input, targetSeat, db.assignments);

    const now = new Date().toISOString();
    let member: Member | undefined;

    if (input.memberId) {
      member = db.members.find((m) => m.id === input.memberId);
      if (!member) {
        throw new BusinessRuleError("Selected member not found.", 404);
      }
      member.fullName = input.memberName.trim();
      member.mobile = input.mobile.trim();
      if (input.email) member.email = input.email.trim();
      if (input.planName) member.planName = input.planName;
      member.monthlyFee = input.monthlyFee;
      member.status = "active";
      member.updatedAt = now;
    } else {
      member = {
        id: `mem-${crypto.randomUUID().slice(0, 8)}`,
        fullName: input.memberName.trim(),
        mobile: input.mobile.trim(),
        email: input.email?.trim() || null,
        planName: input.planName || "Full-Day Standard Desk",
        monthlyFee: input.monthlyFee,
        status: "active",
        joinedAt: input.startDate,
        notes: null,
        createdAt: now,
        updatedAt: now,
      };
      db.members.push(member);
    }

    const assignmentId = `asg-${crypto.randomUUID().slice(0, 8)}`;
    const assignment: SeatAssignment = {
      id: assignmentId,
      seatId: targetSeat.id,
      memberId: member.id,
      assignmentType: input.assignmentType,
      isActive: true,
      startDate: input.startDate,
      expiryDate: input.expiryDate,
      reservationDate:
        input.assignmentType === "reserved"
          ? input.reservationDate || format(new Date(), "yyyy-MM-dd")
          : null,
      expectedStartDate:
        input.assignmentType === "reserved"
          ? input.expectedStartDate || input.startDate
          : null,
      monthlyFee: input.monthlyFee,
      paymentStatus: input.paymentStatus,
      createdAt: now,
      updatedAt: now,
      endedAt: null,
    };
    db.assignments.push(assignment);

    targetSeat.status = input.assignmentType;
    targetSeat.updatedAt = now;

    // Record billing entry
    db.payments.unshift({
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      memberId: member.id,
      memberName: member.fullName,
      memberMobile: member.mobile,
      seatNumber: targetSeat.seatNumber,
      assignmentId,
      amount: input.monthlyFee,
      paymentDate: format(new Date(), "yyyy-MM-dd"),
      billingMonth: input.startDate.slice(0, 7),
      method: input.paymentMethod || "upi",
      status: input.paymentStatus,
      referenceNo:
        input.paymentStatus === "paid"
          ? `LUM-${Math.floor(100000 + Math.random() * 900000)}`
          : null,
      notes:
        input.assignmentType === "reserved"
          ? `Seat ${targetSeat.seatNumber} reservation fee`
          : `Seat ${targetSeat.seatNumber} monthly membership`,
      createdAt: now,
    });

    db.history.unshift({
      id: `hist-${crypto.randomUUID().slice(0, 8)}`,
      seatId: targetSeat.id,
      seatNumber: targetSeat.seatNumber,
      memberId: member.id,
      memberName: member.fullName,
      action: input.assignmentType === "occupied" ? "assigned_occupied" : "reserved",
      previousStatus: "vacant",
      newStatus: input.assignmentType,
      details:
        input.assignmentType === "occupied"
          ? `Assigned seat ${targetSeat.seatNumber} to ${member.fullName} until ${input.expiryDate}`
          : `Reserved seat ${targetSeat.seatNumber} for ${member.fullName} (expected start ${assignment.expectedStartDate})`,
      performedBy: adminEmail,
      createdAt: now,
    });

    await writeDb(db);
    return enrichSeat(targetSeat, db);
  }

  async convertReservedToOccupied(
    seatId: string,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const db = await readDb();
    const seat = db.seats.find((s) => s.id === seatId);
    if (!seat) {
      throw new BusinessRuleError("Seat not found.", 404);
    }
    if (seat.status !== "reserved") {
      throw new BusinessRuleError(
        `Seat ${seat.seatNumber} is ${seat.status}. Only reserved seats can be converted to occupied.`,
        409
      );
    }

    const assignment = db.assignments.find(
      (a) => a.isActive && a.seatId === seat.id
    );
    if (!assignment) {
      throw new BusinessRuleError("No active reservation found for this seat.", 404);
    }

    const member = db.members.find((m) => m.id === assignment.memberId) || null;
    const now = new Date().toISOString();

    assignment.assignmentType = "occupied";
    assignment.updatedAt = now;
    seat.status = "occupied";
    seat.updatedAt = now;

    db.history.unshift({
      id: `hist-${crypto.randomUUID().slice(0, 8)}`,
      seatId: seat.id,
      seatNumber: seat.seatNumber,
      memberId: member?.id || null,
      memberName: member?.fullName || null,
      action: "converted_to_occupied",
      previousStatus: "reserved",
      newStatus: "occupied",
      details: `Converted reserved seat ${seat.seatNumber} (${member?.fullName || "Member"}) to occupied`,
      performedBy: adminEmail,
      createdAt: now,
    });

    await writeDb(db);
    return enrichSeat(seat, db);
  }

  async releaseOccupiedSeat(
    seatId: string,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const db = await readDb();
    const seat = db.seats.find((s) => s.id === seatId);
    if (!seat) {
      throw new BusinessRuleError("Seat not found.", 404);
    }
    if (seat.status !== "occupied") {
      throw new BusinessRuleError(
        `Seat ${seat.seatNumber} is ${seat.status}. Only occupied seats can be released.`,
        409
      );
    }

    const assignment = db.assignments.find(
      (a) => a.isActive && a.seatId === seat.id
    );
    const member = assignment
      ? db.members.find((m) => m.id === assignment.memberId) || null
      : null;

    const now = new Date().toISOString();
    if (assignment) {
      assignment.isActive = false;
      assignment.endedAt = now;
      assignment.updatedAt = now;
    }

    seat.status = "vacant";
    seat.updatedAt = now;

    db.history.unshift({
      id: `hist-${crypto.randomUUID().slice(0, 8)}`,
      seatId: seat.id,
      seatNumber: seat.seatNumber,
      memberId: member?.id || null,
      memberName: member?.fullName || null,
      action: "released_to_vacant",
      previousStatus: "occupied",
      newStatus: "vacant",
      details: `Released seat ${seat.seatNumber} from ${member?.fullName || "member"} back to vacant`,
      performedBy: adminEmail,
      createdAt: now,
    });

    await writeDb(db);
    return enrichSeat(seat, db);
  }

  async cancelReservation(
    seatId: string,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    const db = await readDb();
    const seat = db.seats.find((s) => s.id === seatId);
    if (!seat) {
      throw new BusinessRuleError("Seat not found.", 404);
    }
    if (seat.status !== "reserved") {
      throw new BusinessRuleError(
        `Seat ${seat.seatNumber} is ${seat.status}. Only reserved seats can be cancelled.`,
        409
      );
    }

    const assignment = db.assignments.find(
      (a) => a.isActive && a.seatId === seat.id
    );
    const member = assignment
      ? db.members.find((m) => m.id === assignment.memberId) || null
      : null;

    const now = new Date().toISOString();
    if (assignment) {
      assignment.isActive = false;
      assignment.endedAt = now;
      assignment.updatedAt = now;
    }

    seat.status = "vacant";
    seat.updatedAt = now;

    db.history.unshift({
      id: `hist-${crypto.randomUUID().slice(0, 8)}`,
      seatId: seat.id,
      seatNumber: seat.seatNumber,
      memberId: member?.id || null,
      memberName: member?.fullName || null,
      action: "reservation_cancelled",
      previousStatus: "reserved",
      newStatus: "vacant",
      details: `Cancelled reservation on seat ${seat.seatNumber} for ${member?.fullName || "member"}`,
      performedBy: adminEmail,
      createdAt: now,
    });

    await writeDb(db);
    return enrichSeat(seat, db);
  }

  async transferSeat(
    fromSeatId: string,
    toSeatId: string,
    adminEmail: string
  ): Promise<{ fromSeat: SeatWithDetails; toSeat: SeatWithDetails }> {
    const db = await readDb();
    const fromSeat = db.seats.find((s) => s.id === fromSeatId);
    const toSeat = db.seats.find((s) => s.id === toSeatId);

    validateSeatTransfer(fromSeat, toSeat);

    const assignment = db.assignments.find(
      (a) => a.isActive && a.seatId === fromSeat!.id
    );
    if (!assignment) {
      throw new BusinessRuleError("No active assignment found on source seat.", 404);
    }

    const member = db.members.find((m) => m.id === assignment.memberId) || null;
    const now = new Date().toISOString();

    assignment.seatId = toSeat!.id;
    assignment.updatedAt = now;
    fromSeat!.status = "vacant";
    fromSeat!.updatedAt = now;
    toSeat!.status = "occupied";
    toSeat!.updatedAt = now;

    // Update associated recent pending/paid payment seat reference for clarity
    db.payments.forEach((p) => {
      if (p.assignmentId === assignment.id) {
        p.seatNumber = toSeat!.seatNumber;
      }
    });

    db.history.unshift(
      {
        id: `hist-${crypto.randomUUID().slice(0, 8)}`,
        seatId: toSeat!.id,
        seatNumber: toSeat!.seatNumber,
        memberId: member?.id || null,
        memberName: member?.fullName || null,
        action: "transferred_to",
        previousStatus: "vacant",
        newStatus: "occupied",
        details: `Transferred ${member?.fullName || "member"} from seat ${fromSeat!.seatNumber} to seat ${toSeat!.seatNumber}`,
        performedBy: adminEmail,
        createdAt: now,
      },
      {
        id: `hist-${crypto.randomUUID().slice(0, 8)}`,
        seatId: fromSeat!.id,
        seatNumber: fromSeat!.seatNumber,
        memberId: member?.id || null,
        memberName: member?.fullName || null,
        action: "transferred_from",
        previousStatus: "occupied",
        newStatus: "vacant",
        details: `Vacated seat ${fromSeat!.seatNumber} after transferring ${member?.fullName || "member"} to ${toSeat!.seatNumber}`,
        performedBy: adminEmail,
        createdAt: now,
      }
    );

    await writeDb(db);
    return {
      fromSeat: enrichSeat(fromSeat!, db),
      toSeat: enrichSeat(toSeat!, db),
    };
  }

  async addSeat(input: AddSeatInput, adminEmail: string): Promise<Seat> {
    const created = await this.addSeats(input, adminEmail);
    return created[0];
  }

  async addSeats(input: AddSeatInput, adminEmail: string): Promise<Seat[]> {
    const db = await readDb();
    const seatNumbers = generateSeatNumbers(input.seatNumber, input.count);
    if (seatNumbers.length === 0) {
      throw new BusinessRuleError("Seat number is required.");
    }

    const conflict = seatNumbers.find((num) =>
      db.seats.some((s) => s.seatNumber.toUpperCase() === num)
    );
    if (conflict) {
      throw new BusinessRuleError(`Seat ${conflict} already exists.`, 409);
    }

    const now = new Date().toISOString();
    const initialStatus: SeatStatus =
      input.status === "occupied" || input.status === "reserved"
        ? input.status
        : "vacant";
    let nextSort = db.seats.reduce((max, s) => Math.max(max, s.sortOrder), 0) + 1;
    const createdSeats: Seat[] = [];

    for (const normalizedNumber of seatNumbers) {
      const newSeat: Seat = {
        id: `seat-${crypto.randomUUID().slice(0, 8)}`,
        seatNumber: normalizedNumber,
        rowLabel: input.rowLabel.trim().toUpperCase() || normalizedNumber.charAt(0),
        zone: input.zone.trim() || "Quiet Zone",
        sortOrder: nextSort++,
        status: initialStatus,
        hasPowerOutlet: input.hasPowerOutlet ?? true,
        notes: input.notes?.trim() || null,
        createdAt: now,
        updatedAt: now,
      };
      db.seats.push(newSeat);
      createdSeats.push(newSeat);
      db.history.unshift({
        id: `hist-${crypto.randomUUID().slice(0, 8)}`,
        seatId: newSeat.id,
        seatNumber: newSeat.seatNumber,
        memberId: null,
        memberName: null,
        action: "seat_added",
        previousStatus: null,
        newStatus: initialStatus,
        details: `Added new ${initialStatus} seat ${newSeat.seatNumber} in ${newSeat.zone}`,
        performedBy: adminEmail,
        createdAt: now,
      });
    }

    await writeDb(db);
    return createdSeats;
  }

  async removeSeat(seatId: string, adminEmail: string): Promise<void> {
    await this.removeSeats([seatId], adminEmail);
  }

  async removeSeats(seatIds: string[], adminEmail: string): Promise<number> {
    const uniqueIds = Array.from(new Set(seatIds.filter(Boolean)));
    if (uniqueIds.length === 0) {
      throw new BusinessRuleError("Please select at least one vacant seat to remove.");
    }

    const db = await readDb();
    const targetSeats: Seat[] = [];
    for (const seatId of uniqueIds) {
      const seat = db.seats.find((s) => s.id === seatId);
      validateSeatRemoval(seat);
      targetSeats.push(seat!);
    }

    const now = new Date().toISOString();
    const removeSet = new Set(uniqueIds);
    db.seats = db.seats.filter((s) => !removeSet.has(s.id));

    for (const seat of targetSeats) {
      db.history.unshift({
        id: `hist-${crypto.randomUUID().slice(0, 8)}`,
        seatId: null,
        seatNumber: seat.seatNumber,
        memberId: null,
        memberName: null,
        action: "seat_removed",
        previousStatus: seat.status,
        newStatus: null,
        details: `Removed vacant seat ${seat.seatNumber} (${seat.zone})`,
        performedBy: adminEmail,
        createdAt: now,
      });
    }

    await writeDb(db);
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

    const db = await readDb();
    const now = new Date().toISOString();
    let updatedCount = 0;

    db.seats = db.seats.map((seat) => {
      if (seat.rowLabel.toUpperCase() === normalizedRow) {
        updatedCount += 1;
        return { ...seat, zone: trimmedZone, updatedAt: now };
      }
      return seat;
    });

    if (updatedCount === 0) {
      throw new BusinessRuleError(`No seats found in Row ${normalizedRow}.`, 404);
    }

    db.history.unshift({
      id: `hist-${crypto.randomUUID().slice(0, 8)}`,
      seatId: null,
      seatNumber: `Row ${normalizedRow}`,
      memberId: null,
      memberName: null,
      action: "seat_added",
      previousStatus: null,
      newStatus: null,
      details: `Updated Row ${normalizedRow} (${updatedCount} seats) zone to "${trimmedZone}"`,
      performedBy: adminEmail,
      createdAt: now,
    });

    await writeDb(db);
    return updatedCount;
  }

  async getMembers(): Promise<MemberWithSeat[]> {
    const db = await readDb();
    return [...db.members]
      .sort((a, b) => a.fullName.localeCompare(b.fullName))
      .map((member) => {
        const activeAssignment =
          db.assignments.find((a) => a.isActive && a.memberId === member.id) || null;
        const activeSeat = activeAssignment
          ? db.seats.find((s) => s.id === activeAssignment.seatId) || null
          : null;
        return {
          ...member,
          activeSeat,
          activeAssignment,
        };
      });
  }

  async createMember(input: CreateMemberInput): Promise<Member> {
    const db = await readDb();
    if (!input.fullName.trim()) {
      throw new BusinessRuleError("Member name is required.");
    }
    if (!input.mobile.trim()) {
      throw new BusinessRuleError("Mobile number is required.");
    }
    const now = new Date().toISOString();
    const member: Member = {
      id: `mem-${crypto.randomUUID().slice(0, 8)}`,
      fullName: input.fullName.trim(),
      mobile: input.mobile.trim(),
      email: input.email?.trim() || null,
      planName: input.planName,
      monthlyFee: input.monthlyFee,
      status: "active",
      joinedAt: input.joinedAt,
      notes: input.notes?.trim() || null,
      createdAt: now,
      updatedAt: now,
    };
    db.members.push(member);
    await writeDb(db);
    return member;
  }

  async getPayments(): Promise<Payment[]> {
    const db = await readDb();
    return [...db.payments].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async recordPayment(input: RecordPaymentInput): Promise<Payment> {
    const db = await readDb();
    const member = db.members.find((m) => m.id === input.memberId);
    if (!member) {
      throw new BusinessRuleError("Member not found.", 404);
    }
    const activeAssignment =
      db.assignments.find((a) => a.isActive && a.memberId === member.id) || null;
    const activeSeat = activeAssignment
      ? db.seats.find((s) => s.id === activeAssignment.seatId) || null
      : null;

    const now = new Date().toISOString();
    const payment: Payment = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      memberId: member.id,
      memberName: member.fullName,
      memberMobile: member.mobile,
      seatNumber: activeSeat?.seatNumber || null,
      assignmentId: activeAssignment?.id || null,
      amount: input.amount,
      paymentDate: input.paymentDate,
      billingMonth: input.billingMonth,
      method: input.method,
      status: input.status,
      referenceNo: input.referenceNo?.trim() || null,
      notes: input.notes?.trim() || null,
      createdAt: now,
    };

    if (activeAssignment) {
      activeAssignment.paymentStatus = input.status;
      activeAssignment.updatedAt = now;
    }

    db.payments.unshift(payment);
    await writeDb(db);
    return payment;
  }

  async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus
  ): Promise<Payment> {
    const db = await readDb();
    const payment = db.payments.find((p) => p.id === paymentId);
    if (!payment) {
      throw new BusinessRuleError("Payment record not found.", 404);
    }
    payment.status = status;
    if (status === "paid" && !payment.referenceNo) {
      payment.referenceNo = `LUM-${Math.floor(100000 + Math.random() * 900000)}`;
    }
    if (payment.assignmentId) {
      const assignment = db.assignments.find((a) => a.id === payment.assignmentId);
      if (assignment && assignment.isActive) {
        assignment.paymentStatus = status;
        assignment.updatedAt = new Date().toISOString();
      }
    }
    await writeDb(db);
    return payment;
  }

  async deletePayment(paymentId: string): Promise<void> {
    const db = await readDb();
    const index = db.payments.findIndex((p) => p.id === paymentId);
    if (index === -1) {
      throw new BusinessRuleError("Payment record not found.", 404);
    }
    db.payments.splice(index, 1);
    await writeDb(db);
  }

  async getSeatHistory(limit = 100): Promise<SeatHistoryEntry[]> {
    const db = await readDb();
    return [...db.history]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }

  async deleteHistoryEntry(historyId: string): Promise<void> {
    const db = await readDb();
    const index = db.history.findIndex((h) => h.id === historyId);
    if (index === -1) {
      throw new BusinessRuleError("History entry not found.", 404);
    }
    db.history.splice(index, 1);
    await writeDb(db);
  }

  async clearHistory(): Promise<void> {
    const db = await readDb();
    db.history = [];
    await writeDb(db);
  }

  async updateSeatMonthlyFee(
    seatId: string,
    monthlyFee: number,
    adminEmail: string
  ): Promise<SeatWithDetails> {
    if (monthlyFee <= 0 || Number.isNaN(monthlyFee)) {
      throw new BusinessRuleError("Monthly fee must be greater than zero.");
    }
    const db = await readDb();
    const seat = db.seats.find((s) => s.id === seatId);
    if (!seat) throw new BusinessRuleError("Seat not found.", 404);
    const assignment = db.assignments.find((a) => a.isActive && a.seatId === seatId);
    if (!assignment) {
      throw new BusinessRuleError("No active assignment found on this seat.", 404);
    }
    const member = db.members.find((m) => m.id === assignment.memberId) || null;
    const now = new Date().toISOString();
    const previousFee = assignment.monthlyFee;
    assignment.monthlyFee = monthlyFee;
    assignment.updatedAt = now;
    if (member) {
      member.monthlyFee = monthlyFee;
      member.updatedAt = now;
    }

    db.history.unshift({
      id: `hist-${crypto.randomUUID().slice(0, 8)}`,
      seatId: seat.id,
      seatNumber: seat.seatNumber,
      memberId: member?.id || null,
      memberName: member?.fullName || null,
      action: seat.status === "reserved" ? "reserved" : "assigned_occupied",
      previousStatus: seat.status,
      newStatus: seat.status,
      details: `Updated monthly fee on seat ${seat.seatNumber} (${member?.fullName || "Member"}) from ₹${previousFee} to ₹${monthlyFee}`,
      performedBy: adminEmail,
      createdAt: now,
    });

    await writeDb(db);
    return enrichSeat(seat, db);
  }

  async updateMemberFee(
    memberId: string,
    monthlyFee: number,
    planName?: string
  ): Promise<Member> {
    if (monthlyFee <= 0 || Number.isNaN(monthlyFee)) {
      throw new BusinessRuleError("Monthly fee must be greater than zero.");
    }
    const db = await readDb();
    const member = db.members.find((m) => m.id === memberId);
    if (!member) throw new BusinessRuleError("Member not found.", 404);
    const now = new Date().toISOString();
    member.monthlyFee = monthlyFee;
    if (planName && planName.trim()) {
      member.planName = planName.trim();
    }
    member.updatedAt = now;

    const activeAssignment = db.assignments.find(
      (a) => a.isActive && a.memberId === member.id
    );
    if (activeAssignment) {
      activeAssignment.monthlyFee = monthlyFee;
      activeAssignment.updatedAt = now;
    }

    await writeDb(db);
    return member;
  }

  async getPlans(): Promise<MembershipPlan[]> {
    const db = await readDb();
    if (!db.plans || db.plans.length === 0) {
      return MEMBERSHIP_PLANS.map((p) => ({ ...p, features: [...p.features] }));
    }
    return db.plans;
  }

  async updatePlans(plans: UpdatePlanInput[]): Promise<MembershipPlan[]> {
    const db = await readDb();
    if (!plans || plans.length === 0) {
      throw new BusinessRuleError("At least one membership plan is required.");
    }

    const updated: MembershipPlan[] = plans.map((incoming, idx) => {
      const name = incoming.name.trim();
      if (!name) {
        throw new BusinessRuleError(`Plan #${idx + 1} must have a name.`);
      }
      if (incoming.price <= 0 || Number.isNaN(incoming.price)) {
        throw new BusinessRuleError(`Price for ${name} must be greater than zero.`);
      }
      const features = Array.isArray(incoming.features)
        ? incoming.features.map((f) => f.trim()).filter(Boolean)
        : [];
      return {
        id: incoming.id.trim() || `plan-${idx + 1}-${Date.now()}`,
        name,
        badge: incoming.badge?.trim() || undefined,
        price: Number(incoming.price),
        period: incoming.period?.trim() || "month",
        hours: incoming.hours.trim() || "Flexible Hours",
        description: incoming.description.trim() || "",
        features,
        highlighted: Boolean(incoming.highlighted),
      };
    });

    db.plans = updated;
    await writeDb(db);
    return updated;
  }

  async getSiteContent(): Promise<SiteContent> {
    const db = await readDb();
    return mergeSiteContent(db.siteContent);
  }

  async updateSiteContent(content: SiteContent): Promise<SiteContent> {
    const db = await readDb();
    const merged = mergeSiteContent(content);
    if (!merged.brand.name.trim()) {
      throw new BusinessRuleError("Library name cannot be empty.");
    }
    db.siteContent = merged;
    await writeDb(db);
    return merged;
  }
}
